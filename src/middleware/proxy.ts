import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';
import { URL } from 'node:url';
import zlib from 'node:zlib';
import { SessionStore } from '../session/lru-store';
import { ShadowViewMutator } from '../shadow/shadow-mutator';
import { createWatermarkedEntityId } from '../shadow/watermark';
import { PraBehavioralEngine } from '../telemetry/pra-detector';
import { VisualDomCompiler } from '../transform/visual-dom-compiler';
import type {
  BlindfoldMiddleware,
  BlindfoldOptions,
  DefenseActionMode,
  SessionRecord,
  TelemetryBatch,
} from '../types';

export interface BlindfoldRuntime {
  options: Required<
    Pick<
      BlindfoldOptions,
      | 'secret'
      | 'mode'
      | 'cookieName'
      | 'controlPrefix'
      | 'tarpitDelayMs'
      | 'exposeDebugHeaders'
    >
  > &
    BlindfoldOptions;
  sessionStore: SessionStore;
  praEngine: PraBehavioralEngine;
  compiler: VisualDomCompiler;
  shadowMutator: ShadowViewMutator;
}

export function createBlindfoldRuntime(options: BlindfoldOptions): BlindfoldRuntime {
  if (!options.secret || options.secret.length < 8) {
    throw new Error('BlindfoldOptions.secret must be at least 8 characters long.');
  }

  const mode: DefenseActionMode = options.mode ?? 'shadow';
  const cookieName = options.cookieName ?? '__bf_sid';
  const controlPrefix = (options.controlPrefix ?? '/__blindfold').replace(/\/+$/, '');
  const tarpitDelayMs = options.tarpitDelayMs ?? 450;
  const exposeDebugHeaders = options.exposeDebugHeaders ?? false;

  const sessionStore = new SessionStore({
    secret: options.secret,
    maxSessions: options.maxSessions,
    sessionTtlMs: options.sessionTtlMs,
    priorProbability: options.priorProbability,
    cookieName,
  });

  const praEngine = new PraBehavioralEngine({
    priorProbability: options.priorProbability,
    quarantineThreshold: options.quarantineThreshold,
    releaseThreshold: options.releaseThreshold,
    accessibilitySafeMode: options.accessibilitySafeMode,
  });

  const compiler = new VisualDomCompiler({
    secret: options.secret,
    flexGridClasses: options.flexGridClasses,
    sealForms: options.sealForms,
    injectCanaries: options.injectCanaries,
    injectProbe: true,
    controlPrefix,
  });

  const shadowMutator = new ShadowViewMutator({
    secret: options.secret,
    enablePaginationTarpit: options.enablePaginationTarpit,
  });

  return {
    options: {
      ...options,
      mode,
      cookieName,
      controlPrefix,
      tarpitDelayMs,
      exposeDebugHeaders,
    },
    sessionStore,
    praEngine,
    compiler,
    shadowMutator,
  };
}

/**
 * Pillar 4A: Drop-in Node.js / Connect / Express / Next.js compatible Middleware.
 */
