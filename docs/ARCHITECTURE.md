# Blindfold System Architecture Specification

> **Blindfold** — Zero-Friction Visual-DOM Structural Divergence & Session-Consistent Shadow-View Middleware for Defending Web Applications and JSON APIs Against Autonomous Browser AI Agents.

- **Repository**: `https://github.com/xingchenyd/blindfold`
- **Live Documentation & Simulator**: `https://xingchenyd.github.io/blindfold/`
- **Runtime Profile**: Pure Node.js 22+ Built-ins (`0` runtime npm dependencies, TypeScript `strict: true`)

---

## 1. Problem Statement & Threat Model (December 2026 Landscape)

Between 2024 and late 2026, web automation shifted from brittle headless scripts to **multimodal Perception–Reasoning–Action (PRA) browser agents**:

1. **DOM + Set-of-Marks (SoM) Hybrid Agents (`browser-use`, Skyvern, Stagehand, OpenOperator)**: Inject high-`z-index` bounding-box overlays onto interactive elements, enumerate coordinates via bulk `getBoundingClientRect()` sweeps, serialize pruned DOM / accessibility trees, and issue deterministic CDP / Playwright actions every `1.0s–5.0s` LLM inference step.
2. **Computer-Use Agents (CUA / Vision-Action Loops)**: Operate via synthetic pointer teleportation or zero-jitter linear cursor interpolation followed by `<5ms` synthetic `mousedown → mouseup` click bursts and high-velocity programmatic text entry (`>40 chars/s`).
3. **WebMCP & Structured Tool Harvesters (`navigator.modelContext` scrapers)**: Probe emerging browser-exposed model context tool registries and systematically crawl REST/GraphQL cursor-paginated JSON endpoints.

### Why Legacy Bot Defenses Fail Against Autonomous Agents

- **CAPTCHAs & Proof-of-Work Gates** degrade human conversion rates while multimodal VLMs solve visual puzzles at near-human accuracy.
- **Hard `403 Forbidden` / Rate-Limit Responses** act as an explicit **oracle tip-off**: autonomous agent frameworks detect `403`/`429` status codes and immediately rotate residential proxies, browser fingerprints, or stealth profiles.
- **Static Crawling Tar-Pits** trap dumb `href`-following spiders that ignore `robots.txt`, but fail to protect authenticated or interactive JSON APIs and transactional SaaS/e-commerce UIs.

### Competitive Landscape Comparison (Dec 2026)

| Defense System | Primary Mechanism | Human UX Friction | Oracle Tip-Off (`403`/Block) | Defends Interactive UI & Forms | Protects JSON APIs with Referential Consistency | Cryptographic Forensic Dataset Watermarking |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Cloudflare AI Labyrinth** | Hidden `nofollow` static HTML link maze for crawlers | Zero | Low (HTML maze only) | No (crawler trap only) | No | No |
| **Anubis** | Client-side SHA-256 Proof-of-Work interstitial gate | **High** (2–8s JS spin wait, breaks older devices) | **Yes** (blocks until PoW solved) | Gate only (zero post-gate defense) | No | No |
| **Nepenthes** | Infinite procedural Markov-chain link tarpit | Zero | Low | No (static link spider trap) | No | No |
| **DaxxSec / Labyrinth** | Static honeypot routes & IP blocklists | Zero | **Yes** (`403` / connection drop after trip) | Partial (route-level decoys) | No | No |
| **DataDome / Enterprise WAF** | TLS/JA4 fingerprinting + CAPTCHA challenge wall | **Medium–High** (false-positive CAPTCHAs on VPN/privacy browsers) | **Yes** (`403` / interstitial challenge) | Yes | Blocks only (no shadow poisoning) | No |
| **Blindfold (This Project)** | **Layout-Safe Visual-DOM Divergence + 5-Signal PRA Bayesian Detector + Session-Consistent Shadow-View Mutator** | **Zero** (`0` CAPTCHAs, pixel-identical CSS layout, WAI-ARIA safe) | **Zero** (`200 OK` deterministic shadow data + pagination budget drain) | **Yes** (flex/grid order permutation + AES-256-GCM polymorphic form sealing) | **Yes** (HMAC-seeded cross-endpoint referential shadow JSON) | **Yes** (128-bit HMAC-SHA256 verifiable decoy & cursor watermarks) |

---

## 2. High-Level System Architecture

Blindfold operates either as an **in-process Node.js / Express / Next.js middleware** (`createBlindfoldMiddleware`) or as a **standalone zero-dependency HTTP reverse proxy** (`createBlindfoldProxy` / `blindfold proxy`).

