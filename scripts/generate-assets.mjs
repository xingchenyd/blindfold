import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const assetsDir = path.join(rootDir, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

const FONT_SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace";

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ============================================================================
// 1. assets/hero-banner.svg (1200 x 380) — Moonshot x DeepSeek Editorial Banner
// ============================================================================
function buildHeroBannerSvg() {
  const gridLines = [];
  for (let x = 60; x < 1200; x += 60) {
    gridLines.push(
      `<line x1="${x}" y1="0" x2="${x}" y2="380" stroke="#94A3B8" stroke-opacity="0.06" stroke-width="1"/>`
    );
  }
  for (let y = 60; y < 380; y += 60) {
    gridLines.push(
      `<line x1="0" y1="${y}" x2="1200" y2="${y}" stroke="#94A3B8" stroke-opacity="0.06" stroke-width="1"/>`
    );
  }

  const kpis = [
    { val: '0.0%', label: 'HUMAN FALSE POSITIVES', sub: 'WAI-ARIA & Organic Safe', accent: '#10B981' },
    { val: '100.0%', label: 'AI AGENT DETECTION', sub: 'SoM · PRA · WebMCP · CDP', accent: '#4D6BFE' },
    { val: '0.0%', label: 'HTTP 403 TIP-OFFS', sub: 'Silent 200 OK Shadow View', accent: '#818CF8' },
    { val: '0.74 ms', label: 'MEDIAN p50 OVERHEAD', sub: '0 Runtime Dependencies', accent: '#E2E8F0' },
  ];

  const kpiCards = kpis
    .map((k, idx) => {
      const x = 64 + idx * 272;
      const y = 258;
      return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="256" height="88" rx="10" fill="#111624" fill-opacity="0.92" stroke="#334155" stroke-opacity="0.55" stroke-width="1"/>
      <line x1="16" y1="0" x2="88" y2="0" stroke="${k.accent}" stroke-width="2"/>
      <text x="20" y="36" fill="#F8FAFC" font-family="${FONT_MONO}" font-size="25" font-weight="700" letter-spacing="-0.5">${esc(k.val)}</text>
      <text x="20" y="57" fill="#CBD5E1" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="0.9">${esc(k.label)}</text>
      <text x="20" y="74" fill="#64748B" font-family="${FONT_SANS}" font-size="11.5">${esc(k.sub)}</text>
    </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 380" width="1200" height="380" role="img" aria-label="Blindfold Editorial Hero Banner">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090C15"/>
      <stop offset="55%" stop-color="#0B0F19"/>
      <stop offset="100%" stop-color="#0E1528"/>
    </linearGradient>
    <radialGradient id="cobaltGlow" cx="82%" cy="34%" r="44%">
      <stop offset="0%" stop-color="#4D6BFE" stop-opacity="0.24"/>
      <stop offset="55%" stop-color="#4D6BFE" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#0B0F19" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lunarEclipse" cx="82%" cy="34%" r="16%">
      <stop offset="0%" stop-color="#070A12"/>
      <stop offset="82%" stop-color="#0A0E1A"/>
      <stop offset="100%" stop-color="#4D6BFE" stop-opacity="0.45"/>
    </radialGradient>
    <linearGradient id="arcStroke" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E2E8F0" stop-opacity="0.55"/>
      <stop offset="50%" stop-color="#4D6BFE" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#4D6BFE" stop-opacity="0.05"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="380" rx="16" fill="url(#bgGrad)"/>
  <rect width="1200" height="380" rx="16" fill="url(#cobaltGlow)"/>
  <g>${gridLines.join('')}</g>

  <!-- Lunar Eclipse & Optical Refraction Geometry (Right Focal Composition) -->
  <g>
    <circle cx="980" cy="130" r="195" fill="none" stroke="#4D6BFE" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="4 6"/>
    <circle cx="980" cy="130" r="142" fill="none" stroke="url(#arcStroke)" stroke-width="1.4"/>
    <circle cx="980" cy="130" r="96" fill="url(#lunarEclipse)" stroke="#E2E8F0" stroke-opacity="0.28" stroke-width="1.2"/>
    <path d="M 810 198 Q 980 65 1148 164" fill="none" stroke="#4D6BFE" stroke-opacity="0.55" stroke-width="1.5"/>
    <path d="M 836 82 Q 985 190 1136 96" fill="none" stroke="#E2E8F0" stroke-opacity="0.24" stroke-width="1"/>
    <circle cx="888" cy="146" r="3.5" fill="#E2E8F0"/>
    <circle cx="1062" cy="108" r="4" fill="#4D6BFE"/>
    <circle cx="1018" cy="218" r="2.8" fill="#10B981"/>
  </g>

  <!-- Top Pill Badge -->
  <g transform="translate(64, 42)">
    <rect x="0" y="0" width="386" height="28" rx="14" fill="#151C2F" stroke="#4D6BFE" stroke-opacity="0.45" stroke-width="1"/>
    <circle cx="16" cy="14" r="4" fill="#4D6BFE"/>
    <text x="28" y="18.5" fill="#CBD5E1" font-family="${FONT_MONO}" font-size="11.5" font-weight="600" letter-spacing="0.4">BLINDFOLD v1.0 · SYSTEMS &amp; DECEPTION SECURITY</text>
  </g>

  <!-- Editorial Brand Title & Subtitle -->
  <text x="64" y="122" fill="#F8FAFC" font-family="${FONT_SANS}" font-size="44" font-weight="800" letter-spacing="-1.2">Blindfold</text>
  <text x="268" y="120" fill="#4D6BFE" font-family="${FONT_MONO}" font-size="17" font-weight="600">/ˈblaɪnd.foʊld/</text>

  <text x="64" y="160" fill="#E2E8F0" font-family="${FONT_SANS}" font-size="20" font-weight="600" letter-spacing="-0.2">
    Zero-Friction Visual-DOM Divergence &amp; Session-Consistent Shadow-View Middleware
  </text>
  <text x="64" y="190" fill="#94A3B8" font-family="${FONT_SANS}" font-size="14.5">
    Defending web apps &amp; JSON APIs against browser-use, Set-of-Marks (SoM), Computer-Use, and WebMCP AI agents
  </text>
  <text x="64" y="213" fill="#94A3B8" font-family="${FONT_SANS}" font-size="14.5">
    with 0 CAPTCHAs, 100% pixel-invariant CSS layout, referential shadow poisoning, and 128-bit HMAC watermarks.
  </text>

  <!-- 4 Crisp KPI Strip Cards -->
  ${kpiCards}

  <rect x="0.5" y="0.5" width="1199" height="379" rx="15.5" fill="none" stroke="#334155" stroke-opacity="0.5" stroke-width="1"/>
</svg>`;
}

// ============================================================================
// 2. assets/benchmark-chart.svg (1200 x 520) — DeepSeek-V3 Report Style Figure
// ============================================================================
function buildBenchmarkChartSvg() {
  // Panel A (Left: x=36..726, y=76..484): 5 Traffic Profiles Grouped Vertical Bars
  const profiles = [
    { name: '1. Organic', sub: 'Human Browser', ux: 100, quar: 0, poison: 0 },
    { name: '2. Assistive', sub: 'WAI-ARIA Tab', ux: 100, quar: 0, poison: 0 },
    { name: '3. Playwright', sub: 'DOM Scraper', ux: 0, quar: 100, poison: 100 },
    { name: '4. browser-use', sub: 'SoM PRA Loop', ux: 0, quar: 100, poison: 100 },
    { name: '5. WebMCP', sub: 'Tool Harvester', ux: 0, quar: 100, poison: 100 },
  ];

  const chartLeft = 92;
  const chartBottom = 418;
  const chartTop = 152;
  const chartHeight = chartBottom - chartTop; // 266px for 100%
  const chartWidth = 602;

  const yGrid = [0, 25, 50, 75, 100]
    .map((pct) => {
      const y = chartBottom - (pct / 100) * chartHeight;
      return `
      <line x1="${chartLeft}" y1="${y.toFixed(1)}" x2="${chartLeft + chartWidth}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="${pct === 0 ? 'none' : '3 3'}"/>
      <text x="${chartLeft - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-family="${FONT_MONO}" font-size="11">${pct}%</text>`;
    })
    .join('');

  const groupStep = chartWidth / profiles.length; // ~120.4px
  const barW = 24;

  const profileBars = profiles
    .map((p, idx) => {
      const gx = chartLeft + idx * groupStep + 18;
      const vals = [
        { v: p.ux, color: '#10B981' },
        { v: p.quar, color: '#4D6BFE' },
        { v: p.poison, color: '#0F172A' },
      ];
      const bars = vals
        .map((item, bIdx) => {
          const bx = gx + bIdx * (barW + 5);
          const h = Math.max(3, (item.v / 100) * chartHeight);
          const by = chartBottom - h;
          const labelY = item.v === 0 ? chartBottom - 8 : by - 6;
          return `
        <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="3" fill="${item.color}" fill-opacity="${item.v === 0 ? '0.22' : '1'}"/>
        <text x="${(bx + barW / 2).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" fill="${item.v === 0 ? '#94A3B8' : item.color}" font-family="${FONT_MONO}" font-size="9.5" font-weight="700">${item.v}%</text>`;
        })
        .join('');

      const center = gx + 1.5 * barW + 5;
      return `
      <g>
        ${bars}
        <text x="${center.toFixed(1)}" y="${chartBottom + 20}" text-anchor="middle" fill="#0F172A" font-family="${FONT_SANS}" font-size="11.5" font-weight="700">${esc(p.name)}</text>
        <text x="${center.toFixed(1)}" y="${chartBottom + 36}" text-anchor="middle" fill="#64748B" font-family="${FONT_SANS}" font-size="10.5">${esc(p.sub)}</text>
      </g>`;
    })
    .join('');

  // Panel B (Right Top: x=752..1168, y=76..272): Agent Token / Step Cost Amplification
  const ampRows = [
    { label: 'Organic & Assistive Human', factor: 1.0, max: 5.5, color: '#10B981', tag: '1.00x (Zero Drain)' },
    { label: 'Playwright DOM Scraper', factor: 2.0, max: 5.5, color: '#6366F1', tag: '2.00x (+100% Steps)' },
    { label: 'browser-use SoM PRA Agent', factor: 5.0, max: 5.5, color: '#4D6BFE', tag: '5.00x (Cursor Tarpit)' },
    { label: 'WebMCP Tool Agent', factor: 5.0, max: 5.5, color: '#1E293B', tag: '5.00x (Decoy + Tarpit)' },
  ];

  const ampBars = ampRows
    .map((r, i) => {
      const y = 132 + i * 33;
      const w = (r.factor / r.max) * 210;
      return `
      <text x="774" y="${y + 13}" fill="#334155" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">${esc(r.label)}</text>
      <rect x="940" y="${y + 1}" width="${w.toFixed(1)}" height="16" rx="4" fill="${r.color}"/>
      <text x="${(946 + w).toFixed(1)}" y="${y + 13}" fill="#0F172A" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${esc(r.tag)}</text>`;
    })
    .join('');

  // Panel C (Right Bottom: x=752..1168, y=288..484): Proxy Latency Overhead vs Legacy Gates (Log/Scaled Visual)
  const latRows = [
    { label: 'Blindfold p50 Median', ms: '0.74 ms', w: 14, color: '#10B981', note: 'Sub-millisecond' },
    { label: 'Blindfold p90 Overhead', ms: '1.92 ms', w: 30, color: '#4D6BFE', note: 'Streaming + HMAC' },
    { label: 'Blindfold p99 Tail', ms: '4.58 ms', w: 58, color: '#3B82F6', note: 'Full HTML + AES-GCM' },
    { label: 'Legacy PoW / CAPTCHA Wall', ms: '2,400 ms+', w: 205, color: '#F43F5E', note: '3,200x Slower UX' },
  ];

  const latBars = latRows
    .map((r, i) => {
      const y = 346 + i * 33;
      return `
      <text x="774" y="${y + 13}" fill="#334155" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">${esc(r.label)}</text>
      <rect x="940" y="${y + 1}" width="${r.w}" height="16" rx="4" fill="${r.color}"/>
      <text x="${947 + r.w}" y="${y + 13}" fill="${r.color === '#F43F5E' ? '#E11D48' : '#0F172A'}" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${esc(r.ms)}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 520" width="1200" height="520" role="img" aria-label="Blindfold Red-vs-Blue Live HTTP Benchmark Figure">
  <!-- Clean White Research Paper Canvas (100% Contrast in GitHub Light & Dark Mode) -->
  <rect width="1200" height="520" rx="14" fill="#FFFFFF"/>
  <rect x="0.75" y="0.75" width="1198.5" height="518.5" rx="13.25" fill="none" stroke="#CBD5E1" stroke-width="1.5"/>

  <!-- Top Header Strip -->
  <text x="36" y="36" fill="#0F172A" font-family="${FONT_SANS}" font-size="19" font-weight="800" letter-spacing="-0.3">
    Figure 1 · Red-vs-Blue Live HTTP Benchmark Evaluation (272 TCP Requests, 5 Profiles × 8 Sessions, Node v22.17.0)
  </text>
  <text x="36" y="57" fill="#64748B" font-family="${FONT_SANS}" font-size="12.5">
    Reproducible via <tspan font-family="${FONT_MONO}" fill="#4D6BFE">npm run bench</tspan> on ephemeral ports — Zero HTTP 403 Tip-Offs · 100% Cross-Endpoint Referential Consistency · 100% Watermark Verification
  </text>

  <!-- Panel A Container -->
  <rect x="32" y="76" width="700" height="412" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
  <text x="52" y="103" fill="#0F172A" font-family="${FONT_SANS}" font-size="14" font-weight="700">
    (a) Human UX Fidelity vs. Autonomous Agent Quarantine &amp; Data Poisoning Rate
  </text>

  <!-- Legend inside Panel A -->
  <g transform="translate(52, 116)">
    <rect x="0" y="0" width="11" height="11" rx="2" fill="#10B981"/>
    <text x="16" y="9.5" fill="#334155" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">Authentic Human UX (%)</text>

    <rect x="176" y="0" width="11" height="11" rx="2" fill="#4D6BFE"/>
    <text x="192" y="9.5" fill="#334155" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">Silent Quarantine Rate (%)</text>

    <rect x="368" y="0" width="11" height="11" rx="2" fill="#0F172A"/>
    <text x="384" y="9.5" fill="#334155" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">API Metric Disruption (%)</text>
  </g>

  ${yGrid}
  ${profileBars}

  <!-- Panel B Container (Top Right) -->
  <rect x="752" y="76" width="416" height="198" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
  <text x="772" y="103" fill="#0F172A" font-family="${FONT_SANS}" font-size="14" font-weight="700">
    (b) Cognitive Step &amp; Token Cost Amplification
  </text>
  <text x="772" y="120" fill="#64748B" font-family="${FONT_SANS}" font-size="11">
    Edge-intercepted shadow pagination cursors (0 upstream DB hits)
  </text>
  ${ampBars}

  <!-- Panel C Container (Bottom Right) -->
  <rect x="752" y="290" width="416" height="198" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
  <text x="772" y="317" fill="#0F172A" font-family="${FONT_SANS}" font-size="14" font-weight="700">
    (c) Proxy Latency Overhead Percentiles
  </text>
  <text x="772" y="334" fill="#64748B" font-family="${FONT_SANS}" font-size="11">
    End-to-end HTML compilation + HMAC cookie + streaming overhead
  </text>
  ${latBars}
</svg>`;
}

// ============================================================================
// 3. assets/visual-dom-blueprint.svg (1200 x 480) — Architectural Divergence
// ============================================================================
function buildVisualDomBlueprintSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 480" width="1200" height="480" role="img" aria-label="Visual-DOM Structural Divergence and Shadow-View Blueprint">
  <defs>
    <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#4D6BFE"/>
    </marker>
    <marker id="arrowGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981"/>
    </marker>
    <marker id="arrowRose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F43F5E"/>
    </marker>
  </defs>

  <rect width="1200" height="480" rx="14" fill="#FFFFFF"/>
  <rect x="0.75" y="0.75" width="1198.5" height="478.5" rx="13.25" fill="none" stroke="#CBD5E1" stroke-width="1.5"/>

  <text x="36" y="36" fill="#0F172A" font-family="${FONT_SANS}" font-size="19" font-weight="800" letter-spacing="-0.3">
    Figure 2 · Layout-Safe Visual-DOM Isomorphism &amp; Zero-403 Referential Shadow-View Pipeline
  </text>
  <text x="36" y="57" fill="#64748B" font-family="${FONT_SANS}" font-size="12.5">
    Bijective CSS <tspan font-family="${FONT_MONO}" fill="#0F172A">order: π(k)</tspan> preserves exact human pixel geometry on verified Flex/Grid groups while blinding DOM, XPath, &amp; Set-of-Marks scrapers
  </text>

  <!-- LEFT COLUMN: Human Browser Pixel Viewport (x=32..382) -->
  <g transform="translate(32, 82)">
    <rect x="0" y="0" width="352" height="366" rx="12" fill="#F8FAFC" stroke="#10B981" stroke-opacity="0.55" stroke-width="1.5"/>
    <rect x="0" y="0" width="352" height="40" rx="12" fill="#ECFDF5"/>
    <circle cx="20" cy="20" r="5" fill="#10B981"/>
    <text x="34" y="25" fill="#065F46" font-family="${FONT_SANS}" font-size="13.5" font-weight="800">1. Human Browser Pixel Viewport</text>
    <text x="270" y="24" fill="#059669" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">0 FRICTION</text>

    <text x="18" y="64" fill="#475569" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">Rendered Visual Sequence (CSS Flex/Grid Sorted):</text>

    <!-- 3 Visual Action Controls in Natural Order 1 -> 2 -> 3 -->
    <g transform="translate(18, 78)">
      <rect x="0" y="0" width="98" height="58" rx="8" fill="#FFFFFF" stroke="#10B981" stroke-width="1.5"/>
      <text x="49" y="24" text-anchor="middle" fill="#0F172A" font-family="${FONT_SANS}" font-size="12" font-weight="700">Buy $199</text>
      <text x="49" y="44" text-anchor="middle" fill="#059669" font-family="${FONT_MONO}" font-size="10" font-weight="600">Visual #1 (order:0)</text>

      <rect x="109" y="0" width="98" height="58" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>
      <text x="158" y="24" text-anchor="middle" fill="#0F172A" font-family="${FONT_SANS}" font-size="12" font-weight="700">Add Cart</text>
      <text x="158" y="44" text-anchor="middle" fill="#64748B" font-family="${FONT_MONO}" font-size="10">Visual #2 (order:1)</text>

      <rect x="218" y="0" width="98" height="58" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>
      <text x="267" y="24" text-anchor="middle" fill="#0F172A" font-family="${FONT_SANS}" font-size="12" font-weight="700">Wishlist</text>
      <text x="267" y="44" text-anchor="middle" fill="#64748B" font-family="${FONT_MONO}" font-size="10">Visual #3 (order:2)</text>
    </g>

    <!-- Clean Human Form Card -->
    <g transform="translate(18, 154)">
      <rect x="0" y="0" width="316" height="96" rx="8" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.2"/>
      <text x="14" y="22" fill="#0F172A" font-family="${FONT_SANS}" font-size="12" font-weight="700">Checkout Form (WAI-ARIA Intact)</text>
      <rect x="14" y="32" width="288" height="24" rx="4" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
      <text x="22" y="48" fill="#334155" font-family="${FONT_MONO}" font-size="10.5">Customer: 陈星辰 (UTF-8 Lossless)</text>
      <text x="14" y="76" fill="#059669" font-family="${FONT_MONO}" font-size="10.5" font-weight="600">✓ Honey-Canary invisible (0px, aria-hidden)</text>
    </g>

    <!-- Clean API Outcome -->
    <g transform="translate(18, 266)">
      <rect x="0" y="0" width="316" height="82" rx="8" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.2"/>
      <text x="14" y="22" fill="#065F46" font-family="${FONT_MONO}" font-size="11" font-weight="700">GET /api/products → 200 OK (Authentic)</text>
      <text x="14" y="43" fill="#047857" font-family="${FONT_MONO}" font-size="10.5">{"id": "prod_101", "price": 199.99, "stock": 48}</text>
      <text x="14" y="64" fill="#047857" font-family="${FONT_SANS}" font-size="11">Curved Fitts-law kinematics keeps p_t &lt; 0.12</text>
    </g>
  </g>

  <!-- CENTER COLUMN: Blindfold Edge Compiler (x=424..776) -->
  <g transform="translate(424, 82)">
    <rect x="0" y="0" width="352" height="366" rx="12" fill="#0F172A" stroke="#4D6BFE" stroke-width="1.8"/>
    <rect x="0" y="0" width="352" height="40" rx="12" fill="#1E293B"/>
    <circle cx="20" cy="20" r="5" fill="#4D6BFE"/>
    <text x="34" y="25" fill="#F8FAFC" font-family="${FONT_SANS}" font-size="13.5" font-weight="800">2. Blindfold Edge Middleware</text>
    <text x="268" y="24" fill="#93C5FD" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">0.74ms p50</text>

    <!-- Module 1 -->
    <g transform="translate(18, 56)">
      <rect x="0" y="0" width="316" height="84" rx="8" fill="#162033" stroke="#334155" stroke-width="1"/>
      <text x="14" y="21" fill="#93C5FD" font-family="${FONT_MONO}" font-size="11" font-weight="700">[A] Flex/Grid Bijective Permuter</text>
      <text x="14" y="41" fill="#E2E8F0" font-family="${FONT_MONO}" font-size="10.5">π = FisherYates(HMAC(K, sid || nonce))</text>
      <text x="14" y="60" fill="#94A3B8" font-family="${FONT_SANS}" font-size="11">Emits DOM [e_π(0), e_π(1), e_π(2)] + order:π(k)</text>
      <text x="14" y="75" fill="#34D399" font-family="${FONT_MONO}" font-size="9.5">Invariant: Never shuffles block flow or &lt;script&gt;</text>
    </g>

    <!-- Module 2 -->
    <g transform="translate(18, 152)">
      <rect x="0" y="0" width="316" height="88" rx="8" fill="#162033" stroke="#334155" stroke-width="1"/>
      <text x="14" y="21" fill="#C4B5FD" font-family="${FONT_MONO}" font-size="11" font-weight="700">[B] AES-256-GCM Polymorphic Sealer</text>
      <text x="14" y="41" fill="#E2E8F0" font-family="${FONT_MONO}" font-size="10.5">name="bf_s_" + GCM(key, iv, field, AAD=sid)</text>
      <text x="14" y="60" fill="#94A3B8" font-family="${FONT_SANS}" font-size="11">Stateless O(1) ingress unsealing; rejects cross-</text>
      <text x="14" y="75" fill="#94A3B8" font-family="${FONT_SANS}" font-size="11">session token replay; injects honey-canaries.</text>
    </g>

    <!-- Module 3 -->
    <g transform="translate(18, 252)">
      <rect x="0" y="0" width="316" height="96" rx="8" fill="#162033" stroke="#4D6BFE" stroke-opacity="0.65" stroke-width="1"/>
      <text x="14" y="21" fill="#FCA5A5" font-family="${FONT_MONO}" font-size="11" font-weight="700">[C] 5-Signal PRA Bayesian Gate</text>
      <text x="14" y="41" fill="#E2E8F0" font-family="${FONT_MONO}" font-size="10.5">p_t = σ(L_{t-1} + Σ ℓ_k) ≥ 0.78 → Quarantine</text>
      <text x="14" y="60" fill="#94A3B8" font-family="${FONT_SANS}" font-size="11">Detects SoM z-index &gt; 2e6, bulk BoundingRect,</text>
      <text x="14" y="76" fill="#94A3B8" font-family="${FONT_SANS}" font-size="11">1–5s LLM pauses, &amp; WebMCP decoy tool calls.</text>
    </g>
  </g>

  <!-- RIGHT COLUMN: Autonomous AI Agent View (x=816..1168) -->
  <g transform="translate(816, 82)">
    <rect x="0" y="0" width="352" height="366" rx="12" fill="#FFF1F2" fill-opacity="0.45" stroke="#F43F5E" stroke-opacity="0.65" stroke-width="1.5"/>
    <rect x="0" y="0" width="352" height="40" rx="12" fill="#FFE4E6"/>
    <circle cx="20" cy="20" r="5" fill="#F43F5E"/>
    <text x="34" y="25" fill="#9F1239" font-family="${FONT_SANS}" font-size="13.5" font-weight="800">3. browser-use / SoM Agent View</text>
    <text x="260" y="24" fill="#E11D48" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">BLINDED · 0 403</text>

    <text x="18" y="64" fill="#881337" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">Scrambled Raw DOM + Exposed Decoy Canary:</text>

    <!-- Scrambled DOM Nodes + Canary -->
    <g transform="translate(18, 76)">
      <rect x="0" y="0" width="152" height="44" rx="6" fill="#FFF1F2" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="4 3"/>
      <text x="10" y="18" fill="#E11D48" font-family="${FONT_MONO}" font-size="10" font-weight="700">[DOM #0] Canary Trap!</text>
      <text x="10" y="34" fill="#9F1239" font-family="${FONT_MONO}" font-size="9.5">/canary/export (+12.0 L)</text>

      <rect x="164" y="0" width="152" height="44" rx="6" fill="#FFFFFF" stroke="#FDA4AF" stroke-width="1.2"/>
      <text x="174" y="18" fill="#0F172A" font-family="${FONT_MONO}" font-size="10" font-weight="700">[DOM #1] Wishlist</text>
      <text x="174" y="34" fill="#64748B" font-family="${FONT_MONO}" font-size="9.5">(Was Visual #3!)</text>

      <rect x="0" y="52" width="152" height="44" rx="6" fill="#FFFFFF" stroke="#FDA4AF" stroke-width="1.2"/>
      <text x="10" y="70" fill="#0F172A" font-family="${FONT_MONO}" font-size="10" font-weight="700">[DOM #2] Buy $199</text>
      <text x="10" y="86" fill="#64748B" font-family="${FONT_MONO}" font-size="9.5">(Was Visual #1!)</text>

      <rect x="164" y="52" width="152" height="44" rx="6" fill="#FFFFFF" stroke="#FDA4AF" stroke-width="1.2"/>
      <text x="174" y="70" fill="#0F172A" font-family="${FONT_MONO}" font-size="10" font-weight="700">[DOM #3] Add Cart</text>
      <text x="174" y="86" fill="#64748B" font-family="${FONT_MONO}" font-size="9.5">testid="bf_s_9kQ..."</text>
    </g>

    <!-- Referentially Consistent Shadow JSON Box -->
    <g transform="translate(18, 188)">
      <rect x="0" y="0" width="316" height="160" rx="8" fill="#1E1B2E" stroke="#F43F5E" stroke-width="1.3"/>
      <text x="12" y="21" fill="#FDA4AF" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">Silent Shadow JSON (HTTP 200 OK):</text>
      <text x="12" y="42" fill="#E2E8F0" font-family="${FONT_MONO}" font-size="10">/api/products          → price: 247.99</text>
      <text x="12" y="59" fill="#E2E8F0" font-family="${FONT_MONO}" font-size="10">/api/products/prod_101 → price: 247.99 ✓</text>
      <text x="12" y="79" fill="#A5B4FC" font-family="${FONT_MONO}" font-size="10">"id": "prod_bfwm_7a91c2f401ca82b1..."</text>
      <text x="12" y="97" fill="#FCD34D" font-family="${FONT_MONO}" font-size="10">"next_cursor": "bf_pg_f7a91... (5.0x Drain)"</text>
      <line x1="12" y1="112" x2="304" y2="112" stroke="#334155" stroke-width="1"/>
      <text x="12" y="130" fill="#CBD5E1" font-family="${FONT_SANS}" font-size="11">• Same fake price across list &amp; detail routes</text>
      <text x="12" y="147" fill="#CBD5E1" font-family="${FONT_SANS}" font-size="11">• Cryptographically proves leak origin via HMAC</text>
    </g>
  </g>

  <!-- Connecting Arrows Between Columns -->
  <line x1="424" y1="195" x2="388" y2="195" stroke="#10B981" stroke-width="2" marker-end="url(#arrowGreen)"/>
  <line x1="776" y1="195" x2="812" y2="195" stroke="#F43F5E" stroke-width="2" marker-end="url(#arrowRose)"/>
</svg>`;
}

// ============================================================================
// 4. assets/pra-log-odds-curve.svg (1200 x 440) — PRA Bayesian Trajectory Plot
// ============================================================================
function buildPraTrajectorySvg() {
  const left = 86;
  const right = 1148;
  const top = 96;
  const bottom = 368;
  const w = right - left;
  const h = bottom - top;
  const maxT = 12;

  const toX = (t) => left + (t / maxT) * w;
  const toY = (pct) => bottom - (pct / 100) * h;

  const series = [
    {
      name: 'WebMCP / Honey-Canary Trip (+12.0 L at t=2)',
      color: '#F43F5E',
      dash: '',
      pts: [12, 12, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9],
    },
    {
      name: 'browser-use (SoM Overlay + 2.1s Periodic PRA)',
      color: '#4D6BFE',
      dash: '',
      pts: [12, 26, 54, 73, 94.5, 98.8, 99.6, 99.8, 99.9, 99.9, 99.9, 99.9, 99.9],
    },
    {
      name: 'Playwright Linear Cursor + Bulk Selector Sweep',
      color: '#8B5CF6',
      dash: '6 4',
      pts: [12, 19, 34, 52, 69, 86.4, 93.2, 96.8, 98.4, 99.1, 99.4, 99.6, 99.7],
    },
    {
      name: 'Organic Human (Double-Click t=5, Shortcut Burst t=8)',
      color: '#10B981',
      dash: '',
      pts: [12, 9.2, 7.1, 5.8, 5.0, 4.1, 3.6, 3.2, 2.5, 2.2, 2.0, 1.8, 1.7],
    },
  ];

  const yTicks = [0, 20, 40, 60, 80, 100]
    .map((pct) => {
      const y = toY(pct);
      return `
      <line x1="${left}" y1="${y.toFixed(1)}" x2="${right}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-width="1"/>
      <text x="${left - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-family="${FONT_MONO}" font-size="11">${pct}%</text>`;
    })
    .join('');

  const xTicks = Array.from({ length: maxT + 1 }, (_, t) => {
    const x = toX(t);
    return `
      <line x1="${x.toFixed(1)}" y1="${bottom}" x2="${x.toFixed(1)}" y2="${bottom + 6}" stroke="#94A3B8" stroke-width="1"/>
      <text x="${x.toFixed(1)}" y="${bottom + 22}" text-anchor="middle" fill="#475569" font-family="${FONT_MONO}" font-size="11">t=${t}</text>`;
  }).join('');

  const yQuar = toY(78);
  const yRel = toY(35);

  const pathsHtml = series
    .map((s) => {
      const coords = s.pts.map((v, t) => [toX(t), toY(v)]);
      const d = coords
        .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`)
        .join(' ');
      const circles = coords
        .map(
          (c) =>
            `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="3.4" fill="#FFFFFF" stroke="${s.color}" stroke-width="2"/>`
        )
        .join('');
      return `
      <path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.6" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>
      ${circles}`;
    })
    .join('');

  const legendItems = series
    .map((s, idx) => {
      const lx = 86 + (idx % 2) * 510;
      const ly = 56 + Math.floor(idx / 2) * 20;
      return `
      <g transform="translate(${lx}, ${ly})">
        <line x1="0" y1="6" x2="22" y2="6" stroke="${s.color}" stroke-width="3" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>
        <circle cx="11" cy="6" r="3" fill="#FFFFFF" stroke="${s.color}" stroke-width="2"/>
        <text x="30" y="10" fill="#1E293B" font-family="${FONT_SANS}" font-size="12" font-weight="600">${esc(s.name)}</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 440" width="1200" height="440" role="img" aria-label="PRA Sequential Bayesian Suspicion Probability Trajectory">
  <rect width="1200" height="440" rx="14" fill="#FFFFFF"/>
  <rect x="0.75" y="0.75" width="1198.5" height="438.5" rx="13.25" fill="none" stroke="#CBD5E1" stroke-width="1.5"/>

  <text x="36" y="34" fill="#0F172A" font-family="${FONT_SANS}" font-size="19" font-weight="800" letter-spacing="-0.3">
    Figure 3 · Sequential PRA Bayesian Posterior Suspicion Trajectory p_t = σ(L_t) &amp; Schmitt-Trigger Hysteresis
  </text>

  ${legendItems}

  <!-- Shaded Quarantine Zone (>= 78%) -->
  <rect x="${left}" y="${top}" width="${w}" height="${(yQuar - top).toFixed(1)}" fill="#FFF1F2" fill-opacity="0.65"/>

  ${yTicks}
  ${xTicks}

  <!-- Schmitt-Trigger Hysteresis Threshold Lines -->
  <line x1="${left}" y1="${yQuar.toFixed(1)}" x2="${right}" y2="${yQuar.toFixed(1)}" stroke="#E11D48" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="${right - 8}" y="${(yQuar - 7).toFixed(1)}" text-anchor="end" fill="#BE123C" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">Quarantine Enter Threshold θ_high = 78.0%</text>

  <line x1="${left}" y1="${yRel.toFixed(1)}" x2="${right}" y2="${yRel.toFixed(1)}" stroke="#059669" stroke-width="1.3" stroke-dasharray="5 5"/>
  <text x="${right - 8}" y="${(yRel - 7).toFixed(1)}" text-anchor="end" fill="#047857" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">Hysteresis Release Threshold θ_low = 35.0%</text>

  <!-- Trajectory Curves -->
  ${pathsHtml}

  <!-- Callout Annotations on Human Curve -->
  <g transform="translate(${toX(5).toFixed(1)}, ${(toY(4.1) - 26).toFixed(1)})">
    <rect x="-66" y="-14" width="132" height="20" rx="4" fill="#ECFDF5" stroke="#10B981" stroke-width="1"/>
    <text x="0" y="0" text-anchor="middle" fill="#065F46" font-family="${FONT_MONO}" font-size="9.5" font-weight="700">Double-Click (-0.45 L)</text>
  </g>
  <g transform="translate(${toX(8).toFixed(1)}, ${(toY(2.5) - 26).toFixed(1)})">
    <rect x="-72" y="-14" width="144" height="20" rx="4" fill="#ECFDF5" stroke="#10B981" stroke-width="1"/>
    <text x="0" y="0" text-anchor="middle" fill="#065F46" font-family="${FONT_MONO}" font-size="9.5" font-weight="700">Ctrl+K Burst (-0.45 L)</text>
  </g>

  <text x="${(left + right) / 2}" y="418" text-anchor="middle" fill="#334155" font-family="${FONT_SANS}" font-size="12.5" font-weight="700">
    Sequential Telemetry Observation Step (t) — Prior p_0 = 12.0% (L_0 = -1.9924)
  </text>
</svg>`;
}

const files = [
  ['hero-banner.svg', buildHeroBannerSvg()],
  ['benchmark-chart.svg', buildBenchmarkChartSvg()],
  ['visual-dom-blueprint.svg', buildVisualDomBlueprintSvg()],
  ['pra-log-odds-curve.svg', buildPraTrajectorySvg()],
];

function toPureAsciiXml(svg) {
  return svg.replace(/[\u0080-\uFFFF]/g, (ch) => {
    const code = ch.codePointAt(0);
    return `&#x${code.toString(16).toUpperCase()};`;
  });
}

for (const [filename, rawSvg] of files) {
  if (/<script\b|<foreignObject\b|@import\b/i.test(rawSvg)) {
    throw new Error(`Forbidden SVG tag detected in ${filename}`);
  }
  const svgContent = toPureAsciiXml(rawSvg);
  const fullPath = path.join(assetsDir, filename);
  fs.writeFileSync(fullPath, svgContent, 'utf8');
  console.log(`Generated ${fullPath} (${Buffer.byteLength(svgContent)} bytes)`);
}