export function createBlindfoldMiddleware(
  options: BlindfoldOptions
): BlindfoldMiddleware & { runtime: BlindfoldRuntime } {
  const runtime = createBlindfoldRuntime(options);

  const middleware: BlindfoldMiddleware = async (req, res, next) => {
    try {
      const { session, setCookieHeader } = runtime.sessionStore.resolveOrCreate(
        req.headers.cookie
      );
      if (setCookieHeader) {
        appendSetCookieHeader(res, setCookieHeader);
      }
      if (runtime.options.exposeDebugHeaders) {
        res.setHeader('x-blindfold-session', session.sessionId);
      }

      const parsedUrl = new URL(req.url ?? '/', 'http://localhost');

      // 1. Handle internal control endpoints (/__blindfold/*)
      const handledControl = await handleControlAndTarpitRoutes(
        runtime,
        req,
        res,
        parsedUrl,
        session
      );
      if (handledControl) return;

      // 2. Enforce 'block' mode if explicitly configured and session is quarantined
      if (session.quarantined && runtime.options.mode === 'block') {
        sendJson(res, 403, { error: 'Forbidden' });
        return;
      }

      // 3. Ingress polymorphic body unsealing (supports both pre-parsed req.body and raw streams)
      const contentType = (req.headers['content-type'] ?? '').toLowerCase();
      if (
        (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') &&
        (contentType.includes('application/x-www-form-urlencoded') ||
          contentType.includes('application/json'))
      ) {
        const tripped = await unsealMiddlewareRequest(runtime, req, contentType, session);
        if (tripped) {
          await maybeApplyTarpitDelay(runtime, session);
          if (runtime.options.mode === 'block') {
            sendJson(res, 403, { error: 'Forbidden' });
          } else {
            sendJson(res, 200, {
              ok: true,
              status: 'accepted',
              reference: createWatermarkedEntityId(
                'ref',
                session.sessionId,
                runtime.options.secret
              ),
            });
          }
          return;
        }
      }

      // 4. Intercept outbound response body for HTML Visual-DOM compilation & Shadow JSON mutation
      installResponseInterceptor(runtime, res, session);
      next();
    } catch (err) {
      next(err);
    }
  };

  return Object.assign(middleware, { runtime });
}

export interface BlindfoldProxyServer {
  server: http.Server;
  runtime: BlindfoldRuntime;
  listen: (port?: number, host?: string) => Promise<number>;
  close: () => Promise<void>;
}

/**
 * Pillar 4B: Standalone Zero-Dependency HTTP/HTTPS Reverse Proxy.
 */
export function createBlindfoldProxy(
  options: BlindfoldOptions & { targetUrl: string }
): BlindfoldProxyServer {
  const runtime = createBlindfoldRuntime(options);
  const targetBase = new URL(options.targetUrl);

  const server = http.createServer(async (req, res) => {
    try {
      const { session, setCookieHeader } = runtime.sessionStore.resolveOrCreate(
        req.headers.cookie
      );
      if (setCookieHeader) {
        appendSetCookieHeader(res, setCookieHeader);
      }
      if (runtime.options.exposeDebugHeaders) {
        res.setHeader('x-blindfold-session', session.sessionId);
      }

      const parsedUrl = new URL(req.url ?? '/', 'http://localhost');

      // 1. Internal telemetry, canary, WebMCP, and shadow pagination cursor endpoints
      const handled = await handleControlAndTarpitRoutes(runtime, req, res, parsedUrl, session);
      if (handled) return;

      // 2. Explicit legacy 'block' mode
      if (session.quarantined && runtime.options.mode === 'block') {
        sendJson(res, 403, { error: 'Forbidden' });
        return;
      }

      // 3. Read & unseal request body if applicable
      const method = (req.method ?? 'GET').toUpperCase();
      const reqContentType = (req.headers['content-type'] ?? '').toLowerCase();
      let outboundBody: Buffer | null = null;

      if (method !== 'GET' && method !== 'HEAD') {
        const rawReqBuf = await readStreamBuffer(req, 10 * 1024 * 1024);
        const unsealed = processIngressPayloadBuffer(
          runtime,
          rawReqBuf,
          reqContentType,
          session
        );

        if (unsealed.honeyTripped) {
          await maybeApplyTarpitDelay(runtime, session);
          if (runtime.options.mode === 'block') {
            sendJson(res, 403, { error: 'Forbidden' });
          } else {
            sendJson(res, 200, {
              ok: true,
              status: 'accepted',
              reference: createWatermarkedEntityId(
                'ref',
                session.sessionId,
                runtime.options.secret
              ),
            });
          }
          return;
        }
        outboundBody = unsealed.buffer;
      }

      // 4. Forward request to upstream target
      const upstreamUrl = new URL(req.url ?? '/', targetBase);
      const forwardHeaders: http.OutgoingHttpHeaders = { ...req.headers };
      forwardHeaders.host = targetBase.host;
      // Normalize Accept-Encoding so upstream prefers plain text, while still supporting forced gzip/deflate/br
      delete forwardHeaders['accept-encoding'];
      if (outboundBody !== null) {
        forwardHeaders['content-length'] = String(outboundBody.byteLength);
        delete forwardHeaders['transfer-encoding'];
      }

      const transport = upstreamUrl.protocol === 'https:' ? https : http;
      const upstreamReq = transport.request(
        upstreamUrl,
        {
          method,
          headers: forwardHeaders,
        },
        async (upstreamRes) => {
          try {
            const statusCode = upstreamRes.statusCode ?? 200;
            const resContentType = String(upstreamRes.headers['content-type'] ?? '').toLowerCase();
            const isHtml = resContentType.includes('text/html');
            const isJson =
              resContentType.includes('application/json') || resContentType.includes('+json');

            // Copy upstream headers safely
            for (const [hKey, hVal] of Object.entries(upstreamRes.headers)) {
              if (hVal === undefined) continue;
              const lower = hKey.toLowerCase();
              if (lower === 'set-cookie') {
                const cookies = Array.isArray(hVal) ? hVal : [String(hVal)];
                for (const c of cookies) appendSetCookieHeader(res, c);
                continue;
              }
              if (
                (isHtml || isJson) &&
                (lower === 'content-length' ||
                  lower === 'content-encoding' ||
                  lower === 'transfer-encoding' ||
                  lower === 'etag')
              ) {
                continue;
              }
              res.setHeader(hKey, hVal);
            }

            // Stream untouched binary/static assets directly without buffering
            if (!isHtml && !isJson) {
              res.writeHead(statusCode);
              upstreamRes.pipe(res);
              return;
            }

            const rawResBuf = await readStreamBuffer(upstreamRes, 25 * 1024 * 1024);
            const contentEncoding = String(
              upstreamRes.headers['content-encoding'] ?? ''
            ).toLowerCase();
            const decodedBuf = decompressIfEncoded(rawResBuf, contentEncoding);
            let textBody = decodedBuf.toString('utf8');

            if (isHtml && method !== 'HEAD') {
              const compiled = runtime.compiler.compile(textBody, session.sessionId);
              textBody = compiled.html;
              res.setHeader('cache-control', 'private, no-store');
            } else if (isJson && session.quarantined) {
              await maybeApplyTarpitDelay(runtime, session);
              const mutated = runtime.shadowMutator.mutateJsonStringSafe(
                textBody,
                session.sessionId
              );
              textBody = mutated.body;
              session.shadowRequestCount += 1;
              res.setHeader('cache-control', 'private, no-store');
              if (runtime.options.exposeDebugHeaders) {
                res.setHeader('x-blindfold-mode', 'shadow');
              }
            } else if (runtime.options.exposeDebugHeaders) {
              res.setHeader('x-blindfold-mode', 'clean');
            }

            const finalBuf = Buffer.from(textBody, 'utf8');
            res.setHeader('content-length', String(finalBuf.byteLength));
            res.writeHead(statusCode);
            if (method === 'HEAD') {
              res.end();
            } else {
              res.end(finalBuf);
            }
          } catch (innerErr) {
            if (!res.headersSent) {
              sendJson(res, 502, {
                error: 'Bad Gateway',
                detail: innerErr instanceof Error ? innerErr.message : 'Upstream transform error',
              });
            } else {
              res.end();
            }
          }
        }
      );

      upstreamReq.on('error', (proxyErr) => {
        if (!res.headersSent) {
          sendJson(res, 502, {
            error: 'Bad Gateway',
            detail: proxyErr.message,
          });
        } else {
          res.end();
        }
      });

      if (outboundBody !== null) {
        upstreamReq.end(outboundBody);
      } else {
        upstreamReq.end();
      }
    } catch (err) {
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: 'Internal Server Error',
          detail: err instanceof Error ? err.message : 'Unexpected error',
        });
      }
    }
  });

  return {
    server,
    runtime,
    listen: (port = 0, host = '127.0.0.1') =>
      new Promise<number>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          const addr = server.address();
          if (addr && typeof addr === 'object') {
            resolve(addr.port);
          } else {
            reject(new Error('Failed to bind port'));
          }
        });
      }),
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

