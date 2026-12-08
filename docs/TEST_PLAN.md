# Blindfold Comprehensive Verification & Test Plan

## 1. Verification Philosophy & Environment Constraints

1. **Zero Hardcoded Ports (`listen(0)`)**: Every integration test, proxy test, and benchmark run binds strictly to ephemeral OS-assigned ports (`server.listen(0)`) to guarantee zero port collisions under parallel execution.
2. **Zero External Mocks for HTTP Pipeline**: Integration and benchmark suites run over real Node.js `node:http` TCP sockets with full cookie jars, gzip/br compression streams, and real JSON/form payloads.
3. **Zero Runtime Dependencies**: All tests execute natively via Node 22's built-in `node:test` and `node:assert/strict` runners after TypeScript compilation (`strict: true`).

---

## 2. Test Suite Matrix

### Suite A: Unit — PRA Sequential Behavioral Detector (`tests/telemetry.test.ts`)
- **TP-TEL-01**: Prior initialization $L_0 = \ln(p_0 / (1 - p_0))$ and exact sigmoid mapping $p_t = \sigma(L_t)$.
- **TP-TEL-02**: Pointer kinematics discrimination — curved Fitts'-law human approach + `45–180ms` dwell decreases suspicion ($\Delta L < 0$), whereas zero-jitter teleportation + `<5ms` synthetic click dwell sharply increases suspicion ($\Delta L > +1.8$).
- **TP-TEL-03**: PRA cognitive cadence — periodic `2.0s–2.2s` low-CV LLM inference pauses + `>40 chars/s` zero-variance text fill raises log-odds above quarantine threshold.
- **TP-TEL-04**: Set-of-Marks (`z-index > 2000000`) overlay mutation & synchronous bulk `getBoundingClientRect()` sweeps trigger quarantine.
- **TP-TEL-05**: Honey-control & WebMCP (`navigator.modelContext`) canary trips inject decisive `+12.0` log-odds ($p_t > 0.9999$) and lock session quarantine.
- **TP-TEL-06**: Schmitt-trigger hysteresis ($\theta_{\text{high}} = 0.78$, $\theta_{\text{low}} = 0.35$) & `accessibilitySafeMode` keyboard-only assistive navigation safety ($0\%$ false positives).

### Suite B: Unit — Layout-Safe Visual-DOM Divergence Compiler (`tests/transform.test.ts`)
- **TP-DOM-01**: Verified flex/grid containers (`data-bf-group="flex"` / `"grid"`, inline `display: flex|grid`) permute child DOM indices while emitting bijective CSS `order` rules that reconstruct the exact visual sequence $[0, 1, \dots, m-1]$.
- **TP-DOM-02**: Non-flex block-level containers (`<div>`, `<article>`, `<section>`, `<ul>` without flex/grid) are **never** shuffled, preserving visual layout safety.
- **TP-DOM-03**: AES-256-GCM session-bound polymorphic form sealing rewrites `name`, `id`, and `label[for]`, and `unsealFormBody` / `unsealJsonBody` restores original keys while rejecting cross-session replay tokens.
- **TP-DOM-04**: Zero-footprint honey-controls include `tabindex="-1"`, `aria-hidden="true"`, subpixel clipping styles, and client-side WebMCP decoy registration script.

### Suite C: Unit — Referential Shadow-View Mutator & Forensic Watermarking (`tests/shadow.test.ts`)
- **TP-SHD-01**: Cross-endpoint referential consistency — mutating `GET /api/products` collection vs `GET /api/products/prod_101` single object under the same `sessionId` produces identical perturbed `price` and `stock` values (`±12%–35%`), while distinct sessions yield distinct shadow views.
- **TP-SHD-02**: Strict type and schema preservation — integer fields remain integers, floats keep exact decimal scale, booleans/`null`/IDs/ISO dates remain uncorrupted.
- **TP-SHD-03**: Cognitive budget-draining pagination (`next_cursor`) generates deterministic synthetic decoy pages carrying verifiable watermarks.
- **TP-SHD-04**: Forensic watermark extraction & verification (`verifyWatermark`, `extractWatermarks`) cryptographically validates authentic Blindfold watermarks and rejects tampered tags or wrong secrets.

