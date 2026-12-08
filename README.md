<div align="center">

# 🛡️ Blindfold

**Zero-Friction Visual-DOM Structural Divergence & Session-Consistent Shadow-View Middleware Defending Web Apps and JSON APIs Against Autonomous Browser AI Agents**

<h3>🌐 Official Interactive Website & Live Attack Simulator: <a href="https://xingchenyd.github.io/blindfold/">https://xingchenyd.github.io/blindfold/</a></h3>

[![CI](https://github.com/xingchenyd/blindfold/actions/workflows/ci.yml/badge.svg)](https://github.com/xingchenyd/blindfold/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/xingchenyd/blindfold/actions/workflows/pages.yml/badge.svg)](https://xingchenyd.github.io/blindfold/)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22.0.0-10b981?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-00f0ff)](./package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-8b5cf6.svg)](./LICENSE)

**English** | **[简体中文 (README.zh-CN.md)](./README.zh-CN.md)** · **[Architecture Spec](./docs/ARCHITECTURE.md)** · **[Test & Audit Report](./docs/TEST_REPORT.md)**

</div>

---

## 1. What is Blindfold & Why Does It Exist?

Modern web scraping and unauthorized automation are no longer driven by simple regex scripts. Autonomous AI browser agents—such as **`browser-use`**, **Computer-Use Agents (CUA)**, **Set-of-Marks (SoM) Playwright/CDP hybrids**, and **WebMCP (`navigator.modelContext`) harvesters**—see pages visually, enumerate DOM bounding boxes, and interact with live UIs and JSON APIs.

Traditional bot defenses break down against these agents for three reasons:
1. **CAPTCHAs & Proof-of-Work Walls Punish Real Humans**: Interstitial puzzles and 5-second SHA-256 spin-waits crush conversion rates and block screen-reader users, while multimodal VLMs solve visual CAPTCHAs effortlessly.
2. **`403 Forbidden` is an Oracle Tip-Off**: Returning `403` or `429` immediately tells an autonomous agent framework *"you were detected"*, prompting automatic residential proxy rotation and stealth fingerprint retries.
3. **Static Crawler Mazes Don't Protect Live Apps or JSON APIs**: Hidden HTML link tarpits trap dumb `href` spiders, but do nothing when an agent interacts with a SaaS dashboard, submits checkout forms, or harvests `/api/products`.

**Blindfold takes a fundamentally different approach — Zero Friction for Humans, Silent Deception for AI Agents:**
- **For Sighted & Assistive Humans (`0` CAPTCHAs, `0` Latency Wall)**: Pages render **100% pixel-identical**, WAI-ARIA assistive keyboard/screen-reader semantics remain untouched, and legitimate form submissions pass straight through.
- **For Autonomous AI Agents (`0` `403` Tip-Offs)**:
  1. **Visual-DOM Divergence**: Verified CSS Flex/Grid interactive groups are permuted in the DOM on every render while bijective CSS `order` rules restore exact visual pixel order—breaking `:nth-child()`, XPath, and DOM-indexed Set-of-Marks numbering. Form inputs and `data-testid` hooks are polymorphically sealed per session via **AES-256-GCM**.
  2. **5-Signal PRA Sequential Bayesian Detector**: Tracks the Perception–Reasoning–Action (PRA) loop across pointer kinematics, `1.0s–5.0s` LLM inference plateaus, `MutationObserver` Set-of-Marks (`z-index > 2,000,000`) traps, and zero-footprint honey-controls / WebMCP decoy tools.
  3. **Session-Consistent Shadow-View JSON & Forensic Watermarking**: Flagged sessions keep receiving `200 OK`, but business metrics (`price`, `stock`, `revenue`, `rating`) are deterministically perturbed (`±12%–35%`) using an HMAC session seed so `/api/products` and `/api/products/prod_101` remain **100% referentially consistent**, while injecting **budget-draining pagination cursors (`next_cursor`)** and **128-bit HMAC-SHA256 forensic watermarks** that prove if a leaked dataset came from your server.

### Competitive Comparison

| Defense System | Primary Mechanism | Human UX Friction | `403` / Block Tip-Off | Protects Interactive UI & Forms | Referentially Consistent Shadow JSON APIs | Cryptographic Forensic Dataset Watermark |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Cloudflare AI Labyrinth** | Hidden static `nofollow` link maze | Zero | Low | No (crawler links only) | No | No |
| **Anubis** | Client SHA-256 Proof-of-Work gate | **High** (2–8s JS wait) | **Yes** (blocks until PoW) | None after gate solved | No | No |
| **Nepenthes** | Infinite Markov-chain HTTP link tarpit | Zero | Low | No (static spider trap) | No | No |
| **DaxxSec / Labyrinth** | Static honeypot routes & IP bans | Zero | **Yes** (`403`/drop on trip) | Partial (route-level only) | No | No |
| **DataDome / Enterprise WAF** | TLS/JA4 fingerprint + CAPTCHA wall | **Medium–High** | **Yes** (`403`/challenge) | Yes | No (blocks only) | No |
| **Blindfold** | **Layout-Safe Visual-DOM Divergence + PRA Bayesian Detector + Shadow-View Mutator** | **Zero** (`0` CAPTCHAs, WAI-ARIA safe) | **Zero** (`200 OK` shadow view) | **Yes** (Flex/Grid permutation + AES-256-GCM form sealing) | **Yes** (HMAC session-seeded cross-route consistency) | **Yes** (HMAC-SHA256 verifiable entity & cursor tags) |

---

## 2. How It Works (Core Architecture)

```mermaid
flowchart TD
    Client["Human Browser / Assistive User / Autonomous PRA Agent"]
    Session["Ingress Signed Cookie (__bf_sid) + O(1) Bounded LRU Store"]
    Unseal["AES-256-GCM Polymorphic Form & JSON Ingress Unsealer"]
    Probe["Telemetry & Canary Endpoints (/__blindfold/*)"]
    PRA["5-Signal PRA Sequential Bayesian Engine (Log-Odds L_t -> p_t)"]
    App["Upstream Web Application & JSON API"]
    DOM["Layout-Safe Visual-DOM Compiler (Flex/Grid Order + Honey-Controls)"]
    Shadow["Referential Shadow-View Mutator + Forensic Watermarker"]

    Client -->|"HTTP Request"| Session
    Session -->|"/__blindfold/telemetry, /canary, /webmcp"| Probe
    Probe -->|"Evidence Delta"| PRA
    Session -->|"POST/PUT Form or JSON"| Unseal
    Unseal -->|"Honey-Field Check"| PRA
    Unseal -->|"Restored Canonical Fields"| App
    Session -->|"GET HTML / JSON"| App
    App -->|"text/html"| DOM
    App -->|"application/json"| Shadow
    PRA -.->|"Quarantine State (p_t >= 0.78)"| Shadow
    DOM -->|"Pixel-Identical Permuted HTML"| Client
    Shadow -->|"Authentic JSON (Human) or Shadow JSON (Flagged Agent)"| Client
```

### Four Deep Architectural Pillars

1. **Multi-Signal PRA-Loop Behavioral Sequential Detector ([`src/telemetry/`](./src/telemetry/pra-detector.ts))**:
   - Updates session log-odds $L_t \in [-10, +20]$ mapped via logistic sigmoid $p_t = (1 + e^{-L_t})^{-1}$ across 5 orthogonal channels:
     - *Pointer Kinematics*: Fitts'-law human curvature & micro-jitter (`45–180ms` click dwell) vs zero-trajectory teleportation clicks and `<5ms` synthetic clicks (explicitly allowing rapid human double-clicks!).
     - *PRA Cognitive Cadence*: Periodic `1.0s–5.0s` low-variance ($\text{CV} < 0.18$) LLM inference pauses paired with programmatic value injection (`>40 chars/s` or zero keystroke flight variance), while safely allowing power-user keyboard shortcut bursts.
     - *DOM & Set-of-Marks (SoM) Traps*: `MutationObserver` catches `z-index > 2,000,000` bounding-box overlays and synchronous `getBoundingClientRect()` bulk sweeps (`>25` elements/tick).
     - *Honey-Control & WebMCP Canaries*: Zero-footprint semantic decoys (`tabindex="-1"`, `aria-hidden="true"`) and decoy `navigator.modelContext.registerTool(...)` endpoints add decisive `+12.0` log-odds.
     - *Schmitt-Trigger Hysteresis & Assistive Safety*: Dual thresholds (`0.78` enter / `0.35` release) prevent oscillation, while `accessibilitySafeMode` guarantees `0%` false positives for keyboard-only and screen-reader users.
2. **Layout-Safe Visual-DOM Divergence Compiler ([`src/transform/`](./src/transform/visual-dom-compiler.ts))**:
   - **Layout-Safety Invariant**: Never shuffles generic block-level elements (`<article>`, `<p>`, `<div>`) where CSS `order` has no visual effect. Only permutes verified Flex/Grid containers (`data-bf-group="flex|grid"`, inline `display: flex|grid`, or configured `flexGridClasses`) and injects bijective `.bf-o-<nonce>{order: k !important}` rules.
   - **Context-Aware HTML Tokenizer**: Treats `<script>`, `<style>`, `<pre>`, `<textarea>`, `<code>`, and comments as atomic raw blocks—never corrupting JS `<` / `>` operators or template literals.
   - **Stateless AES-256-GCM Polymorphic Sealing**: Encrypts form `name`s and `data-testid` attributes with `sessionId` bound as GCM Associated Authenticated Data (AAD), reversing them transparently at ingress with full multibyte UTF-8 fidelity.
3. **Session-Consistent Referential Shadow-View Mutator ([`src/shadow/`](./src/shadow/shadow-mutator.ts))**:
   - Derives $S = \text{HMAC-SHA256}(\text{secret}, \text{sessionId})$ and anchors perturbations to entity IDs (`id`, `sku`, `uuid`, `productId`) so `GET /api/products` and `GET /api/products/prod_101` return **identical perturbed numbers** within the same quarantined session while preserving integer/float scale, booleans, `null`, status codes, and timestamps.
   - Injects synthetic decoy entities (`prod_bfwm_<32-hex>`) and budget-draining pagination cursors (`bf_pg_<base64url>`) intercepted directly at the edge (`0` upstream DB hits!).
4. **Zero-Dependency Reverse Proxy, SDK & Benchmark Engine ([`src/middleware/`](./src/middleware/proxy.ts), [`src/bench/`](./src/bench/benchmark.ts))**:
   - Pure Node.js 22 built-ins (`node:http`, `node:crypto`, `node:zlib`), supporting `gzip`, `deflate`, Brotli (`br`), stacked RFC 9110 encodings, chunked streaming, and an O(1) bounded LRU session store.

---

## 3. How to Use (Complete Guide)

### 3.1 Installation

```bash
# Clone & build locally (Node.js >= 22.0.0, 0 runtime dependencies)
git clone https://github.com/xingchenyd/blindfold.git
cd blindfold
npm install
npm run build
```

Or install directly into an existing Node.js / TypeScript project:

```bash
npm install github:xingchenyd/blindfold
```

### 3.2 Standalone CLI Reverse Proxy (`blindfold proxy`)

Put Blindfold in front of **any** existing web application (Python/FastAPI, Go, Rails, Next.js, PHP, Java) with zero application code changes:

```bash
# Protect an upstream app running on port 3000 and expose Blindfold on port 8080
npx blindfold proxy \
  --target http://127.0.0.1:3000 \
  --port 8080 \
  --mode shadow \
  --secret "your-32-char-production-master-secret"
```

> **Tip**: Add `data-bf-group="flex"` or `data-bf-group="grid"` to any CSS Flexbox or Grid interactive list/toolbar in your HTML templates to activate per-render Visual-DOM sibling permutation on those groups!

### 3.3 Express / Connect Middleware Integration

```typescript
import express from 'express';
import { createBlindfoldMiddleware } from 'blindfold';

const app = express();

// Mount Blindfold before routes (automatically unseals polymorphic form & JSON bodies!)
app.use(
  createBlindfoldMiddleware({
    secret: process.env.BLINDFOLD_SECRET ?? 'replace-with-strong-production-secret',
    mode: 'shadow',              // 'shadow' (default) | 'tarpit' | 'block'
    quarantineThreshold: 0.78,
    releaseThreshold: 0.35,
    accessibilitySafeMode: true,
    flexGridClasses: ['product-grid', 'nav-toolbar'],
  })
);

app.get('/api/products', (_req, res) => {
  // Humans receive exact prices; flagged AI agents silently receive consistent shadow prices!
  res.json({
    products: [
      { id: 'prod_101', name: 'PrismEdge HSM', price: 199.99, stock: 48 },
    ],
  });
});

app.post('/order', (req, res) => {
  // `req.body` already contains unsealed original field names (full UTF-8 preserved)
  res.json({ accepted: true, order: req.body });
});

app.listen(3000);
```

### 3.4 Next.js / Pure Node.js `http.Server` Integration

```typescript
import http from 'node:http';
import next from 'next';
import { createBlindfoldMiddleware } from 'blindfold';

const dev = process.env.NODE_ENV !== 'production';
const nextApp = next({ dev });
const handle = nextApp.getRequestHandler();

const blindfold = createBlindfoldMiddleware({
  secret: process.env.BLINDFOLD_SECRET!,
  mode: 'shadow',
});

await nextApp.prepare();

http.createServer((req, res) => {
  blindfold(req, res, () => {
    void handle(req, res);
  });
}).listen(3000);
```

### 3.5 Forensic Watermark Verification (CLI & SDK)

When scraped catalog or pricing data appears in a third-party dataset or competitor feed, verify cryptographically whether it originated from a Blindfold shadow view and pinpoint the exact scraping session and UTC minute:

```bash
# Verify a leaked JSON, CSV, or raw log file via CLI
node dist/cli.js watermark-verify \
  --input ./suspected-leak.json \
  --secret "your-32-char-production-master-secret"
```

Or programmatically in TypeScript / Node.js:

```typescript
import { extractWatermarks, verifyWatermark } from 'blindfold';

const proofs = extractWatermarks(leakedFileText, process.env.BLINDFOLD_SECRET!);
for (const proof of proofs) {
  console.log({
    authentic: proof.valid,                 // true (64/80-bit HMAC-SHA256 verified)
    type: proof.type,                       // 'entity-id' | 'pagination-cursor'
    sessionFingerprint: proof.sessionFingerprint,
    harvestedAtUtc: proof.issuedAtMinuteUtc,
    paginationDepth: proof.pageDepth,
  });
}
```

### 3.6 Full Configuration Options (`BlindfoldOptions`)

| Option | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `secret` | `string` | *(required)* | Master secret ($\ge 8$ chars) for HMAC cookies, AES-256-GCM field sealing, shadow seeds, and forensic watermarks. |
| `mode` | `'shadow' \| 'tarpit' \| 'block'` | `'shadow'` | Quarantine response strategy (`'shadow'`: zero-403 poisoned JSON; `'tarpit'`: progressive delay + shadow; `'block'`: HTTP `403`). |
| `targetUrl` | `string` | — | Upstream origin URL when using `createBlindfoldProxy`. |
| `cookieName` | `string` | `'__bf_sid'` | Name of the HMAC-SHA256 signed session tracking cookie. |
| `maxSessions` | `number` | `10000` | Hard session capacity of the O(1) bounded LRU store (prevents memory DoS). |
| `sessionTtlMs` | `number` | `1800000` | Session idle expiration TTL in milliseconds (30 minutes). |
| `priorProbability` | `number` | `0.12` | Initial Bayesian prior suspicion probability $p_0 \in (0, 1)$. |
| `quarantineThreshold` | `number` | `0.78` | Upper Schmitt-trigger probability threshold $\theta_{\text{high}}$ to enter shadow quarantine. |
| `releaseThreshold` | `number` | `0.35` | Lower Schmitt-trigger probability threshold $\theta_{\text{low}}$ to exit quarantine. |
| `accessibilitySafeMode` | `boolean` | `true` | Preserves WAI-ARIA assistive semantics and prevents false positives on keyboard-only navigation. |
| `flexGridClasses` | `string[]` | `[]` | Additional CSS class names verified as Flex/Grid containers eligible for sibling permutation. |
| `sealForms` | `boolean` | `true` | Enable session-bound AES-256-GCM form `name` & `data-testid` sealing + ingress unsealing. |
| `injectCanaries` | `boolean` | `true` | Inject zero-footprint semantic honey-controls and `navigator.modelContext` WebMCP decoy tools. |
| `enablePaginationTarpit` | `boolean` | `true` | Inject watermarked decoy entities and cognitive budget-draining `next_cursor` loops in shadow JSON. |
| `tarpitDelayMs` | `number` | `450` | Base per-request progressive artificial delay in milliseconds when `mode === 'tarpit'`. |
| `controlPrefix` | `string` | `'/__blindfold'` | URL path prefix for internal telemetry and canary endpoints. |

---

## 4. Real Benchmark & Regression Test Results

Reproduce all 26 unit/integration/regression tests and the 272-request live HTTP Red-vs-Blue benchmark locally in under 5 seconds (uses ephemeral OS ports `listen(0)`):

```bash
npm test                 # Runs all 5 suites (26 tests: unit + live HTTP integration + regression)
npm run test:regression  # Runs dedicated 8-scenario adversarial edge-case regression suite
npm run bench            # Spins up ephemeral upstream + Blindfold proxy and runs 5 traffic profiles
```

### Live Benchmark Summary (`node dist/cli.js bench`)

| Benchmark Metric (`272` Live HTTP Requests, `40` Sessions) | Measured Result |
| :--- | :---: |
| **Human Visual-DOM Pixel Layout Accuracy** | **`100.0%`** |
| **Human & Assistive False-Positive Quarantine Rate** | **`0.0%`** |
| **Autonomous AI Agent Detection Rate** | **`100.0%`** |
| **HTTP `403` / Block Oracle Tip-Off Rate** | **`0.0%`** |
| **Flagged Agent Harvested Data Integrity Disruption** | **`100.0%`** |
| **Forensic Cryptographic Watermark Verification Rate** | **`100.0%`** |
| **Mean Agent Step / Token Cost Amplification** | **`4.00x`** (`5.00x` on `browser-use`/SoM & WebMCP) |
| **Proxy Latency Overhead (`p50` / `p99`)** | **`0.74 ms` / `4.58 ms`** |

| Traffic Profile | Quarantined | Human UX / Agent Data Poisoning | Cross-Endpoint Referential Match | Forensic Watermark Verified | Step / Token Amplification |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Organic Human Browser** | `0.0%` | `100.0%` UX & UTF-8 Form OK | `100.0%` | N/A (Clean View) | `1.00x` |
| **2. Assistive / Keyboard Human** | `0.0%` | `100.0%` UX & WAI-ARIA OK | `100.0%` | N/A (Clean View) | `1.00x` |
| **3. Playwright / DOM-Index Scraper** | `100.0%` | `100.0%` Metrics Disrupted | `100.0%` | `100.0%` | `2.00x` |
| **4. `browser-use` / SoM PRA Agent** | `100.0%` | `100.0%` Metrics Disrupted | `100.0%` | `100.0%` | `5.00x` |
| **5. WebMCP Tool Discovery Agent** | `100.0%` | `100.0%` Metrics Disrupted | `100.0%` | `100.0%` | `5.00x` |

---

## 5. License

Released under the [MIT License](./LICENSE).