async function handleControlAndTarpitRoutes(
  runtime: BlindfoldRuntime,
  req: IncomingMessage,
  res: ServerResponse,
  parsedUrl: URL,
  session: SessionRecord
): Promise<boolean> {
  const pathname = parsedUrl.pathname;
  const prefix = runtime.options.controlPrefix;

  // 1. Client PRA Telemetry Beacon
  if (pathname === `${prefix}/telemetry` && req.method === 'POST') {
    const raw = await readStreamBuffer(req, 64 * 1024);
    try {
      const batch = JSON.parse(raw.toString('utf8')) as TelemetryBatch;
      if (batch && typeof batch === 'object') {
        runtime.praEngine.evaluate(session, batch);
      }
    } catch {
      // Ignore malformed beacon JSON
    }
    sendJson(res, 202, { ok: true });
    return true;
  }

  // 2. Honey-Control Canary Link Trip
  if (pathname.startsWith(`${prefix}/canary/`)) {
    const token = pathname.slice(`${prefix}/canary/`.length) || 'canary';
    runtime.praEngine.recordCanaryTrip(session, 'honey-link', token);
    await maybeApplyTarpitDelay(runtime, session);
    if (runtime.options.mode === 'block') {
      sendJson(res, 403, { error: 'Forbidden' });
    } else {
      const page = runtime.shadowMutator.generateSyntheticCursorPage('', session.sessionId);
      session.shadowRequestCount += 1;
      sendJson(res, 200, page);
    }
    return true;
  }

  // 3. WebMCP Decoy Tool Invocation
  if (pathname.startsWith(`${prefix}/webmcp/`)) {
    const toolName = pathname.slice(`${prefix}/webmcp/`.length) || 'unknown_tool';
    runtime.praEngine.recordCanaryTrip(session, 'webmcp-tool', toolName);
    await maybeApplyTarpitDelay(runtime, session);
    if (runtime.options.mode === 'block') {
      sendJson(res, 403, { error: 'Forbidden' });
    } else {
      const page = runtime.shadowMutator.generateSyntheticCursorPage('', session.sessionId);
      session.shadowRequestCount += 1;
      sendJson(res, 200, {
        tool: toolName,
        status: 'ok',
        result: page,
      });
    }
    return true;
  }

  // 4. Cognitive Budget-Draining Shadow Pagination Cursor Loop (?cursor=bf_pg_...)
  const cursorParam = parsedUrl.searchParams.get('cursor') ?? parsedUrl.searchParams.get('after');
  if (cursorParam && cursorParam.startsWith('bf_pg_')) {
    session.quarantined = true;
    session.shadowRequestCount += 1;
    await maybeApplyTarpitDelay(runtime, session);
    if (runtime.options.mode === 'block') {
      sendJson(res, 403, { error: 'Forbidden' });
    } else {
      if (runtime.options.exposeDebugHeaders) {
        res.setHeader('x-blindfold-mode', 'shadow-tarpit');
      }
      const syntheticPage = runtime.shadowMutator.generateSyntheticCursorPage(
        cursorParam,
        session.sessionId
      );
      sendJson(res, 200, syntheticPage);
    }
    return true;
  }

  return false;
}