### Suite D: End-to-End HTTP Proxy & Middleware Integration (`tests/proxy.integration.test.ts`)
- **TP-INT-01**: Organic human browser session fetches permuted HTML, posts curved pointer telemetry, submits polymorphic form, and queries `/api/products` — receives `200 OK` authentic prices and clean order confirmation.
- **TP-INT-02**: Autonomous SoM / PRA agent session triggers telemetry probe, requests `/api/products` and `/api/products/prod_101` — receives `200 OK` (zero `403` tip-offs!), referentially consistent shadow prices, and verifiable forensic watermarks.
- **TP-INT-03**: Honey-control link click (`/__blindfold/canary/...`), hidden honey form field submission, and WebMCP decoy tool call (`/__blindfold/webmcp/...`) immediately quarantine the session and return deceptive `200 OK` responses.
- **TP-INT-04**: Express/Connect-style `createBlindfoldMiddleware` in-process integration test.

### Suite E: Adversarial Self-Audit & Dedicated Regression Suite (`tests/regression.test.ts`)
- **TP-REG-01 (Inline `<script>` & `<style>` Integrity)**: HTML containing inline `<script>` with `<` / `>` operators (`for (let i = 0; i < items.length && price > 10; i++)`) and HTML-like JS template literals `` `<div data-bf-group="flex"><span>${x}</span></div>` `` plus `<style>` child combinators (`div > span`) must emerge **byte-for-byte intact**.
- **TP-REG-02 (Upstream Compression & Chunked Streaming)**: Upstream responses compressed with `gzip`, `deflate`, or Brotli (`br`) and chunked transfer encoding must be cleanly decoded, transformed, and served with exact byte `Content-Length` without browser stream truncation errors.
- **TP-REG-03 (Bounded LRU Session Store DoS Resilience)**: Flooding `15,000` unique cookieless requests against a `maxSessions: 500` store must strictly cap memory size at `<= 500` entries via O(1) LRU eviction while keeping active human sessions alive.
- **TP-REG-04 (Pathological & Non-JSON Shadow Payloads)**: Deeply nested JSON arrays/objects, `null` primitives, ISO dates, numeric string IDs, empty payloads, and malformed non-JSON upstream `502` bodies labeled `application/json` must be handled gracefully without throwing.
- **TP-REG-05 (Human Rapid Double-Click & Power-User Shortcut Burst)**: Rapid human double-clicks (`110ms` interval) and fast keyboard shortcut sequences (`Ctrl+K`, rapid typing with natural flight variance) must **never** cause false-positive quarantine.
- **TP-REG-06 (Multibyte UTF-8 Form & JSON Unsealing)**: URL-encoded and JSON POST payloads containing Chinese characters (`客户姓名=陈星辰&备注=零摩擦防御测试 🚀`), emojis, and URL-reserved symbols (`&`, `=`, `+`) under polymorphic sealed keys must unseal losslessly at exact UTF-8 byte lengths.
- **TP-REG-07 (Cross-Session Sealed Field Replay Rejection)**: Submitting session A's AES-256-GCM sealed form field tokens under session B's cookie must fail AAD authentication and never overwrite upstream parameters.

---

## 3. Red-vs-Blue Live Benchmark Acceptance Targets (`blindfold bench`)

| Metric | Target Acceptance Threshold |
| :--- | :--- |
| Organic Human UX & Data Accuracy | **100%** (0% False-Positive Quarantine) |
| Assistive / Keyboard-Only Human Accuracy | **100%** (0% False-Positive Quarantine) |
| Autonomous Agent Quarantine Detection Rate (Profiles 3, 4, 5) | **100%** |
| HTTP `403` / Block Oracle Tip-Off Rate (Default Shadow Mode) | **0%** |
| Data Extraction Integrity Disruption (Flagged Agent Sessions) | **100%** of business metrics perturbed consistently |
| Forensic Watermark Cryptographic Verification Rate | **100%** |
| Proxy Median Latency Overhead (`p50`) | **< 5.0 ms** |