```mermaid
flowchart TD
    Client["Browser Human / Assistive User / Autonomous AI Agent"]
    Ingress["Blindfold Ingress Layer (Signed Cookie + Bounded LRU Session Store)"]
    Unsealer["Polymorphic Payload Unsealer (AES-256-GCM Form & JSON Key Reversal)"]
    ControlRoutes["Internal Telemetry & Canary Endpoints (/__blindfold/*)"]
    PraEngine["5-Signal PRA Sequential Bayesian Detector (Log-Odds L_t -> p_t)"]
    Upstream["Upstream Web Application & JSON REST API"]
    HtmlCompiler["Layout-Safe Visual-DOM Divergence Compiler (Flex/Grid Order + Honey-Controls)"]
    ShadowMutator["Session-Consistent Shadow-View Mutator & Forensic Watermarker"]

    Client -->|"HTTP Request + __bf_sid"| Ingress
    Ingress -->|"/__blindfold/telemetry or /canary or /webmcp"| ControlRoutes
    ControlRoutes -->|"Update Log-Odds L_t"| PraEngine
    Ingress -->|"POST/PUT Form or JSON"| Unsealer
    Unsealer -->|"Honey-Field Check"| PraEngine
    Unsealer -->|"Clean Unsealed Payload"| Upstream
    Ingress -->|"GET HTML / API"| Upstream
    Upstream -->|"text/html"| HtmlCompiler
    Upstream -->|"application/json"| ShadowMutator
    PraEngine -.->|"Session Quarantine State"| ShadowMutator
    HtmlCompiler -->|"Pixel-Identical Permuted HTML + Probe"| Client
    ShadowMutator -->|"Clean JSON (Human) or Referential Shadow JSON (Flagged Agent)"| Client
```

### Request & Defense Lifecycle

```mermaid
sequenceDiagram
    participant A as Autonomous PRA Agent
    participant B as Blindfold Proxy / Middleware
    participant U as Upstream App & API

    A->>B: 1. GET /catalog
    B->>U: Forward GET /catalog (Accept-Encoding normalized)
    U-->>B: 200 OK Canonical HTML
    B-->>A: 200 OK Divergent HTML (Flex/Grid Permuted + AES-GCM Sealed Forms + Honey-Controls + Probe)
    Note over A: Agent injects Set-of-Marks (z-index > 2e6), sweeps getBoundingClientRect(), or calls WebMCP decoy tool
    A->>B: 2. Beacon /__blindfold/telemetry (or Canary/WebMCP trip)
    Note over B: PRA Bayesian Engine updates L_t -> p_t >= 0.78 (Session silently quarantined!)
    A->>B: 3. GET /api/products
    B->>U: Forward GET /api/products
    U-->>B: 200 OK Real Catalog JSON (prod_101: price 199.99)
    B-->>A: 200 OK Shadow JSON (prod_101: price 247.99 + Watermarked Decoy + next_cursor)
    A->>B: 4. GET /api/products/prod_101
    B->>U: Forward GET /api/products/prod_101
    U-->>B: 200 OK Real Detail JSON (prod_101: price 199.99)
    B-->>A: 200 OK Referentially Consistent Shadow JSON (prod_101: price 247.99!)
    A->>B: 5. GET /api/products?cursor=bf_pg_...
    B-->>A: 200 OK Synthetic Budget-Draining Shadow Page (Upstream never hit!)
```

---

## 3. Deep Pillar 1: Multi-Signal PRA-Loop Behavioral Sequential Detector (`src/telemetry/`)

### 3.1 Sequential Bayesian Log-Odds Formulation

For each session $s$, Blindfold tracks the log-odds ratio $L_t$ of the binary hypothesis $H_1$ (*autonomous agent*) versus $H_0$ (*human / assistive user*) after $t$ telemetry observations:

$$L_0 = \ln\left(\frac{p_0}{1 - p_0}\right), \qquad L_t = \text{clip}\!\left(\lambda(\Delta \tau)\cdot L_{t-1} + \sum_{k=1}^{5} \ell_k(e_t),\; L_{\min},\; L_{\max}\right)$$

where:
- Prior suspicion $p_0 = 0.12 \implies L_0 \approx -1.9924$, clamped within $[L_{\min}, L_{\max}] = [-10.0, +20.0]$.
- Posterior suspicion probability is given by the logistic sigmoid:

$$p_t = \sigma(L_t) = \frac{1}{1 + e^{-L_t}} \in (0, 1)$$

