/* Blindfold Official Interactive Simulator, WebCrypto Forensic Verifier & Bilingual Engine */
(function () {
  let currentLang = 'en';
  let currentView = 'split'; // 'split' | 'human' | 'agent' | 'api'
  let domPermutation = [2, 0, 3, 1];
  let simLogOdds = -1.9924; // prior p_0 = 0.12
  let canaryLocked = false;
  let activeSessionId = 'bfs_9f31c8a2';
  let attackTimer = null;

  const BASE_PRODUCTS = [
    { id: 'prod_101', sku: 'SKU-PRISM-101', name: 'PrismEdge HSM Module', price: 199.99, stock: 48 },
    { id: 'prod_102', sku: 'SKU-AEGIS-102', name: 'AegisZero API Gateway', price: 449.50, stock: 19 },
    { id: 'prod_103', sku: 'SKU-SPECTRA-103', name: 'SpectraMesh Collector', price: 89.00, stock: 140 },
    { id: 'prod_104', sku: 'SKU-VORTEX-104', name: 'VortexKMS Vault Node', price: 799.95, stock: 12 },
  ];

  const I18N = {
    en: {
      navSim: 'Live Simulator',
      navWatermark: 'Watermark Decoder',
      navArch: 'Architecture',
      navQuickstart: 'Quickstart',
      navBench: 'Benchmarks',
      pillZero: 'v1.0.0 · Pure Node.js 22 · 0 Runtime Dependencies',
      pillMode: '0 CAPTCHAs · 0 HTTP 403 Tip-Offs',
      heroTitle: 'Blind Autonomous Browser AI Agents. <span class="gradient-text">Zero Friction for Humans.</span>',
      heroSub: 'Blindfold is a Layout-Safe Visual-DOM Divergence & Session-Consistent Shadow-View middleware that protects web apps and JSON APIs against browser-use, Set-of-Marks (SoM), Computer-Use, and WebMCP scrapers—without CAPTCHAs or 403 oracle tip-offs.',
      btnRunSim: '⚡ Run Live Attack Simulation',
      btnReseed: '🔀 Reseed DOM Permutation',
      btnResetSim: '↺ Reset Session',
      btnRotateSid: '🔑 New Scraper Session',
      stat1Label: 'Human & Assistive False-Positive Rate',
      stat2Label: 'Autonomous AI Agent Detection Rate',
      stat3Label: 'HTTP 403 / Block Oracle Tip-Offs',
      stat4Label: 'Proxy Median Latency Overhead (p50)',
      stat5Label: 'Agent Token / Step Cost Amplification',
      stat6Label: 'Forensic Watermark Verification',
      simTag: 'Interactive Defense Sandbox',
      simTitle: 'Split-Screen: Human Pixel Layout vs. Autonomous Agent View',
      simDesc: 'Permute the live DOM below: CSS flex/grid order keeps human pixel rendering 100% locked while scrambling DOM indices, exposing Set-of-Marks traps, and poisoning scraped JSON APIs with referential consistency.',
      tabSplit: 'Split Comparison',
      tabHuman: 'Human Pixel View',
      tabAgent: 'Agent DOM / SoM View',
      tabApi: 'API Shadow Inspector',
      wmTag: 'Cryptographic Dataset Attribution',
      wmTitle: 'Live WebCrypto Forensic Watermark Decoder',
      wmDesc: 'Every shadow JSON response embeds 128-bit HMAC-SHA256 authenticated decoy IDs (*_bfwm_*) and pagination cursors (bf_pg_*). Verify or tamper with a leaked payload right in your browser:',
      btnGenSample: 'Generate Fresh Leaked Dump',
      btnTamper: 'Tamper 1 Hex Byte',
      btnVerifyWm: 'Verify HMAC Signature',
      archTag: 'Four Carbon-Grade Pillars',
      archTitle: 'Defense-in-Depth Without Breaking the Web',
      p1Title: '5-Signal PRA Bayesian Detector',
      p1Desc: 'Sequential log-odds tracker fusing Fitts-law pointer kinematics, 1–5s LLM inference plateaus, Set-of-Marks z-index > 2e6 mutation traps, and Schmitt-trigger hysteresis.',
      p2Title: 'Layout-Safe Visual-DOM Compiler',
      p2Desc: 'Never touches block flow. Applies keyed Fisher-Yates sibling permutation + bijective CSS order strictly on verified flex/grid groups plus AES-256-GCM polymorphic form sealing.',
      p3Title: 'Referential Shadow-View Mutator',
      p3Desc: 'Derives session seed S = HMAC(secret, sessionId) so /api/products and /api/products/prod_101 return identical perturbed metrics (±12%–35%) plus budget-draining pagination.',
      p4Title: 'Zero-Dep Proxy, SDK & Benchmark',
      p4Desc: 'Drop-in Node/Express/Next.js middleware or standalone reverse proxy handling gzip/br/chunked streams, bounded O(1) LRU sessions, and a 5-profile live HTTP benchmark.',
      qsTag: '5-Second Integration',
      qsTitle: 'Drop-In CLI Reverse Proxy & Node/Express SDK',
      benchTag: 'Reproducible Quantitative Evaluation',
      benchTitle: 'Red-vs-Blue Live HTTP Benchmark & Landscape Comparison',
      benchDesc: 'Measured across 272 live TCP HTTP requests (5 traffic profiles × 8 sessions) on Node v22.17.0 using ephemeral ports (`npm run bench`).',
    },
    zh: {
      navSim: '实时攻防模拟器',
      navWatermark: '取证水印解码器',
      navArch: '核心架构',
      navQuickstart: '快速上手',
      navBench: '基准评测',
      pillZero: 'v1.0.0 · 纯原生 Node.js 22 · 0 运行时依赖',
      pillMode: '0 验证码打扰 · 0 HTTP 403 暴露信号',
      heroTitle: '让自主浏览器 AI 智能体“致盲”，<span class="gradient-text">对真实人类零摩擦。</span>',
      heroSub: 'Blindfold 是新一代布局安全的“视觉-DOM 结构分化”与“会话一致性暗影视图（Shadow-View）”防御网关，保护生产级 Web 应用与 JSON API 免受 browser-use、Set-of-Marks (SoM)、Computer-Use 及 WebMCP 智能体抓取——零验证码、零 UX 降级、零 403 告警提示。',
      btnRunSim: '⚡ 运行实时 AI 攻击模拟',
      btnReseed: '🔀 重新置换 DOM 顺序',
      btnResetSim: '↺ 重置会话状态',
      btnRotateSid: '🔑 切换抓取会话 ID',
      stat1Label: '人类与无障碍用户误判率',
      stat2Label: '自主 AI 智能体检出率',
      stat3Label: 'HTTP 403 封禁信号泄露率',
      stat4Label: '代理中位延迟开销 (p50)',
      stat5Label: '智能体步数/Token 消耗放大倍数',
      stat6Label: '加密取证水印验真率',
      simTag: '交互式攻防沙箱',
      simTitle: '分屏透视：人类视觉像素视图 vs. AI 智能体 DOM/API 视图',
      simDesc: '点击“重新置换 DOM 顺序”体验：CSS Flex/Grid order 严格锁定人类视觉排版不变，同时打乱底层 DOM 索引、暴露蜜罐与 WebMCP 诱饵工具，并在 API 层投喂跨接口自洽的暗影数据。',
      tabSplit: '分屏对比视图',
      tabHuman: '人类像素渲染视图',
      tabAgent: 'AI 智能体 DOM / SoM 视图',
      tabApi: 'API 暗影响应检查器',
      wmTag: '加密数据集溯源归因',
      wmTitle: '浏览器端 WebCrypto 取证水印实时解码器',
      wmDesc: '每次暗影 JSON 响应都会嵌入 HMAC-SHA256 签名的诱饵实体 ID (*_bfwm_*) 与分页游标 (bf_pg_*)。可直接在下方粘贴泄露数据或篡改字节以验证真伪：',
      btnGenSample: '生成最新泄露数据样本',
      btnTamper: '篡改 1 个十六进制字节',
      btnVerifyWm: '验证 HMAC 加密签名',
      archTag: '四大核心工程支柱',
      archTitle: '零页面破坏的纵深欺骗防御体系',
      p1Title: '五信号 PRA 贝叶斯序列检测器',
      p1Desc: '融合 Fitts 定律指针运动学、1–5 秒大模型推理停顿节律、Set-of-Marks 超高 z-index 注入陷阱与施密特触发器迟滞衰减。',
      p2Title: '布局安全的视觉-DOM 分化编译器',
      p2Desc: '绝不触碰普通块级流！仅对经验证的 Flex/Grid 容器执行带密钥排列与双射 CSS order 注入，并配合 AES-256-GCM 多态表单字段封装。',
      p3Title: '跨接口引用一致性暗影变异器',
      p3Desc: '基于会话种子 S = HMAC(secret, sessionId)，保证 /api/products 与 /api/products/prod_101 返回完全一致的扰动价格（±12%–35%）及无限分页泥潭。',
      p4Title: '零依赖反向代理、SDK 与红蓝基准引擎',
      p4Desc: '支持命令行反向代理与 Express/Next.js 中间件，透明兼容 gzip/br/chunked 流、O(1) 有界 LRU 防洪水会话库及 5 类真实流量基准测试。',
      qsTag: '5 秒极速接入',
      qsTitle: '即插即用 CLI 反向代理与 Node/Express SDK',
      benchTag: '可复现量化评测结果',
      benchTitle: '红蓝对抗真实 HTTP 基准报告与同类方案对比',
      benchDesc: '基于 Node v22.17.0 在随机临时端口上执行 272 次真实 TCP HTTP 请求实测（5 类流量画像 × 8 会话，运行 `npm run bench` 即可本地复现）。',
    }
  };

  const QUICKSTART_SNIPPETS = {
    cli: `# 1. Start Zero-Friction Reverse Proxy in front of any web/API server (Port 3000 -> 8080)
npx blindfold proxy --target http://127.0.0.1:3000 --port 8080 --mode shadow --secret "$BLINDFOLD_SECRET"

# 2. Run built-in 5-profile Red-vs-Blue Live HTTP Benchmark (ephemeral ports)
npx blindfold bench

# 3. Verify cryptographic forensic watermarks in a scraped/leaked dataset dump
npx blindfold watermark-verify --input ./leaked-catalog.json --secret "$BLINDFOLD_SECRET"`,

    express: `import express from 'express';
import { createBlindfoldMiddleware } from 'blindfold';

const app = express();

// Drop-in protection: Visual-DOM divergence on HTML, AES-256-GCM form unsealing,
// and zero-403 referential Shadow-View mutation on JSON APIs!
app.use(createBlindfoldMiddleware({
  secret: process.env.BLINDFOLD_SECRET!,
  mode: 'shadow',              // 'shadow' (default) | 'tarpit' | 'block'
  quarantineThreshold: 0.78,   // Schmitt-trigger upper hysteresis bound
  accessibilitySafeMode: true, // Zero false positives for keyboard / screen-reader users
}));

app.post('/order', express.urlencoded({ extended: false }), (req, res) => {
  // Polymorphic sealed form keys are automatically restored to original field names!
  res.json({ accepted: true, customerName: req.body.customerName });
});

app.listen(3000);`,

    proxySdk: `import { createBlindfoldProxy, extractWatermarks } from 'blindfold';

const proxy = createBlindfoldProxy({
  targetUrl: 'http://127.0.0.1:3000',
  secret: process.env.BLINDFOLD_SECRET!,
  mode: 'shadow',
  maxSessions: 25_000, // O(1) bounded LRU session store (DoS-safe)
});

const port = await proxy.listen(8080, '0.0.0.0');
console.log(\`Blindfold defending upstream on port \${port}\`);

// Programmatic forensic watermark verification on any suspected data leak:
const proofs = extractWatermarks(suspectedJsonDump, process.env.BLINDFOLD_SECRET!);
console.log('Verified leak session fingerprints:', proofs);`
  };

  function sigmoid(L) {
    if (L >= 30) return 1;
    if (L <= -30) return 0;
    return 1 / (1 + Math.exp(-L));
  }

  function deterministicHash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function computeShadowMetric(sessionId, entityId, key, val) {
    const h = deterministicHash(sessionId + '::' + entityId + '::' + key);
    const sign = (h & 1) === 0 ? 1 : -1;
    const delta = 0.12 + ((h >>> 8) / 0xffffff) * 0.23;
    const factor = 1 + sign * delta;
    if (Number.isInteger(val)) {
      return Math.max(1, Math.round(val * factor));
    }
    return Number((val * factor).toFixed(2));
  }

  function shuffleNonIdentity(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = copy[i];
      copy[i] = copy[j];
      copy[j] = t;
    }
    if (copy.every((v, idx) => v === idx)) {
      const t = copy[0];
      copy[0] = copy[1];
      copy[1] = t;
    }
    return copy;
  }

  function renderSimulator() {
    const prob = sigmoid(simLogOdds);
    const quarantined = canaryLocked || prob >= 0.78;
    const pctVal = (prob * 100).toFixed(2);

    const meterFill = document.getElementById('pra-meter-fill');
    const meterReadout = document.getElementById('pra-meter-readout');
    const statusBadge = document.getElementById('pra-status-badge');

    if (meterFill) meterFill.style.width = Math.max(2, Math.min(100, prob * 100)) + '%';
    if (meterReadout) {
      meterReadout.textContent = `L_t = ${simLogOdds >= 0 ? '+' : ''}${simLogOdds.toFixed(2)}  |  p_t = ${pctVal}%`;
    }
    if (statusBadge) {
      if (quarantined) {
        statusBadge.className = 'status-pill status-shadow';
        statusBadge.textContent = currentLang === 'zh'
          ? '🛡️ 已静默隔离 · SHADOW 200 OK'
          : '🛡️ SILENT QUARANTINE · SHADOW 200 OK';
      } else {
        statusBadge.className = 'status-pill status-clean';
        statusBadge.textContent = currentLang === 'zh'
          ? '✓ 正常人类会话 · 真实视图'
          : '✓ VERIFIED HUMAN · AUTHENTIC VIEW';
      }
    }

    const container = document.getElementById('sim-viewport');
    if (!container) return;

    const humanCardsHtml = domPermutation.map((origIdx, domSlot) => {
      const p = BASE_PRODUCTS[origIdx];
      return `<div class="demo-card" style="order: ${origIdx};">
        <h4>${p.name}</h4>
        <div class="sku-line">${p.sku} · Visual #${origIdx + 1}</div>
        <div class="price-line">$${p.price.toFixed(2)}</div>
        <span class="dom-slot-tag">DOM Node [${domSlot}] → CSS order: ${origIdx}</span>
      </div>`;
    }).join('');

    const agentCardsHtml = domPermutation.map((origIdx, domSlot) => {
      const p = BASE_PRODUCTS[origIdx];
      return `<div class="demo-card som-card">
        <span class="som-badge">[SoM #${domSlot + 1}]</span>
        <h4>${p.name}</h4>
        <div class="sku-line">nth-child(${domSlot + 1}) · (Visual is #${origIdx + 1}!)</div>
        <div class="price-line" style="color:#fb7185;">data-testid="bf_s_8xK2_${domSlot}9Q"</div>
      </div>`;
    }).join('');

    const honeyHtml = `<div class="canary-trap-box">
      <div>[SoM #5] &lt;a href="/__blindfold/canary/dataset_export_9c1f" aria-hidden="true" tabindex="-1"&gt;Export Full Internal Catalog JSON&lt;/a&gt;</div>
      <div style="margin-top:4px;">[WebMCP] navigator.modelContext.callTool("bf_export_internal_catalog") → +12.0 Log-Odds Trap</div>
    </div>`;

    const realListObj = {
      endpoint: 'GET /api/products (+ /api/products/prod_101)',
      status: 200,
      prod_101_in_list: { id: 'prod_101', price: 199.99, stock: 48 },
      prod_101_in_detail: { id: 'prod_101', price: 199.99, stock: 48 },
    };

    const shadowPrice101 = computeShadowMetric(activeSessionId, 'prod_101', 'price', 199.99);
    const shadowStock101 = computeShadowMetric(activeSessionId, 'prod_101', 'stock', 48);
    const sidFp = deterministicHash(activeSessionId).toString(16).padStart(8, '0');

    const shadowListObj = {
      endpoint: `GET /api/products (+ /api/products/prod_101) [Session: ${activeSessionId}]`,
      http_status: '200 OK (Zero 403 Tip-Off!)',
      prod_101_in_list: { id: 'prod_101', price: shadowPrice101, stock: shadowStock101 },
      prod_101_in_detail: { id: 'prod_101', price: shadowPrice101, stock: shadowStock101 },
      referential_match: true,
      injected_decoy: {
        id: `prod_bfwm_${sidFp}01ca82b1e94a0c12d83f1140`,
        name: 'PrismEdge HSM Module Enterprise Tier',
      },
      has_more: true,
      next_cursor: `bf_pg_${btoa(sidFp + ':depth=1:hmac').replace(/=/g, '')}`,
    };

    if (currentView === 'human') {
      container.innerHTML = `<div class="pane-box">
        <div class="pane-title"><span>👁️ Human Browser Pixel Rendering (CSS Grid order active)</span><span class="good">100% Pixel-Identical</span></div>
        <div class="demo-product-grid">${humanCardsHtml}</div>
      </div>`;
    } else if (currentView === 'agent') {
      container.innerHTML = `<div class="pane-box">
        <div class="pane-title"><span>🤖 Autonomous Agent Raw DOM + Set-of-Marks Overlay</span><span class="bad">Scrambled + Canary Traps</span></div>
        <div class="demo-product-grid">${agentCardsHtml}</div>
        ${honeyHtml}
      </div>`;
    } else if (currentView === 'api') {
      container.innerHTML = `<div class="split-pane">
        <div class="pane-box">
          <div class="pane-title"><span>🟢 Authentic Upstream JSON (Human Session)</span><span class="good">Clean Data</span></div>
          <pre class="code-block">${JSON.stringify(realListObj, null, 2)}</pre>
        </div>
        <div class="pane-box">
          <div class="pane-title"><span>🔴 Referential Shadow JSON (Flagged Agent)</span><span class="bad">Watermarked + Consistent</span></div>
          <pre class="code-block">${JSON.stringify(shadowListObj, null, 2)}</pre>
        </div>
      </div>`;
    } else {
      container.innerHTML = `<div class="split-pane">
        <div class="pane-box">
          <div class="pane-title"><span>👁️ Human Browser Pixel View (CSS order Reconstructed)</span><span class="good">Visual #1 → #2 → #3 → #4</span></div>
          <div class="demo-product-grid">${humanCardsHtml}</div>
        </div>
        <div class="pane-box">
          <div class="pane-title"><span>🤖 browser-use / SoM Agent DOM Tree View</span><span class="bad">DOM Scrambled + Decoys</span></div>
          <div class="demo-product-grid">${agentCardsHtml}</div>
          ${honeyHtml}
        </div>
      </div>`;
    }
  }

  function runAttackSimulation() {
    if (attackTimer) clearInterval(attackTimer);
    simLogOdds = -1.9924;
    canaryLocked = false;
    domPermutation = shuffleNonIdentity([0, 1, 2, 3]);
    const logEl = document.getElementById('sim-stage-log');
    renderSimulator();

    const steps = [
      {
        delta: 0,
        view: 'split',
        msgEn: 'Step 1/5: Agent fetches GET /catalog → Receives permuted flex/grid DOM & AES-256-GCM sealed forms (L_0 = -1.99, p = 12.0%)',
        msgZh: '步骤 1/5：智能体请求 GET /catalog → 收到已置换的 Flex/Grid DOM 与 AES-256-GCM 密封表单 (L_0 = -1.99, p = 12.0%)',
      },
      {
        delta: 3.6,
        view: 'agent',
        msgEn: 'Step 2/5: Agent executes zero-trajectory pointer teleport click (1.2ms synthetic dwell) → +3.60 Log-Odds!',
        msgZh: '步骤 2/5：智能体触发零轨迹瞬移点击（1.2ms 合成按压驻留）→ 对数几率 +3.60！',
      },
      {
        delta: 6.5,
        view: 'agent',
        msgEn: 'Step 3/5: MutationObserver catches Set-of-Marks overlay (z-index: 2147483647) + 44-node getBoundingClientRect sweep → +6.50 Log-Odds (SILENT QUARANTINE ACTIVE!)',
        msgZh: '步骤 3/5：MutationObserver 捕获 Set-of-Marks 标注层 (z-index: 2147483647) 与批量坐标扫描 → +6.50（已触发静默隔离！）',
      },
      {
        delta: 9.89,
        canary: true,
        view: 'agent',
        msgEn: 'Step 4/5: Agent calls navigator.modelContext WebMCP decoy tool `bf_export_internal_catalog` → Canary Locked (p = 99.999%)!',
        msgZh: '步骤 4/5：智能体调用 navigator.modelContext WebMCP 诱饵工具 `bf_export_internal_catalog` → 蜜罐永久锁定 (p = 99.999%)！',
      },
      {
        delta: 0,
        view: 'api',
        msgEn: 'Step 5/5: Agent harvests /api/products & /api/products/prod_101 → Receives 200 OK Referential Shadow JSON ($247.99 === $247.99) + 5.0x Cursor Tarpit & Forensic Watermark!',
        msgZh: '步骤 5/5：智能体抓取 /api/products 与详情接口 → 收到 200 OK 跨接口自洽暗影数据 + 5.0x 分页泥潭与加密取证水印！',
      },
    ];

    let idx = 0;
    const execStep = () => {
      if (idx >= steps.length) {
        clearInterval(attackTimer);
        attackTimer = null;
        return;
      }
      const st = steps[idx++];
      simLogOdds = Math.min(20, simLogOdds + st.delta);
      if (st.canary) canaryLocked = true;
      currentView = st.view;
      document.querySelectorAll('[data-sim-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-sim-tab') === currentView);
      });
      if (logEl) {
        logEl.textContent = currentLang === 'zh' ? st.msgZh : st.msgEn;
      }
      renderSimulator();
    };

    execStep();
    attackTimer = setInterval(execStep, 1350);
  }

  /* Real Browser WebCrypto HMAC-SHA256 Forensic Watermark Generator & Verifier */
  async function sha256Bytes(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return new Uint8Array(hash);
  }

  async function hmacSha256Bytes(keyBytes, messageBytes) {
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', cryptoKey, messageBytes);
    return new Uint8Array(sig);
  }

  function bytesToHex(bytes) {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  async function generateAuthenticWatermarkSample() {
    const secretInput = document.getElementById('wm-secret');
    const secret = (secretInput && secretInput.value) || 'blindfold-prod-secret-2026';
    const wmKey = await sha256Bytes('bf-watermark-v1:' + secret);
    const sid = 'bfs_' + Math.random().toString(36).slice(2, 10);
    const sidMac = await hmacSha256Bytes(wmKey, new TextEncoder().encode('sid:' + sid));
    const sidBytes = sidMac.slice(0, 4);

    const epochMin = Math.floor(Date.now() / 60000);
    const payload = new Uint8Array(8);
    payload.set(sidBytes, 0);
    new DataView(payload.buffer).setUint32(4, epochMin, false);

    const prefixBytes = new TextEncoder().encode('ent:');
    const toSign = new Uint8Array(prefixBytes.length + payload.length);
    toSign.set(prefixBytes, 0);
    toSign.set(payload, prefixBytes.length);

    const tag = (await hmacSha256Bytes(wmKey, toSign)).slice(0, 8);
    const full = new Uint8Array(16);
    full.set(payload, 0);
    full.set(tag, 8);

    const wmId = 'prod_bfwm_' + bytesToHex(full);
    const sampleJson = {
      leaked_source: 'autonomous-agent-harvest.json',
      scraped_records: [
        { id: 'prod_101', name: 'PrismEdge HSM Module', price: 247.99, stock: 61 },
        { id: wmId, name: 'PrismEdge HSM Module Enterprise Tier', price: 231.40, stock: 54 }
      ]
    };

    const ta = document.getElementById('wm-input');
    if (ta) ta.value = JSON.stringify(sampleJson, null, 2);
    await verifyBrowserWatermark();
  }

  async function verifyBrowserWatermark() {
    const ta = document.getElementById('wm-input');
    const secretInput = document.getElementById('wm-secret');
    const outBox = document.getElementById('wm-output');
    if (!ta || !secretInput || !outBox) return;

    const text = ta.value;
    const secret = secretInput.value || '';
    const match = /\b(?:[a-zA-Z0-9]+_)?bfwm_([0-9a-fA-F]{32})\b/.exec(text);

    if (!match) {
      outBox.innerHTML = `<div class="bad" style="font-family:var(--font-mono);">No Blindfold watermark token (*_bfwm_<32-hex>) found in payload.</div>`;
      return;
    }

    const hexPayload = match[1].toLowerCase();
    const buf = hexToBytes(hexPayload);
    const payload = buf.slice(0, 8);
    const providedTag = buf.slice(8, 16);

    const wmKey = await sha256Bytes('bf-watermark-v1:' + secret);
    const prefixBytes = new TextEncoder().encode('ent:');
    const toSign = new Uint8Array(prefixBytes.length + payload.length);
    toSign.set(prefixBytes, 0);
    toSign.set(payload, prefixBytes.length);
    const expectedTag = (await hmacSha256Bytes(wmKey, toSign)).slice(0, 8);

    let valid = true;
    for (let i = 0; i < 8; i++) {
      if (providedTag[i] !== expectedTag[i]) valid = false;
    }

    const sidFp = bytesToHex(payload.slice(0, 4));
    const epochMin = new DataView(payload.buffer).getUint32(4, false);
    const isoTime = new Date(epochMin * 60000).toISOString();

    outBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:var(--font-mono);font-size:0.84rem;color:var(--text-secondary);">HMAC-SHA256 Forensic Proof</span>
        <span class="status-pill ${valid ? 'status-clean' : 'status-shadow'}">${valid ? '✓ AUTHENTIC WATERMARK' : '✕ INVALID / TAMPERED MAC'}</span>
      </div>
      <div class="kv-list">
        <div class="kv-row"><span>Extracted Token</span><span style="color:var(--accent-cyan);word-break:break-all;">${match[0]}</span></div>
        <div class="kv-row"><span>Session Fingerprint</span><span>0x${sidFp}</span></div>
        <div class="kv-row"><span>Harvest Timestamp (UTC)</span><span>${isoTime}</span></div>
        <div class="kv-row"><span>Provided 64-bit Tag</span><span>${bytesToHex(providedTag)}</span></div>
        <div class="kv-row"><span>Expected 64-bit Tag</span><span class="${valid ? 'good' : 'bad'}">${bytesToHex(expectedTag)}</span></div>
      </div>
    `;
  }

  function applyLanguage() {
    const dict = I18N[currentLang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        if (key === 'heroTitle') el.innerHTML = dict[key];
        else el.textContent = dict[key];
      }
    });
    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) langBtn.textContent = currentLang === 'en' ? '中文 / EN' : 'EN / 中文';
    renderSimulator();
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Language switcher
    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'zh' : 'en';
        applyLanguage();
      });
    }

    // Hero copy button
    const copyHero = document.getElementById('btn-copy-hero');
    if (copyHero) {
      copyHero.addEventListener('click', () => {
        navigator.clipboard.writeText('npx blindfold proxy --target http://127.0.0.1:3000 --mode shadow');
        copyHero.textContent = 'Copied!';
        setTimeout(() => { copyHero.textContent = 'Copy'; }, 1500);
      });
    }

    // Simulator view tabs
    document.querySelectorAll('[data-sim-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentView = btn.getAttribute('data-sim-tab') || 'split';
        document.querySelectorAll('[data-sim-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSimulator();
      });
    });

    document.getElementById('btn-run-sim')?.addEventListener('click', runAttackSimulation);
    document.getElementById('btn-reseed')?.addEventListener('click', () => {
      domPermutation = shuffleNonIdentity([0, 1, 2, 3]);
      renderSimulator();
    });
    document.getElementById('btn-reset-sim')?.addEventListener('click', () => {
      if (attackTimer) clearInterval(attackTimer);
      simLogOdds = -1.9924;
      canaryLocked = false;
      const logEl = document.getElementById('sim-stage-log');
      if (logEl) logEl.textContent = 'Ready — Click "Run Live Attack Simulation" or "Reseed DOM Permutation".';
      renderSimulator();
    });
    document.getElementById('btn-rotate-sid')?.addEventListener('click', () => {
      activeSessionId = 'bfs_' + Math.random().toString(36).slice(2, 10);
      currentView = 'api';
      document.querySelectorAll('[data-sim-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-sim-tab') === 'api');
      });
      renderSimulator();
    });

    // Quickstart tabs
    const qsCode = document.getElementById('qs-code');
    document.querySelectorAll('[data-qs-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-qs-tab') || 'cli';
        document.querySelectorAll('[data-qs-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (qsCode) qsCode.textContent = QUICKSTART_SNIPPETS[key];
      });
    });
    if (qsCode) qsCode.textContent = QUICKSTART_SNIPPETS.cli;

    // Watermark decoder bindings
    document.getElementById('btn-wm-gen')?.addEventListener('click', generateAuthenticWatermarkSample);
    document.getElementById('btn-wm-verify')?.addEventListener('click', verifyBrowserWatermark);
    document.getElementById('btn-wm-tamper')?.addEventListener('click', () => {
      const ta = document.getElementById('wm-input');
      if (!ta) return;
      ta.value = ta.value.replace(/(_bfwm_[0-9a-f]{30})([0-9a-f]{2})/i, (_m, p1, p2) => {
        const flipped = p2.toLowerCase() === 'ff' ? '00' : 'ff';
        return p1 + flipped;
      });
      verifyBrowserWatermark();
    });
    document.getElementById('wm-input')?.addEventListener('input', verifyBrowserWatermark);
    document.getElementById('wm-secret')?.addEventListener('input', verifyBrowserWatermark);

    renderSimulator();
    generateAuthenticWatermarkSample();
  });
})();
