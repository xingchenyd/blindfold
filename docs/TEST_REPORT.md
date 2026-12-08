# Blindfold Verification, Adversarial Audit & Benchmark Report

- **Runtime**: Node.js `v22.17.0` (`0` runtime dependencies, TypeScript `strict: true`)
- **Port Isolation**: `100%` ephemeral OS port binding (`server.listen(0)`) across all HTTP integration tests and benchmarks.
- **Overall Test Status**: **`26 / 26` Passed (`0` Failed)** across **`5` Test Suites** (`345.55 ms` total execution time).

---

## 1. Test Suite Execution Summary

| Test Suite | File | Tests | Passed | Failed | Duration | Scope |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Pillar 1: PRA Behavioral Detector** | `tests/telemetry.test.ts` | 6 | **6** | 0 | `4.51 ms` | Log-odds prior, Fitts'-law kinematics, PRA inference cadence, SoM `z-index` traps, canary locks, Schmitt-trigger hysteresis, assistive safety |
| **Pillar 2: Visual-DOM Compiler** | `tests/transform.test.ts` | 5 | **5** | 0 | `10.58 ms` | Flex/grid permutation + CSS `order` bijection, non-flex block safety, raw block preservation, AES-256-GCM sealing, honey-controls & WebMCP shim |
| **Pillar 3: Shadow-View Mutator** | `tests/shadow.test.ts` | 3 | **3** | 0 | `11.65 ms` | Cross-endpoint referential consistency, inter-session divergence, type/schema invariance, cursor tarpit, HMAC forensic watermark verification |
| **Pillar 4: HTTP Proxy & Middleware** | `tests/proxy.integration.test.ts` | 4 | **4** | 0 | `80.73 ms` | Live upstream + proxy human order & catalog flow, SoM/PRA zero-403 shadow poisoning, honey-field bot spam interception, Connect/Express middleware |
| **Adversarial Regression Suite** | `tests/regression.test.ts` | 8 | **8** | 0 | `210.44 ms` | 8 concrete production edge cases hardened during adversarial self-audit |
| **Total** | **5 Suites** | **26** | **26** | **0** | **`345.55 ms`** | **100% Pass Rate** |

---

## 2. Adversarial Self-Audit & Hardened Edge Cases (`tests/regression.test.ts`)

1. **`REG-01` — Context-Aware Inline `<script>` & `<style>` Integrity**:
   - *Risk*: Regex or naive tag parsers corrupt JS expressions containing `<` / `>` (`for (let i = 0; i < n && x > 5; i++)`), `</scripted>` identifiers, HTML-like JS template literals `` `<div data-bf-group="flex">...</div>` ``, quoted `>` inside HTML attributes (`data-expr="a > b"`), or CSS child combinators (`main > section > div`).
   - *Fix & Verification*: State-machine tokenizer (`src/transform/html-tokenizer.ts`) treats raw-text blocks atomically, respects HTML5 `</script/>` termination rules and attribute quotes, and elevates void elements (`<input>`) into first-class AST nodes without breaking raw blocks.
2. **`REG-02` — Upstream Compression (`gzip`, `deflate`, `br`, Stacked RFC 9110 Encodings) & Chunked Streaming**:
   - *Risk*: Transforming compressed upstream responses or leaving stale `Content-Length` / `Transfer-Encoding: chunked` / `Content-Encoding` headers causes truncated browser responses (`ERR_CONTENT_LENGTH_MISMATCH`).
   - *Fix & Verification*: `decompressIfEncoded` decodes `gzip`, `deflate` (zlib & raw deflate), Brotli (`br`), and RFC 9110 reverse-ordered stacked layers (`deflate, gzip`) in both `createBlindfoldProxy` and `createBlindfoldMiddleware`, recomputing exact UTF-8 byte `Content-Length`. Also restores native `ServerResponse` methods prior to final flush so Node's `_implicitHeader()` emits valid HTTP framing.
3. **`REG-03` — Bounded O(1) LRU Session Store & RFC 6265 Cookie-Tossing Resilience**:
   - *Risk*: Unbounded `Map` storage suffers OOM crashes under cookieless bot session floods; subdomain attackers can prepend forged `__bf_sid` cookies to shadow authentic session cookies.
   - *Fix & Verification*: `SessionStore` enforces O(1) LRU eviction (`15,000` session flood against `maxSessions: 500` caps store strictly at `500` while retaining MRU human sessions) and scans past invalid shadowed cookies until a valid HMAC-verified `__bf_sid` is found.