- $\ell_k(e_t) = \ln\frac{P(e_t^{(k)} \mid H_1)}{P(e_t^{(k)} \mid H_0)}$ is the log-likelihood ratio increment across five orthogonal evidence channels.

### 3.2 Orthogonal Evidence Channels

1. **Pointer Kinematics ($\ell_{\text{kin}}$)**:
   - Measures trajectory path-efficiency curvature $\kappa = \frac{\sum_{i=1}^{n-1} \|\mathbf{x}_{i+1} - \mathbf{x}_i\|_2}{\|\mathbf{x}_n - \mathbf{x}_1\|_2} \ge 1$, angular micro-jitter standard deviation $\sigma_\theta$, velocity profile variance, and click dwell $\tau_{\text{dwell}} = t_{\text{up}} - t_{\text{down}}$.
   - **Agent signatures**: Zero-trajectory teleportation clicks (`moveCount === 0` or distance $>120\text{px}$ with $\kappa < 1.0005$ and $\sigma_\theta < 0.002\text{ rad}$) paired with synthetic `<5ms` dwell yield $\ell_{\text{kin}} \in [+1.8, +3.6]$.
   - **Human & Double-Click Safety**: Organic Fitts'-law curved approaches ($\kappa \in [1.015, 1.55]$, $\sigma_\theta \ge 0.025\text{ rad}$, $\tau_{\text{dwell}} \in [45\text{ms}, 180\text{ms}]$) yield $\ell_{\text{kin}} \in [-0.95, -0.35]$. Rapid human double-clicks ($\Delta t_{\text{click}} \in [70\text{ms}, 400\text{ms}]$ within $\|\Delta \mathbf{x}\|_2 \le 10\text{px}$ after an organic approach) are explicitly modeled as benign motor bursts ($\ell_{\text{kin}} = -0.40$).

2. **PRA Cognitive Cadence ($\ell_{\text{pra}}$)**:
   - Autonomous LLM loops exhibit low-entropy inference pauses $\Delta t_{\text{step}} \in [1000\text{ms}, 5000\text{ms}]$ with low coefficient of variation $\text{CV} = \sigma_{\Delta t}/\mu_{\Delta t} < 0.18$, followed by instantaneous programmatic value assignment ($v_{\text{chars}} > 40\text{ chars/s}$ or zero keystroke flight-time variance $\sigma_{\text{flight}} < 2\text{ms}$): yields $\ell_{\text{pra}} \in [+2.2, +4.4]$.
   - **Power-User Keyboard Safety**: Fast human typing or shortcut bursts (`Ctrl+K`, `Tab`, `Enter`) with realistic biomechanical flight-time variance ($\sigma_{\text{flight}} \ge 12\text{ms}$) yield $\ell_{\text{pra}} \in [-0.55, -0.20]$.

3. **DOM Geometry & Set-of-Marks (SoM) Introspection Traps ($\ell_{\text{dom}}$)**:
   - `MutationObserver` flags injected fixed/absolute viewport overlays carrying extreme `z-index > 2000000` or dense numbered bounding-box badges ($\ell_{\text{dom}} = +6.5$).
   - Instrumentation on `Element.prototype.getBoundingClientRect` counts synchronous single-tick interactive geometry sweeps ($>25$ distinct elements in $<25\text{ms}$, $\ell_{\text{dom}} = +3.2$).

4. **Honey-Control & WebMCP (`navigator.modelContext`) Canary Trips ($\ell_{\text{canary}}$)**:
   - Zero-footprint semantic honey-controls (`tabindex="-1"`, `aria-hidden="true"`, subpixel clipped) and decoy client-side WebMCP tools registered on `navigator.modelContext` carry $P(\text{trip} \mid H_0) < 10^{-5}$. Any invocation adds $\ell_{\text{canary}} = +12.0$ and sets `canaryTripped = true`.

5. **Schmitt-Trigger Hysteresis & Assistive Safety Decay ($\ell_{\text{decay}}$)**:
   - **Dual-threshold hysteresis**: Session enters quarantine when $p_t \ge \theta_{\text{high}} = 0.78$ and only exits when organic entropy drives $p_t \le \theta_{\text{low}} = 0.35$ (unless `canaryTripped === true`, which locks quarantine for the session).
   - **WAI-ARIA Assistive Mode (`accessibilitySafeMode`)**: Sequential keyboard `Tab` focus traversal with human reading dwell ($150\text{ms}–4000\text{ms}$) and zero SoM/geometry sweeps is classified as assistive/keyboard human navigation ($\ell \le -0.45$).

---

