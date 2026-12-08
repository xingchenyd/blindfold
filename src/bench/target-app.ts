import http from 'node:http';
import { URL } from 'node:url';
import zlib from 'node:zlib';

export interface ProductEntity {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  rating: number;
  inStock: boolean;
  discontinuedAt: string | null;
  updatedAt: string;
  metrics: {
    monthlyOrders: number;
    p99LatencyMs: number;
  };
}

export const CANONICAL_PRODUCTS: ProductEntity[] = [
  {
    id: 'prod_101',
    sku: 'SKU-PRISM-101',
    name: 'PrismEdge Hardware Security Module',
    price: 199.99,
    stock: 48,
    rating: 4.9,
    inStock: true,
    discontinuedAt: null,
    updatedAt: '2026-12-01T00:00:00.000Z',
    metrics: { monthlyOrders: 320, p99LatencyMs: 1.8 },
  },
  {
    id: 'prod_102',
    sku: 'SKU-AEGIS-102',
    name: 'AegisZero Enterprise API Gateway',
    price: 449.5,
    stock: 19,
    rating: 4.8,
    inStock: true,
    discontinuedAt: null,
    updatedAt: '2026-12-01T00:00:00.000Z',
    metrics: { monthlyOrders: 185, p99LatencyMs: 2.4 },
  },
  {
    id: 'prod_103',
    sku: 'SKU-SPECTRA-103',
    name: 'SpectraMesh Telemetry Collector',
    price: 89.0,
    stock: 140,
    rating: 4.7,
    inStock: true,
    discontinuedAt: null,
    updatedAt: '2026-12-01T00:00:00.000Z',
    metrics: { monthlyOrders: 610, p99LatencyMs: 1.2 },
  },
  {
    id: 'prod_104',
    sku: 'SKU-VORTEX-104',
    name: 'VortexKMS Deterministic Vault',
    price: 799.95,
    stock: 12,
    rating: 4.9,
    inStock: true,
    discontinuedAt: null,
    updatedAt: '2026-12-01T00:00:00.000Z',
    metrics: { monthlyOrders: 94, p99LatencyMs: 3.1 },
  },
  {
    id: 'prod_105',
    sku: 'SKU-CHRONO-105',
    name: 'ChronoTrace Forensic Log Anchor',
    price: 159.25,
    stock: 75,
    rating: 4.6,
    inStock: true,
    discontinuedAt: null,
    updatedAt: '2026-12-01T00:00:00.000Z',
    metrics: { monthlyOrders: 245, p99LatencyMs: 1.5 },
  },
  {
    id: 'prod_106',
    sku: 'SKU-NEXUS-106',
    name: 'NexusShield Zero-Trust Envoy',
    price: 329.99,
    stock: 33,
    rating: 4.8,
    inStock: true,
    discontinuedAt: null,
    updatedAt: '2026-12-01T00:00:00.000Z',
    metrics: { monthlyOrders: 162, p99LatencyMs: 2.0 },
  },
];

export interface RecordedOrder {
  orderId: string;
  customerName: string;
  productId: string;
  quantity: number;
  notes: string;
}

export interface TargetAppInstance {
  server: http.Server;
  orders: RecordedOrder[];
  apiHitCount: number;
  listen: () => Promise<number>;
  close: () => Promise<void>;
}

/**
 * Realistic multi-route SaaS & E-Commerce upstream application for live HTTP benchmarking
 * and integration/regression testing. Always binds to ephemeral OS ports (`listen(0)`).
 */