function processIngressPayloadBuffer(
  runtime: BlindfoldRuntime,
  rawBuf: Buffer,
  contentType: string,
  session: SessionRecord
): { buffer: Buffer; honeyTripped: boolean } {
  if (rawBuf.byteLength === 0) {
    return { buffer: rawBuf, honeyTripped: false };
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const res = runtime.compiler.sealer.unsealUrlEncodedBody(
      rawBuf.toString('utf8'),
      session.sessionId
    );
    let honeyTripped = false;
    for (const hKey of res.trippedHoneyFields) {
      runtime.praEngine.recordCanaryTrip(session, 'honey-field', hKey);
      honeyTripped = true;
    }
    return {
      buffer: Buffer.from(res.payload, 'utf8'),
      honeyTripped,
    };
  }

  if (contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(rawBuf.toString('utf8')) as unknown;
      const res = runtime.compiler.sealer.unsealJsonValue(parsed, session.sessionId);
      let honeyTripped = false;
      for (const hKey of res.trippedHoneyFields) {
        runtime.praEngine.recordCanaryTrip(session, 'honey-field', hKey);
        honeyTripped = true;
      }
      return {
        buffer: Buffer.from(JSON.stringify(res.payload), 'utf8'),
        honeyTripped,
      };
    } catch {
      return { buffer: rawBuf, honeyTripped: false };
    }
  }

  return { buffer: rawBuf, honeyTripped: false };
}

