import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import {
  CANONICAL_PRODUCTS,
  createBlindfoldMiddleware,
  createBlindfoldProxy,
  createTargetApp,
  extractWatermarks,
  type BlindfoldProxyServer,
  type TargetAppInstance,
} from '../src';

interface SimpleRes {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}

function sendHttp(
  url: string,
  opts: { method?: string; cookie?: string; contentType?: string; body?: string } = {}
): Promise<SimpleRes> {
  return new Promise((resolve, reject) => {
    const headers: http.OutgoingHttpHeaders = {};
    if (opts.cookie) headers.cookie = opts.cookie;
    const buf = opts.body !== undefined ? Buffer.from(opts.body, 'utf8') : null;
    if (buf) {
      headers['content-length'] = String(buf.byteLength);
      if (opts.contentType) headers['content-type'] = opts.contentType;
    }

    const req = http.request(url, { method: opts.method ?? 'GET', headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        })
      );
      res.on('error', reject);
    });
    req.on('error', reject);
    if (buf) req.end(buf);
    else req.end();
  });
}

function getCookie(headers: http.IncomingHttpHeaders): string {
  const sc = headers['set-cookie'];
  const first = Array.isArray(sc) ? sc[0] : sc;
  assert.ok(first, 'Expected Set-Cookie header from Blindfold');
  return first.split(';')[0];
}