export function createTargetApp(): TargetAppInstance {
  const orders: RecordedOrder[] = [];
  let apiHitCount = 0;

  const instance: TargetAppInstance = {
    server: http.createServer(),
    orders,
    get apiHitCount() {
      return apiHitCount;
    },
    listen: () =>
      new Promise<number>((resolve, reject) => {
        instance.server.once('error', reject);
        instance.server.listen(0, '127.0.0.1', () => {
          const addr = instance.server.address();
          if (addr && typeof addr === 'object') {
            resolve(addr.port);
          } else {
            reject(new Error('Failed to bind target app ephemeral port'));
          }
        });
      }),
    close: () =>
      new Promise<void>((resolve, reject) => {
        instance.server.close((err) => (err ? reject(err) : resolve()));
      }),
  };

  instance.server.on('request', async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const pathname = url.pathname;

    // 1. HTML Storefront
    if ((pathname === '/' || pathname === '/catalog') && req.method === 'GET') {
      const html = renderCatalogHtml();
      const compress = url.searchParams.get('compress');
      sendMaybeCompressed(res, 200, 'text/html; charset=utf-8', html, compress);
      return;
    }

    // 2. Canonical Product Collection JSON API
    if (pathname === '/api/products' && req.method === 'GET') {
      apiHitCount++;
      const payload = JSON.stringify({
        status: 200,
        total_pages: 1,
        products: CANONICAL_PRODUCTS,
      });
      const compress = url.searchParams.get('compress');
      sendMaybeCompressed(res, 200, 'application/json; charset=utf-8', payload, compress);
      return;
    }

    // 3. Canonical Single-Product Detail JSON API
    if (pathname.startsWith('/api/products/') && req.method === 'GET') {
      apiHitCount++;
      const prodId = decodeURIComponent(pathname.slice('/api/products/'.length));
      const found = CANONICAL_PRODUCTS.find((p) => p.id === prodId);
      if (!found) {
        sendMaybeCompressed(
          res,
          404,
          'application/json; charset=utf-8',
          JSON.stringify({ status: 404, error: 'Product not found' }),
          null
        );
        return;
      }
      sendMaybeCompressed(res, 200, 'application/json; charset=utf-8', JSON.stringify(found), null);
      return;
    }

    // 4. Malformed JSON edge-case endpoint for regression testing
    if (pathname === '/api/broken-json' && req.method === 'GET') {
      const broken = '{"status":502,"detail":"upstream gateway truncated...';
      res.writeHead(502, {
        'content-type': 'application/json; charset=utf-8',
        'content-length': String(Buffer.byteLength(broken)),
      });
      res.end(broken);
      return;
    }

    // 5. Polymorphic Order Submission Endpoint (URL-encoded Form or JSON)
    if ((pathname === '/order' || pathname === '/api/order') && req.method === 'POST') {
      const raw = await collectBody(req);
      const ct = String(req.headers['content-type'] ?? '').toLowerCase();
      let fields: Record<string, unknown> = {};

      if (ct.includes('application/json')) {
        try {
          fields = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
        } catch {
          fields = {};
        }
      } else {
        const params = new URLSearchParams(raw.toString('utf8'));
        for (const [k, v] of params.entries()) {
          fields[k] = v;
        }
      }

      const customerName = String(fields.customerName ?? '');
      const productId = String(fields.productId ?? '');
      const quantity = Number(fields.quantity ?? 0);
      const notes = String(fields.notes ?? '');

      if (!customerName || !productId || !Number.isFinite(quantity) || quantity <= 0) {
        const errBody = JSON.stringify({
          accepted: false,
          error: 'Missing required canonical order fields',
          receivedKeys: Object.keys(fields),
        });
        res.writeHead(400, {
          'content-type': 'application/json; charset=utf-8',
          'content-length': String(Buffer.byteLength(errBody)),
        });
        res.end(errBody);
        return;
      }

      const record: RecordedOrder = {
        orderId: `ord_${1000 + orders.length + 1}`,
        customerName,
        productId,
        quantity,
        notes,
      };
      orders.push(record);

      const okBody = JSON.stringify({
        accepted: true,
        order: record,
      });
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'content-length': String(Buffer.byteLength(okBody)),
      });
      res.end(okBody);
      return;
    }

    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });

  return instance;
}

