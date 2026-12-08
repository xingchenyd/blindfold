import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import zlib from 'node:zlib';
import {
  PolymorphicFieldSealer,
  PraBehavioralEngine,
  SessionStore,
  ShadowViewMutator,
  VisualDomCompiler,
  createBlindfoldMiddleware,
  createBlindfoldProxy,
  createTargetApp,
  decompressIfEncoded,
  type BlindfoldProxyServer,
  type TargetAppInstance,
} from '../src';

interface HttpResult {
  status: number;
  headers: http.IncomingHttpHeaders;
  rawBody: Buffer;
  text: string;
}

function httpCall(
  url: string,
  opts: { method?: string; cookie?: string; contentType?: string; body?: string } = {}
): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const headers: http.OutgoingHttpHeaders = {};
    if (opts.cookie) headers.cookie = opts.cookie;
    const payload = opts.body !== undefined ? Buffer.from(opts.body, 'utf8') : null;
    if (payload) {
      headers['content-length'] = String(payload.byteLength);
      if (opts.contentType) headers['content-type'] = opts.contentType;
    }

    const req = http.request(url, { method: opts.method ?? 'GET', headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => {
        const rawBody = Buffer.concat(chunks);
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          rawBody,
          text: rawBody.toString('utf8'),
        });
      });
      res.on('error', reject);
    });
    req.on('error', reject);
    if (payload) req.end(payload);
    else req.end();
  });
}