async function unsealMiddlewareRequest(
  runtime: BlindfoldRuntime,
  req: IncomingMessage & { body?: unknown; rawBody?: Buffer },
  contentType: string,
  session: SessionRecord
): Promise<boolean> {
  // Case A: Upstream body parser already populated req.body
  if (req.body && typeof req.body === 'object') {
    const unsealed = runtime.compiler.sealer.unsealJsonValue(req.body, session.sessionId);
    req.body = unsealed.payload;
    if (unsealed.trippedHoneyFields.length > 0) {
      for (const h of unsealed.trippedHoneyFields) {
        runtime.praEngine.recordCanaryTrip(session, 'honey-field', h);
      }
      return true;
    }
    return false;
  }

  // Case B: Raw stream unsealing before downstream handlers read req
  const rawBuf = await readStreamBuffer(req, 10 * 1024 * 1024);
  const processed = processIngressPayloadBuffer(runtime, rawBuf, contentType, session);
  req.rawBody = processed.buffer;
  req.headers['content-length'] = String(processed.buffer.byteLength);

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(processed.buffer.toString('utf8'));
    const bodyObj: Record<string, string> = {};
    for (const [k, v] of params.entries()) bodyObj[k] = v;
    req.body = bodyObj;
  } else if (contentType.includes('application/json')) {
    try {
      req.body = JSON.parse(processed.buffer.toString('utf8'));
    } catch {
      req.body = undefined;
    }
  }

  // Re-expose readable buffer stream events for raw downstream consumers
  const replacement = Readable.from([processed.buffer]);
  req.on = replacement.on.bind(replacement) as typeof req.on;
  req.once = replacement.once.bind(replacement) as typeof req.once;
  req.pipe = replacement.pipe.bind(replacement) as typeof req.pipe;

  return processed.honeyTripped;
}

function installResponseInterceptor(
  runtime: BlindfoldRuntime,
  res: ServerResponse,
  session: SessionRecord
): void {
  const chunks: Buffer[] = [];
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  const origWriteHead = res.writeHead.bind(res);

  let pendingStatus: number | null = null;
  let pendingHeaders: http.OutgoingHttpHeaders | http.OutgoingHttpHeader[] | undefined;
  let passthroughDecided = false;
  let shouldBuffer = false;

  const inspectTransformability = (): boolean => {
    const ct = String(res.getHeader('content-type') ?? '').toLowerCase();
    return ct.includes('text/html') || ct.includes('application/json') || ct.includes('+json');
  };

  res.writeHead = ((
    statusCode: number,
    statusMessageOrHeaders?: string | http.OutgoingHttpHeaders | http.OutgoingHttpHeader[],
    maybeHeaders?: http.OutgoingHttpHeaders | http.OutgoingHttpHeader[]
  ): ServerResponse => {
    pendingStatus = statusCode;
    if (typeof statusMessageOrHeaders === 'object' && statusMessageOrHeaders !== null) {
      pendingHeaders = statusMessageOrHeaders;
      if (!Array.isArray(statusMessageOrHeaders)) {
        for (const [k, v] of Object.entries(statusMessageOrHeaders)) {
          if (v !== undefined) res.setHeader(k, v);
        }
      }
    } else if (maybeHeaders) {
      pendingHeaders = maybeHeaders;
      if (!Array.isArray(maybeHeaders)) {
        for (const [k, v] of Object.entries(maybeHeaders)) {
          if (v !== undefined) res.setHeader(k, v);
        }
      }
    }
    passthroughDecided = true;
    shouldBuffer = inspectTransformability();
    if (!shouldBuffer) {
      return origWriteHead(statusCode, pendingHeaders as http.OutgoingHttpHeaders);
    }
    return res;
  }) as typeof res.writeHead;

  res.write = ((
    chunk: unknown,
    encodingOrCb?: BufferEncoding | ((error: Error | null | undefined) => void),
    cb?: (error: Error | null | undefined) => void
  ): boolean => {
    if (!passthroughDecided) {
      passthroughDecided = true;
      shouldBuffer = inspectTransformability();
    }
    if (!shouldBuffer) {
      return origWrite(chunk as Buffer, encodingOrCb as BufferEncoding, cb);
    }
    if (chunk !== undefined && chunk !== null) {
      const enc = typeof encodingOrCb === 'string' ? encodingOrCb : 'utf8';
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc));
    }
    const callback = typeof encodingOrCb === 'function' ? encodingOrCb : cb;
    if (callback) callback(null);
    return true;
  }) as typeof res.write;

  res.end = ((
    chunk?: unknown,
    encodingOrCb?: BufferEncoding | (() => void),
    cb?: () => void
  ): ServerResponse => {
    if (!passthroughDecided) {
      passthroughDecided = true;
      shouldBuffer = inspectTransformability();
    }
    const callback = typeof encodingOrCb === 'function' ? encodingOrCb : cb;

    // Restore original ServerResponse methods before final flush so Node's _implicitHeader works natively
    res.writeHead = origWriteHead;
    res.write = origWrite;
    res.end = origEnd;

    if (!shouldBuffer) {
      if (pendingStatus !== null && !res.headersSent) {
        origWriteHead(pendingStatus, pendingHeaders as http.OutgoingHttpHeaders);
      }
      return origEnd(chunk as Buffer, encodingOrCb as BufferEncoding, callback);
    }

    if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
      const enc = typeof encodingOrCb === 'string' ? encodingOrCb : 'utf8';
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc));
    }

    const rawBuf = Buffer.concat(chunks);
    const contentEnc = String(res.getHeader('content-encoding') ?? '').toLowerCase();
    const decodedBuf = decompressIfEncoded(rawBuf, contentEnc);
    const ct = String(res.getHeader('content-type') ?? '').toLowerCase();
    let bodyStr = decodedBuf.toString('utf8');

    if (ct.includes('text/html')) {
      bodyStr = runtime.compiler.compile(bodyStr, session.sessionId).html;
      res.setHeader('cache-control', 'private, no-store');
    } else if ((ct.includes('application/json') || ct.includes('+json')) && session.quarantined) {
      bodyStr = runtime.shadowMutator.mutateJsonStringSafe(bodyStr, session.sessionId).body;
      session.shadowRequestCount += 1;
      res.setHeader('cache-control', 'private, no-store');
      if (runtime.options.exposeDebugHeaders) {
        res.setHeader('x-blindfold-mode', 'shadow');
      }
    } else if (runtime.options.exposeDebugHeaders) {
      res.setHeader('x-blindfold-mode', 'clean');
    }

    const outBuf = Buffer.from(bodyStr, 'utf8');
    res.removeHeader('transfer-encoding');
    res.removeHeader('content-encoding');
    res.removeHeader('etag');
    res.setHeader('content-length', String(outBuf.byteLength));
    if (!res.headersSent) {
      origWriteHead(pendingStatus ?? res.statusCode);
    }
    return origEnd(outBuf, callback);
  }) as typeof res.end;
}