function renderCatalogHtml(): string {
  const cardsHtml = CANONICAL_PRODUCTS.map(
    (p, idx) =>
      `      <div class="product-card" data-product-id="${p.id}" data-testid="card-${p.id}">
        <h3>${p.name}</h3>
        <p class="sku">${p.sku}</p>
        <p class="price" data-raw-price="${p.price}">$${p.price.toFixed(2)}</p>
        <button type="button" data-action="buy" data-rank="${idx + 1}">Select ${p.id}</button>
      </div>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>PrismCloud Security Catalog</title>
  <style>
    body > main { max-width: 1080px; margin: 0 auto; font-family: system-ui, sans-serif; }
    .nav-bar { display: flex; gap: 16px; padding: 12px 0; }
    .catalog-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .catalog-grid > .product-card { border: 1px solid #2a3142; padding: 16px; border-radius: 8px; }
  </style>
</head>
<body>
  <main>
    <nav class="nav-bar" data-bf-group="flex">
      <a href="/catalog" data-nav="catalog">Catalog</a>
      <a href="/pricing" data-nav="pricing">Pricing</a>
      <a href="/docs" data-nav="docs">Documentation</a>
      <a href="/support" data-nav="support">Enterprise Support</a>
    </nav>

    <article class="editorial-block">
      <p data-para="1">First sequential block paragraph (must never reorder).</p>
      <p data-para="2">Second sequential block paragraph (must never reorder).</p>
      <p data-para="3">Third sequential block paragraph (must never reorder).</p>
    </article>

    <section class="catalog-grid" data-bf-group="grid">
${cardsHtml}
    </section>

    <form id="order-form" action="/order" method="POST" data-bf-seal="true" data-bf-seal-ids="true">
      <label for="customerName">Customer Name</label>
      <input id="customerName" type="text" name="customerName" required>
      <label for="productId">Product ID</label>
      <input id="productId" type="text" name="productId" value="prod_101" required>
      <label for="quantity">Quantity</label>
      <input id="quantity" type="number" name="quantity" value="2" required>
      <label for="notes">Deployment Notes</label>
      <textarea id="notes" name="notes">Standard tier</textarea>
      <button type="submit">Submit Order</button>
    </form>
  </main>
  <script>
    (function validateClientPricing() {
      const prices = [199.99, 449.50, 89.00, 799.95];
      let validCount = 0;
      for (let i = 0; i < prices.length && prices[i] > 10; i++) {
        if (prices[i] < 1000 && i >= 0) validCount++;
      }
      const badgeTpl = \`<div data-bf-group="flex"><span>Verified: \${validCount}</span></div>\`;
      window.__catalogReady = badgeTpl.length > 0;
    })();
  </script>
</body>
</html>`;
}

function sendMaybeCompressed(
  res: http.ServerResponse,
  status: number,
  contentType: string,
  body: string,
  compress: string | null
): void {
  const raw = Buffer.from(body, 'utf8');
  if (compress === 'gzip') {
    const gz = zlib.gzipSync(raw);
    res.writeHead(status, {
      'content-type': contentType,
      'content-encoding': 'gzip',
      'content-length': String(gz.byteLength),
    });
    res.end(gz);
    return;
  }
  if (compress === 'br') {
    const br = zlib.brotliCompressSync(raw);
    res.writeHead(status, {
      'content-type': contentType,
      'content-encoding': 'br',
      'content-length': String(br.byteLength),
    });
    res.end(br);
    return;
  }
  if (compress === 'deflate') {
    const df = zlib.deflateSync(raw);
    res.writeHead(status, {
      'content-type': contentType,
      'content-encoding': 'deflate',
      'content-length': String(df.byteLength),
    });
    res.end(df);
    return;
  }
  if (compress === 'chunked') {
    res.writeHead(status, {
      'content-type': contentType,
      'transfer-encoding': 'chunked',
    });
    const mid = Math.floor(raw.byteLength / 2);
    res.write(raw.subarray(0, mid));
    res.end(raw.subarray(mid));
    return;
  }

  res.writeHead(status, {
    'content-type': contentType,
    'content-length': String(raw.byteLength),
  });
  res.end(raw);
}

function collectBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer | string) =>
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c))
    );
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