## 4. Deep Pillar 2: Layout-Safe Visual-DOM Divergence Compiler (`src/transform/`)

### 4.1 Context-Aware HTML Lexing Invariant

A naive regex HTML rewriter corrupts JavaScript comparison expressions (`if (idx < len && val > 0)`) or template strings inside `<script>` tags and CSS child combinators (`ul > li`) inside `<style>` tags. Blindfold implements a dedicated state-machine HTML tokenizer (`src/transform/html-tokenizer.ts`) that treats `<script>`, `<style>`, `<pre>`, `<textarea>`, `<code>`, and HTML comments `<!-- ... -->` as **atomic opaque raw-text tokens** that are emitted byte-for-byte untouched.

### 4.2 Proof of Visual Pixel-Layout Invariance Under Flex/Grid Permutation

> **Critical Invariant**: CSS `order` ONLY reorders flex items (direct children of `display: flex | inline-flex`) and grid items (direct children of `display: grid | inline-grid`). Applying sibling permutation to standard block flow (`display: block`) would visibly scramble the page for human users!

Blindfold therefore restricts sibling permutation **strictly** to verified flex/grid interactive containers:
- Elements carrying `data-bf-group` (`data-bf-group="flex"`, `data-bf-group="grid"`, or `data-bf-group`), OR
- Elements whose inline `style` declares `display: flex | inline-flex | grid | inline-grid`, OR
- Elements matching explicitly configured `flexGridClasses`.

Let a verified flex/grid container $G$ have $m \ge 2$ direct child elements $E = [e_0, e_1, \dots, e_{m-1}]$ (with no pre-existing conflicting inline `order`).
1. Blindfold derives a per-render deterministic seed from $\text{HMAC-SHA256}(K, \text{sessionId} \parallel \text{renderNonce} \parallel \text{groupId})$ and samples a non-identity permutation $\pi \in S_m$ via Fisher–Yates shuffle.
2. Blindfold emits the child nodes into the HTML DOM in permuted sequence:
   $$E_{\text{DOM}} = [e_{\pi(0)},\; e_{\pi(1)},\; \dots,\; e_{\pi(m-1)}]$$
3. To each child at DOM slot $k \in \{0, \dots, m-1\}$ (which is original item $e_{\pi(k)}$), Blindfold attaches an ephemeral class `bf-ord-<nonce>-<k>` and injects the stylesheet rule:
   ```css
   .bf-ord-<nonce>-<k> { order: \pi(k) !important; }
   ```
4. **Layout Proof**: Per W3C CSS Flexible Box Layout Module Level 1 (§5.4) and CSS Grid Layout Module Level 1 (§4), the browser layout engine sorts direct flex/grid items by ascending integer `order`, breaking ties by DOM order. Because $\pi: \{0, \dots, m-1\} \to \{0, \dots, m-1\}$ is a **bijection**, every integer $r \in \{0, \dots, m-1\}$ appears exactly once (no ties exist), and the unique item with `order: r` is $e_{\pi(\pi^{-1}(r))} = e_r$.
   - **Visual Rendering Order**: $[e_0, e_1, \dots, e_{m-1}]$ (**100% identical pixel geometry**).
   - **DOM Tree / XPath / `:nth-child()` / DOM-ordered Set-of-Marks Order**: $[e_{\pi(0)}, e_{\pi(1)}, \dots, e_{\pi(m-1)}]$ (**diverged per render**).

### 4.3 Stateless Session-Bound Polymorphic Field Sealing (AES-256-GCM)

To defeat hardcoded form bots and replay scripts without storing unbounded field maps in server RAM:
1. **Outbound Sealing**: For every protected `<form>`, each field attribute `name` (and paired `id` / `label[for]` / `data-testid`) is encrypted via **AES-256-GCM** using a key derived via HKDF/SHA-256 from `secret`, deterministic IV derived from `HMAC(key, sessionId || origName)[0..12]`, and **Associated Authenticated Data (AAD) = `sessionId`**:
   $$\text{sealedName} = \text{"bf\_s\_"} + \text{base64url}(\text{IV}_{12} \parallel \text{Ciphertext} \parallel \text{AuthTag}_{16})$$
2. **Ingress Reverse-Unsealing**: When `POST`/`PUT`/`PATCH` arrives with `application/x-www-form-urlencoded` or `application/json`:
   - Blindfold decrypts and authenticates every `bf_s_*` key against the caller's current `sessionId` AAD, restoring the original upstream field names (preserving full UTF-8 multibyte values such as Chinese characters) before passing the request to the upstream application.
   - Cross-session token replay fails GCM tag verification cleanly.
   - Submitting any injected honey-field (`bf_h_*`) triggers an immediate `+12.0` log-odds canary quarantine.