4. **`REG-04` — Pathological, Circular & Malformed Non-JSON Payloads in Shadow Mutator**:
   - *Risk*: Deeply nested arrays, circular JS references, `Date` objects, Unix epoch integers, HTTP error envelopes (`{ code: 502 }`), `null`, or truncated upstream gateway JSON crash response serialization.
   - *Fix & Verification*: `ShadowViewMutator` uses `WeakSet` cycle guards, excludes status codes and Unix epochs from perturbation, normalizes `Date` instances, and wraps string parsing in `mutateJsonStringSafe` so malformed `502` payloads pass through intact.
5. **`REG-05` — Rapid Legitimate Human Double-Clicks & Power-User Keyboard Shortcut Bursts**:
   - *Risk*: Double-clicks (`moveCount = 0` on second click, `~115ms` interval) or fast `Ctrl+K` / `Tab` power-user chord bursts trigger false-positive teleportation or velocity flags.
   - *Fix & Verification*: `PraBehavioralEngine` explicitly models inter-click spatial/temporal proximity (`70–420ms`, `<= 12px`) and modifier/flight-variance keyboard bursts as negative (human) log-odds evidence (`0%` false-positive quarantine).
6. **`REG-06` — Lossless Multibyte UTF-8 Unsealing & Deterministic Radio/Checkbox Group Sealing**:
   - *Risk*: Polymorphic form/JSON unsealing mangles Chinese characters, emojis, or URL-reserved characters (`&`, `=`, `+`), or breaks HTML radio groups by generating distinct random names per `<input type="radio">`.
   - *Fix & Verification*: Deterministic HMAC-SIV-style IV derivation ensures identical field names within a session share identical sealed tokens, while `URLSearchParams` + UTF-8 buffer recalculation preserves Chinese (`陈星辰 · 反重力安全架构师 🛡️`), Japanese, and emojis losslessly.
7. **`REG-07` — Cross-Session AES-256-GCM Token Replay Prevention**:
   - *Risk*: Scrapers harvest sealed field tokens from one session and replay them across headless worker sessions.
   - *Fix & Verification*: `sessionId` is bound as AES-256-GCM Associated Authenticated Data (AAD); cross-session tokens fail GCM authentication tag verification at ingress.
8. **`REG-08` — Configurable Defense Action Modes (`shadow` | `tarpit` | `block`)**:
   - *Verification*: Verified default zero-tip-off `'shadow'` mode (`200 OK`), progressive latency `'tarpit'` mode, and legacy `'block'` mode (`403 Forbidden`).

---

## 3. Red-vs-Blue Live HTTP Benchmark Results (`node dist/cli.js bench`)

Executed over live TCP HTTP sockets (`272` requests across `5` profiles $\times$ `8` sessions = `40` full sessions):

| Headline Metric | Measured Value |
| :--- | :---: |
| **Human Visual-DOM Pixel Layout Accuracy** | **`100.0%`** |
| **Human & Assistive False-Positive Quarantine Rate** | **`0.0%`** |
| **Autonomous AI Agent Detection Rate** | **`100.0%`** |
| **HTTP `403` / Block Oracle Tip-Off Rate** | **`0.0%`** |
| **Flagged Agent Harvested Data Integrity Disruption** | **`100.0%`** |
| **Forensic Cryptographic Watermark Verification Rate** | **`100.0%`** |
| **Mean Agent Step / Token Cost Amplification** | **`4.00x`** (`5.00x` on SoM & WebMCP agents) |
| **Proxy Latency Overhead (`p50` / `p99`)** | **`0.74 ms` / `4.58 ms`** |

### Per-Profile Breakdown

| Traffic Profile | Quarantined | UX Accuracy / Data Poisoning | Cross-Endpoint Referential Consistency | Forensic Watermark Verified | Step / Token Amplification |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Organic Human Browser** | `0.0%` | `100.0%` UX & Form OK | `100.0%` | N/A (Clean View) | `1.00x` |
| **2. Assistive / Keyboard Human** | `0.0%` | `100.0%` UX & ARIA OK | `100.0%` | N/A (Clean View) | `1.00x` |
| **3. Playwright / DOM-Index Scraper** | `100.0%` | `100.0%` Metrics Disrupted | `100.0%` | `100.0%` | `2.00x` |
| **4. `browser-use` / SoM PRA Agent** | `100.0%` | `100.0%` Metrics Disrupted | `100.0%` | `100.0%` | `5.00x` |
| **5. WebMCP Tool Discovery Agent** | `100.0%` | `100.0%` Metrics Disrupted | `100.0%` | `100.0%` | `5.00x` |