describe('Pillar 4: End-to-End HTTP Reverse Proxy & Middleware Integration', () => {
  const secret = 'integration-test-secret-blindfold-2026';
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

  it('serves permuted layout-safe HTML, accepts sealed form POST, and returns authentic JSON to human sessions', async () => {
    const htmlRes = await sendHttp(`${proxyUrl}/catalog`);
    assert.equal(htmlRes.status, 200);
    const cookie = getCookie(htmlRes.headers);

    // Send organic pointer & typing telemetry
    const telRes = await sendHttp(`${proxyUrl}/__blindfold/telemetry`, {
      method: 'POST',
      cookie,
      contentType: 'application/json',
      body: JSON.stringify({
        pointer: {
          moveCount: 22,
          pathCurvatureRatio: 1.09,
          angularJitterStd: 0.06,
          distancePx: 290,
          clickDwellMs: 95,
        },
      }),
    });
    assert.equal(telRes.status, 202);

    // Extract sealed form field names from HTML
    const formMatch = /<form\b[^>]*id="order-form"[^>]*>([\s\S]*?)<\/form>/i.exec(htmlRes.body);
    assert.ok(formMatch);
    const inputNames: string[] = [];
    let honeyName = '';
    for (const tagMatch of formMatch[1].matchAll(/<input\b[^>]*>/gi)) {
      const nm = /\bname="([^"]+)"/i.exec(tagMatch[0])?.[1];
      if (!nm) continue;
      if (nm.startsWith('bf_h_')) honeyName = nm;
      else inputNames.push(nm);
    }
    const notesName = /<textarea\b[^>]*\bname="([^"]+)"/i.exec(formMatch[1])?.[1]!;

    const formBody = new URLSearchParams({
      [inputNames[0]]: 'Alice Human',
      [inputNames[1]]: 'prod_103',
      [inputNames[2]]: '3',
      [notesName]: 'Production human order',
      [honeyName]: '',
    }).toString();

    const orderRes = await sendHttp(`${proxyUrl}/order`, {
      method: 'POST',
      cookie,
      contentType: 'application/x-www-form-urlencoded',
      body: formBody,
    });
    assert.equal(orderRes.status, 200);
    const orderData = JSON.parse(orderRes.body);
    assert.equal(orderData.accepted, true);
    assert.equal(orderData.order.customerName, 'Alice Human');
    assert.equal(orderData.order.productId, 'prod_103');
    assert.equal(orderData.order.quantity, 3);

    // Verify authentic API catalog prices
    const apiRes = await sendHttp(`${proxyUrl}/api/products`, { cookie });
    assert.equal(apiRes.status, 200);
    assert.equal(apiRes.headers['x-blindfold-mode'], 'clean');
    const apiData = JSON.parse(apiRes.body);
    assert.equal(apiData.products.length, CANONICAL_PRODUCTS.length);
    assert.equal(apiData.products[0].price, 199.99);
  });

  it('silently quarantines SoM/PRA agents and serves referentially consistent watermarked shadow JSON with zero 403s', async () => {
    const htmlRes = await sendHttp(`${proxyUrl}/catalog`);
    const cookie = getCookie(htmlRes.headers);

    // Agent injects Set-of-Marks overlay & sweeps bounding rects
    await sendHttp(`${proxyUrl}/__blindfold/telemetry`, {
      method: 'POST',
      cookie,
      contentType: 'application/json',
      body: JSON.stringify({
        dom: {
          somOverlayDetected: true,
          maxInjectedZIndex: 2147483647,
          syncBoundingRectSweepCount: 52,
        },
        cadence: {
          actionIntervalsMs: [2100, 2105, 2098],
          programmaticInputDetected: true,
        },
      }),
    });

    const listRes = await sendHttp(`${proxyUrl}/api/products`, { cookie });
    assert.equal(listRes.status, 200, 'Must never return 403 tip-off in shadow mode');
    assert.equal(listRes.headers['x-blindfold-mode'], 'shadow');

    const detailRes = await sendHttp(`${proxyUrl}/api/products/prod_101`, { cookie });
    assert.equal(detailRes.status, 200);

    const listJson = JSON.parse(listRes.body);
    const detailJson = JSON.parse(detailRes.body);
    const list101 = listJson.products.find((p: { id: string }) => p.id === 'prod_101');

    assert.notEqual(list101.price, 199.99);
    assert.equal(list101.price, detailJson.price, 'Cross-endpoint price must be identical');
    assert.equal(list101.stock, detailJson.stock, 'Cross-endpoint stock must be identical');
    assert.equal(listJson.has_more, true);
    assert.ok(String(listJson.next_cursor).startsWith('bf_pg_'));

    // Follow shadow pagination cursor without hitting upstream
    const upstreamHitsBefore = target.apiHitCount;
    const cursorRes = await sendHttp(
      `${proxyUrl}/api/products?cursor=${encodeURIComponent(listJson.next_cursor)}`,
      { cookie }
    );
    assert.equal(cursorRes.status, 200);
    assert.equal(target.apiHitCount, upstreamHitsBefore, 'Cursor tarpit must shield upstream DB');

    const watermarks = extractWatermarks(listRes.body, secret);
    assert.ok(watermarks.length >= 2);
    assert.ok(watermarks.every((w) => w.valid));
  });

  it('quarantines bots filling hidden honey-fields and intercepts bot write spam with deceptive 200 OK', async () => {
    const htmlRes = await sendHttp(`${proxyUrl}/catalog`);
    const cookie = getCookie(htmlRes.headers);
    const ordersBefore = target.orders.length;

    const honeyMatch = /\bname="(bf_h_[^"]+)"/i.exec(htmlRes.body);
    assert.ok(honeyMatch);

    const botSubmit = await sendHttp(`${proxyUrl}/order`, {
      method: 'POST',
      cookie,
      contentType: 'application/x-www-form-urlencoded',
      body: new URLSearchParams({
        [honeyMatch[1]]: 'autofilled-by-llm-agent',
      }).toString(),
    });

    assert.equal(botSubmit.status, 200);
    assert.equal(target.orders.length, ordersBefore, 'Upstream DB must not receive honey-tripped bot spam');
    const wm = extractWatermarks(botSubmit.body, secret);
    assert.equal(wm.length, 1);
    assert.equal(wm[0].valid, true);
  });

  it('works as an in-process Connect/Express-compatible middleware (createBlindfoldMiddleware)', async () => {
    const mw = createBlindfoldMiddleware({
      secret,
      mode: 'shadow',
      exposeDebugHeaders: true,
    });

    const appServer = http.createServer((req, res) => {
      mw(req, res, () => {
        if (req.url === '/page') {
          res.setHeader('content-type', 'text/html; charset=utf-8');
          res.end('<div data-bf-group="flex"><span>One</span><span>Two</span><span>Three</span></div>');
          return;
        }
        if (req.url === '/data') {
          res.setHeader('content-type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ id: 'acct_1', balance: 5000, active: true }));
          return;
        }
        res.statusCode = 404;
        res.end('Not found');
      });
    });

    const port = await new Promise<number>((resolve) => {
      appServer.listen(0, '127.0.0.1', () => {
        resolve((appServer.address() as { port: number }).port);
      });
    });

    try {
      const base = `http://127.0.0.1:${port}`;
      const pageRes = await sendHttp(`${base}/page`);
      assert.equal(pageRes.status, 200);
      assert.ok(pageRes.body.includes('data-bf-probe="1"'));
      const cookie = getCookie(pageRes.headers);

      // Trip WebMCP decoy endpoint directly on middleware
      const mcpRes = await sendHttp(`${base}/__blindfold/webmcp/bf_batch_query_inventory`, {
        method: 'POST',
        cookie,
        contentType: 'application/json',
        body: '{}',
      });
      assert.equal(mcpRes.status, 200);

      // Subsequent /data call returns shadow balance != 5000
      const dataRes = await sendHttp(`${base}/data`, { cookie });
      assert.equal(dataRes.status, 200);
      assert.equal(dataRes.headers['x-blindfold-mode'], 'shadow');
      const parsed = JSON.parse(dataRes.body);
      assert.notEqual(parsed.balance, 5000);
      assert.equal(parsed.active, true);
    } finally {
      await new Promise<void>((resolve) => appServer.close(() => resolve()));
    }
  });
});