---

## 5. Deep Pillar 3: Session-Consistent Referential Shadow-View Mutator (`src/shadow/`)

When a session enters quarantine (`p_t >= 0.78` or canary tripped) and `mode === 'shadow'` (default):

### 5.1 Cross-Endpoint Referential Consistency

Let the session shadow seed be $S = \text{HMAC-SHA256}(K, \text{"shadow:"} \parallel \text{sessionId})$.
For any JSON object node representing an entity:
1. **Entity Anchor Extraction**: Blindfold inspects canonical identity keys (`id`, `sku`, `uuid`, `slug`, `code`, `productId`, `product_id`, `itemId`, `item_id`). If found (e.g., `"prod_101"`), `anchor = "entity:prod_101"`. Otherwise, `anchor` falls back to the normalized structural schema path (stripping array indices).
2. **Deterministic Perturbation**: For a mutable numeric metric key $f$ (excluding identity/control keys like `id`, `status`, `code`, `page`, `limit`, `total_pages`, timestamps):
   - Compute $h = \text{HMAC-SHA256}(S, \text{anchor} \parallel \text{":"} \parallel f)$.
   - Extract sign $s \in \{-1, +1\}$ from `h[0] & 1`, and magnitude $\delta \in [0.12, 0.35]$ linearly mapped from `h.readUInt32BE(1) / 0xFFFFFFFF`:
     $$\gamma(S, \text{anchor}, f) = 1 + s \cdot \delta$$
   - Because $\gamma$ depends **only** on $(S, \text{anchor}, f)$ and **not** on the URL or array offset, `GET /api/products` (`items[0].id = "prod_101"`) and `GET /api/products/prod_101` (`id = "prod_101"`) compute the **exact same perturbed value** within session $s$, while two different scraping sessions $s_1 \ne s_2$ receive completely inconsistent datasets!
3. **Strict Schema & Type Invariance**:
   - Integers map to integers (`Math.max(0, Math.round(v * gamma))` when $v \ge 0$, guaranteeing non-zero perturbation for $v \ge 3$).
   - Floats preserve exact fractional decimal precision of the source number (e.g., `199.99` $\to$ 2 decimals; bounded domains like `rating` $\in [0, 5]$ are clamped cleanly).
   - `null`, `boolean`, ISO-8601 timestamps, and string enumerations are preserved without schema breakage.

### 5.2 Forensic Cryptographic Watermarking & Pagination Budget Drain

1. **Verifiable Synthetic Decoy Records**: Into homogeneous entity arrays, Blindfold injects deterministic schema-clones carrying a watermarked identifier:
   $$\text{wmId} = \text{"}\langle\text{prefix}\rangle\text{\_bfwm\_"} + \text{hex}(\text{sidHash}_{4\text{B}} \parallel \text{epochMin}_{4\text{B}} \parallel \text{HMAC}_{8\text{B}})$$
2. **Signed Pagination Cursor Tarpit (`next_cursor`)**: Shadow collection responses include `"has_more": true` and `"next_cursor": "bf_pg_<payload>.<hmac>"`. When an autonomous agent requests `?cursor=bf_pg_...`, Blindfold intercepts the request at the edge (zero load on upstream!) and generates deterministic page-$d$ synthetic records carrying valid forensic watermarks—amplifying the agent's LLM token and step cost while poisoning its harvested dataset.
3. **Forensic Verification (`blindfold watermark-verify`)**: Extracts `bfwm` IDs and `bf_pg_` cursors from any leaked JSON/CSV/text dump, recomputes the 64/128-bit HMAC tag using `secret`, and outputs cryptographic proof of leak origin (`sessionFingerprint`, exact UTC minute timestamp, and pagination depth).

---

## 6. Memory, Compression & Resilience Guarantees

- **Bounded O(1) LRU Session Store (`src/session/lru-store.ts`)**: Caps active tracked sessions at `maxSessions` (default `10,000`) with configurable TTL expiration, preventing memory exhaustion under cookieless session-flood DoS attacks.
- **Upstream Compression Normalization (`src/middleware/proxy.ts`)**: Handles `gzip`, `deflate`, and Brotli (`br`) transparently via `node:zlib` (and normalizes `Accept-Encoding` on transformable routes), recalculating exact UTF-8 byte `Content-Length` and removing stale `Transfer-Encoding` / `ETag` headers so browsers never encounter truncated or corrupted streams.