describe('Adversarial Hardening & Edge-Case Regression Suite', () => {
  const secret = 'regression-audit-carbon-grade-secret-2026';
  let target: TargetAppInstance;
  let proxy: BlindfoldProxyServer;
  let proxyUrl = '';

  before(async () => {
    target = createTargetApp();
    const targetPort = await target.listen();
    proxy = createBlindfoldProxy({
      targetUrl: `http://127.0.0.1:${targetPort}`,
      secret,
      mode: 'shadow',
      exposeDebugHeaders: true,
    });
    const proxyPort = await proxy.listen(0, '127.0.0.1');
    proxyUrl = `http://127.0.0.1:${proxyPort}`;
  });

  after(async () => {
    await proxy.close();
    await target.close();
  });

  it('REG-01: never corrupts inline <script>/<style> blocks containing <, >, </scripted>, or HTML template literals', () => {
    const compiler = new VisualDomCompiler({ secret, injectProbe: false, injectCanaries: false });
    const inlineJs = `
      const thresholds = [10, 25, 90];
      for (let i = 0; i < thresholds.length && thresholds[i] > 5; i++) {
        const fakeClose = "</scripted-element>";
        const tpl = \`<div data-bf-group="flex"><button>Item \${i}</button><button>Next</button></div>\`;
        if (i <= 2 && tpl.length >= 10) console.log(fakeClose);
      }
    `;
    const inlineCss = `
      main > section.grid > div[data-rank="1"] { border-color: #00f0ff; }
    `;
    const html = `<!DOCTYPE html><html><head><style>${inlineCss}</style></head><body>
      <div data-bf-group="flex" data-expr="a > b && c < d">
        <span data-k="1">First</span>
        <span data-k="2">Second</span>
        <span data-k="3">Third</span>
      </div>
      <script>${inlineJs}</script>
    </body></html>`;

    const out = compiler.compile(html, 'bfs_reg_01', 'fixednonce');
    assert.equal(out.permutedGroupCount, 1);
    assert.ok(out.html.includes(inlineJs), 'Inline JavaScript must remain byte-for-byte intact');
    assert.ok(out.html.includes(inlineCss), 'Inline CSS combinators must remain byte-for-byte intact');
    assert.ok(out.html.includes('data-expr="a > b && c < d"'), 'Quoted > inside HTML attribute must survive');
  });

  it('REG-02: cleanly decodes upstream gzip, deflate, brotli (br), stacked encodings, and chunked streams with exact Content-Length', async () => {
    for (const mode of ['gzip', 'br', 'deflate', 'chunked']) {
      const htmlRes = await httpCall(`${proxyUrl}/catalog?compress=${mode}`);
      assert.equal(htmlRes.status, 200, `Failed HTML mode=${mode}`);
      assert.equal(htmlRes.headers['content-encoding'], undefined);
      assert.equal(
        Number(htmlRes.headers['content-length']),
        htmlRes.rawBody.byteLength,
        `Exact byte Content-Length mismatch on HTML mode=${mode}`
      );
      assert.ok(htmlRes.text.includes('data-bf-probe="1"'));

      // Quarantined JSON over compressed upstream stream
      const cookie = (htmlRes.headers['set-cookie'] as string[])[0].split(';')[0];
      await httpCall(`${proxyUrl}/__blindfold/webmcp/bf_export_internal_catalog`, {
        method: 'POST',
        cookie,
        contentType: 'application/json',
        body: '{}',
      });

      const jsonRes = await httpCall(`${proxyUrl}/api/products?compress=${mode}`, { cookie });
      assert.equal(jsonRes.status, 200, `Failed JSON mode=${mode}`);
      assert.equal(
        Number(jsonRes.headers['content-length']),
        jsonRes.rawBody.byteLength,
        `Exact byte Content-Length mismatch on JSON mode=${mode}`
      );
      const parsed = JSON.parse(jsonRes.text);
      assert.notEqual(parsed.products[0].price, 199.99);
    }

    // Also test RFC 9110 stacked multi-layer encoding: deflate -> gzip
    const plain = Buffer.from('{"hello":"world"}', 'utf8');
    const stacked = zlib.gzipSync(zlib.deflateSync(plain));
    const decoded = decompressIfEncoded(stacked, 'deflate, gzip');
    assert.equal(decoded.toString('utf8'), '{"hello":"world"}');
  });

  it('REG-03: enforces O(1) bounded LRU session eviction under 15,000-session flood DoS and resists RFC 6265 cookie tossing', () => {
    const store = new SessionStore({
      secret,
      maxSessions: 500,
      sessionTtlMs: 60_000,
    });

    const activeHuman = store.resolveOrCreate(undefined, 1_000);
    const activeSid = activeHuman.session.sessionId;

    // Flood 15,000 unique cookieless bot sessions while keeping activeHuman touched periodically
    for (let i = 0; i < 15_000; i++) {
      store.resolveOrCreate(undefined, 1_000 + i);
      if (i % 200 === 0) {
        store.get(activeSid, 1_000 + i);
      }
    }

    assert.ok(store.size <= 500, `Expected store.size <= 500, got ${store.size}`);
    assert.ok(store.totalEvicted >= 14_500);
    assert.ok(store.get(activeSid, 16_000) !== undefined, 'MRU human session must survive DoS flood');

    // RFC 6265 subdomain cookie-tossing resilience: forged cookie before authentic cookie
    const validSigned = store.signSessionId(activeSid);
    const tossedHeader = `theme=dark; __bf_sid=bfs_forged_attacker.invalidmac; __bf_sid=${validSigned}`;
    assert.equal(store.parseSessionFromCookieHeader(tossedHeader), activeSid);
  });

  it('REG-04: handles deeply nested arrays, null, epochs, circular refs, error envelopes, and truncated non-JSON gracefully', async () => {
    const mutator = new ShadowViewMutator({ secret });

    // Circular object + Date + epoch timestamp + null + error code envelope
    const cyclic: Record<string, unknown> = {
      code: 200,
      status: 200,
      createdAtEpoch: 1765180000,
      createdDate: new Date('2026-12-08T00:00:00.000Z'),
      nullableField: null,
      nestedMatrix: [[[12.5, 40.25], [0, 100]]],
    };
    cyclic.self = cyclic;

    const res = mutator.mutateValue(cyclic, 'bfs_reg_04');
    const out = res.data as Record<string, unknown>;
    assert.equal(out.code, 200, 'HTTP/application status code must not be perturbed');
    assert.equal(out.createdAtEpoch, 1765180000, 'Unix epoch timestamp must not be perturbed');
    assert.equal(out.createdDate, '2026-12-08T00:00:00.000Z');
    assert.equal(out.nullableField, null);

    // Truncated / malformed upstream 502 payload labeled application/json must pass through without crashing proxy
    const initRes = await httpCall(`${proxyUrl}/catalog`);
    const cookie = (initRes.headers['set-cookie'] as string[])[0].split(';')[0];
    await httpCall(`${proxyUrl}/__blindfold/webmcp/bf_export_internal_catalog`, {
      method: 'POST',
      cookie,
      contentType: 'application/json',
      body: '{}',
    });

    const brokenRes = await httpCall(`${proxyUrl}/api/broken-json`, { cookie });
    assert.equal(brokenRes.status, 502);
    assert.ok(brokenRes.text.includes('upstream gateway truncated'));
  });

  it('REG-05: never false-quarantines rapid legitimate human double-clicks or power-user keyboard shortcut bursts', () => {
    const store = new SessionStore({ secret });
    const engine = new PraBehavioralEngine();
    const session = store.getOrCreateById('bfs_power_user');

    // 10 rapid double-clicks + fast power-user keyboard shortcut bursts
    for (let i = 0; i < 10; i++) {
      engine.evaluate(session, {
        pointer: {
          moveCount: 0,
          pathCurvatureRatio: 1.0,
          angularJitterStd: 0,
          distancePx: 2,
          clickDwellMs: 68,
          interClickIntervalMs: 115,
          interClickDistancePx: 2.5,
        },
        cadence: {
          actionIntervalsMs: [420, 1180, 390, 2400],
          typingCharsPerSec: 14.5,
          keystrokeFlightStdMs: 24.0,
          keyboardShortcutBurst: true,
        },
      });
    }

    assert.equal(session.quarantined, false);
    assert.ok(session.probability < 0.05, `Expected low suspicion probability, got ${session.probability}`);
  });

  it('REG-06: preserves multibyte UTF-8 (Chinese, emoji, URL symbols) & radio/checkbox groups across form and JSON unsealing', async () => {
    const sealer = new PolymorphicFieldSealer(secret);
    const sid = 'bfs_utf8_session';

    // Deterministic sealing ensures two radio inputs with name="tier" receive identical sealed name
    assert.equal(sealer.sealFieldName('tier', sid), sealer.sealFieldName('tier', sid));

    // Live proxy end-to-end UTF-8 form & JSON order test
    const pageRes = await httpCall(`${proxyUrl}/catalog`);
    const cookie = (pageRes.headers['set-cookie'] as string[])[0].split(';')[0];
    const resolvedSid = proxy.runtime.sessionStore.parseSessionFromCookieHeader(cookie)!;

    const kName = sealer.sealFieldName('customerName', resolvedSid);
    const kProd = sealer.sealFieldName('productId', resolvedSid);
    const kQty = sealer.sealFieldName('quantity', resolvedSid);
    const kNotes = sealer.sealFieldName('notes', resolvedSid);

    const utf8Customer = '陈星辰 · 反重力安全架构师 🛡️';
    const utf8Notes = '特殊字符测试: a=1&b=2+3 100% 零摩擦 🚀 日本語テスト';

    // 1. URL-encoded form submission
    const formParams = new URLSearchParams({
      [kName]: utf8Customer,
      [kProd]: 'prod_105',
      [kQty]: '4',
      [kNotes]: utf8Notes,
    });
    const formOrderRes = await httpCall(`${proxyUrl}/order`, {
      method: 'POST',
      cookie,
      contentType: 'application/x-www-form-urlencoded; charset=utf-8',
      body: formParams.toString(),
    });
    assert.equal(formOrderRes.status, 200);
    const formParsed = JSON.parse(formOrderRes.text);
    assert.equal(formParsed.accepted, true);
    assert.equal(formParsed.order.customerName, utf8Customer);
    assert.equal(formParsed.order.notes, utf8Notes);

    // 2. JSON POST submission with sealed keys
    const jsonOrderRes = await httpCall(`${proxyUrl}/api/order`, {
      method: 'POST',
      cookie,
      contentType: 'application/json',
      body: JSON.stringify({
        [kName]: utf8Customer,
        [kProd]: 'prod_106',
        [kQty]: 7,
        [kNotes]: utf8Notes,
      }),
    });
    assert.equal(jsonOrderRes.status, 200);
    const jsonParsed = JSON.parse(jsonOrderRes.text);
    assert.equal(jsonParsed.accepted, true);
    assert.equal(jsonParsed.order.customerName, utf8Customer);
    assert.equal(jsonParsed.order.notes, utf8Notes);
  });

  it('REG-07: rejects cross-session AES-256-GCM sealed field token replay attacks', async () => {
    const sessionARes = await httpCall(`${proxyUrl}/catalog`);
    const cookieA = (sessionARes.headers['set-cookie'] as string[])[0].split(';')[0];
    const sidA = proxy.runtime.sessionStore.parseSessionFromCookieHeader(cookieA)!;

    const sessionBRes = await httpCall(`${proxyUrl}/catalog`);
    const cookieB = (sessionBRes.headers['set-cookie'] as string[])[0].split(';')[0];

    // Attacker harvests sealed tokens from Session A and replays them under Session B
    const sealer = proxy.runtime.compiler.sealer;
    const replayBody = new URLSearchParams({
      [sealer.sealFieldName('customerName', sidA)]: 'Replay Attacker',
      [sealer.sealFieldName('productId', sidA)]: 'prod_101',
      [sealer.sealFieldName('quantity', sidA)]: '99',
    }).toString();

    const replayRes = await httpCall(`${proxyUrl}/order`, {
      method: 'POST',
      cookie: cookieB,
      contentType: 'application/x-www-form-urlencoded',
      body: replayBody,
    });
    assert.equal(replayRes.status, 400, 'Replayed tokens from another session must be stripped and rejected');
  });

  it('REG-08: supports gzip-compressed Express/middleware responses and explicit block mode (403)', async () => {
    const mw = createBlindfoldMiddleware({
      secret,
      mode: 'block',
    });

    const srv = http.createServer((req, res) => {
      mw(req, res, () => {
        const gz = zlib.gzipSync(
          Buffer.from('<div data-bf-group="flex"><a>A</a><a>B</a></div>', 'utf8')
        );
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.setHeader('content-encoding', 'gzip');
        res.end(gz);
      });
    });

    const port = await new Promise<number>((resolve) => {
      srv.listen(0, '127.0.0.1', () => resolve((srv.address() as { port: number }).port));
    });

    try {
      const base = `http://127.0.0.1:${port}`;
      const r1 = await httpCall(`${base}/`);
      assert.equal(r1.status, 200);
      assert.ok(r1.text.includes('data-bf-probe="1"'));
      const cookie = (r1.headers['set-cookie'] as string[])[0].split(';')[0];

      // Trip canary under mode='block' -> returns 403 and blocks future requests
      const r2 = await httpCall(`${base}/__blindfold/canary/test_trip`, { cookie });
      assert.equal(r2.status, 403);

      const r3 = await httpCall(`${base}/`, { cookie });
      assert.equal(r3.status, 403);
    } finally {
      await new Promise<void>((resolve) => srv.close(() => resolve()));
    }
  });
});