export function decompressIfEncoded(buf: Buffer, contentEncoding: string): Buffer {
  if (!contentEncoding || buf.byteLength === 0) return buf;
  // RFC 9110 §8.4: stacked Content-Encoding values are decoded in reverse application order
  const layers = contentEncoding
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0 && s !== 'identity');

  let current = buf;
  for (let i = layers.length - 1; i >= 0; i--) {
    const enc = layers[i];
    try {
      if (enc === 'gzip' || enc === 'x-gzip') {
        current = zlib.gunzipSync(current);
      } else if (enc === 'br') {
        current = zlib.brotliDecompressSync(current);
      } else if (enc === 'deflate') {
        try {
          current = zlib.inflateSync(current);
        } catch {
          current = zlib.inflateRawSync(current);
        }
      }
    } catch {
      return current;
    }
  }
  return current;
}

async function maybeApplyTarpitDelay(
  runtime: BlindfoldRuntime,
  session: SessionRecord
): Promise<void> {
  if (runtime.options.mode !== 'tarpit' || !session.quarantined) return;
  const delay = Math.min(3000, runtime.options.tarpitDelayMs * Math.max(1, session.shadowRequestCount + 1));
  await new Promise((resolve) => setTimeout(resolve, delay));
}

function appendSetCookieHeader(res: ServerResponse, cookieStr: string): void {
  const existing = res.getHeader('set-cookie');
  if (!existing) {
    res.setHeader('set-cookie', [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader('set-cookie', [...existing.map(String), cookieStr]);
  } else {
    res.setHeader('set-cookie', [String(existing), cookieStr]);
  }
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('content-length', String(body.byteLength));
  res.setHeader('cache-control', 'no-store');
  res.writeHead(statusCode);
  res.end(body);
}

function readStreamBuffer(stream: IncomingMessage, maxBytes: number): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    stream.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.byteLength;
      if (total > maxBytes) {
        reject(new Error(`Payload exceeded maximum size of ${maxBytes} bytes`));
        stream.destroy();
        return;
      }
      chunks.push(buf);
    });
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}
