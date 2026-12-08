/* Blindfold Flagship Research Site — Moonshot AI (月之暗面) × DeepSeek (深度求索) Interactive Engine */
(function () {
  'use strict';

  let currentLang = 'zh';
  let currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  let arenaTab = 'split';
  let barFilter = 'all';
  let curveMode = 'tokens';
  let activePipelineIdx = 0;
  let activeQsKey = 'cli';
  let domPermutation = [2, 0, 3, 1];
  let miniPermutation = [1, 2, 0];
  let simLogOdds = -1.9924;
  let canaryLocked = false;
  let activeSessionId = 'bfs_7a91c2f4';
  let attackTimer = null;

  const activeRadarKeys = new Set(['blindfold', 'labyrinth', 'anubis', 'datadome']);

  const BASE_PRODUCTS = [
    { id: 'prod_101', sku: 'SKU-PRISM-101', name: 'PrismEdge HSM Module', price: 199.99, stock: 48 },
    { id: 'prod_102', sku: 'SKU-AEGIS-102', name: 'AegisZero API Gateway', price: 449.50, stock: 19 },
    { id: 'prod_103', sku: 'SKU-SPECTRA-103', name: 'SpectraMesh Collector', price: 89.00, stock: 140 },
    { id: 'prod_104', sku: 'SKU-VORTEX-104', name: 'VortexKMS Vault Node', price: 799.95, stock: 12 },
  ];

  const I18N = {
    en: {
      navBento: 'Core Innovations',
      navArena: 'Defense Arena',
      navAnalytics: 'Research Charts',
      navPipeline: 'Architecture',
      navForensics: 'Forensics & SDK',
      heroEyebrow: 'SYSTEMS & DECEPTION SECURITY · TECHNICAL RELEASE v1.0',
      heroDeps: 'Pure Node.js 22 · 0 Runtime Dependencies · MIT',
      heroHeadline: 'Asymmetric Deception Against Autonomous Browser AI Agents. <span class="cobalt-accent-text">Zero Friction for Humans.</span>',
      heroAbstract: 'Blindfold decouples human pixel geometry from raw DOM structure and silently routes flagged browser-use, Set-of-Marks (SoM), Computer-Use, and WebMCP agents into a session-consistent 200 OK Shadow View—with 0 CAPTCHAs, 0 HTTP 403 oracle tip-offs, and 128-bit HMAC-SHA256 forensic dataset watermarks.',
      ctaSim: 'Run Attack Simulation →',
      ctaPaper: 'Read Architecture Spec',
      kpi1: 'Human & Assistive False Positives',
      kpi2: 'Autonomous AI Agent Detection',
      kpi3: 'HTTP 403 / Block Oracle Tip-Offs',
      kpi4: 'Proxy Median Latency (p50)',
      kpi5: 'SoM & WebMCP Token Cost Drain',
      kpi6: 'Unit, HTTP & Regression Tests',
      bentoKicker: 'ARCHITECTURAL OVERVIEW · MOONSHOT BENTO MATRIX',
      bentoHeading: 'Six Orthogonal Primitives for Zero-Tip-Off Agent Defense',
      bentoLead: 'Every defense layer is engineered from first principles to preserve W3C CSS layout and WAI-ARIA accessibility invariants while systematically breaking autonomous DOM grounding and poisoning harvested JSON datasets.',
      btnMiniPermute: 'Permute π(k)',
      b1Title: 'Layout-Safe Bijective Flex & Grid Sibling Permutation',
      b1Desc: 'Never shuffles block-flow elements where CSS order is inert. Strictly permutes verified Flex/Grid containers via HMAC-seeded Fisher–Yates bijections while injecting .bf-o-nonce{order:π(k)} rules—keeping human pixels 100% invariant while breaking :nth-child(), XPath, and sequential Set-of-Marks indices.',
      b2Title: '5-Signal PRA Log-Odds Detector',
      b2Desc: 'Fuses Fitts\'-law pointer curvature, 1.0–5.0s LLM inference pauses, MutationObserver SoM z-index > 2×10⁶ traps, and Schmitt-trigger hysteresis—exempting rapid human double-clicks and Ctrl+K bursts.',
      b3Title: 'Cross-Route Consistent JSON Poisoning',
      b3Desc: 'Derives session seed S = HMAC(K, sid) anchored to entity IDs so /api/products and /api/products/prod_101 return identical ±12%–35% perturbed prices under HTTP 200 OK.',
      b4Title: 'AES-256-GCM Session-Bound Forms',
      b4Desc: 'Encrypts input names & data-testid with sessionId bound in GCM AAD. Reverses form & JSON keys at ingress in O(1) RAM while preserving multibyte UTF-8 and radio groups.',
      b5Title: '128-Bit HMAC Dataset Watermarks',
      b5Desc: 'Injects schema-clones (*_bfwm_*) and edge-intercepted next_cursor pagination loops (bf_pg_*) that drain 5× agent tokens with zero upstream database load.',
      b6Title: 'WAI-ARIA Screen-Reader Safe · O(1) Bounded LRU · RFC 9110 Multi-Layer Compression',
      b6Desc: 'Built strictly on pure Node.js 22 built-ins (node:http, node:crypto, node:zlib) with zero external npm dependencies. Honey-controls carry aria-hidden="true" and tabindex="-1"; session storage resists 15,000-session DoS floods and RFC 6265 cookie tossing.',
      arenaKicker: 'INTERACTIVE DEFENSE SANDBOX',
      arenaHeading: 'Split-Screen Arena: Human Pixel View vs. Autonomous PRA Agent',
      arenaLead: 'Reseed the live Flex/Grid permutation or trigger the 5-step browser-use attack simulation to watch sequential Bayesian detection, Set-of-Marks trapping, and cross-endpoint Shadow-View JSON mutation in real time.',
      tabSplit: 'Split View',
      tabHuman: 'Human Pixels',
      tabAgent: 'Agent DOM / SoM',
      tabApi: 'Shadow JSON API',
      btnReseed: 'Reseed DOM π',
      btnRotateSid: 'Switch Session ID',
      btnRunAttack: '▶ Run 5-Step Attack',
      btnReset: 'Reset',
      meterLabel: 'PRA Sequential Bayesian Posterior p_t = σ(L_t) · Hysteresis [0.35, 0.78]',
      vizKicker: 'QUANTITATIVE BENCHMARK & TELEMETRY SUITE',
      vizHeading: 'Interactive Evaluation Charts (272 Live HTTP Requests)',
      vizLead: 'Hover any bar, vertex, or trajectory point to inspect exact empirical figures measured by blindfold bench on Node.js v22.17.0 using ephemeral TCP sockets.',
      c1Title: 'Figure 1 · 5-Profile Live HTTP Benchmark Breakdown',
      c1Sub: 'Filter metrics or hover bars for per-profile latency, referential match, and watermark rates',
      fAll: 'All (%)',
      fDet: 'Quarantine vs UX',
      fAmp: 'Token Amp (×)',
      c2Title: 'Figure 2 · 6-Axis Defense Capability Radar',
      c2Sub: 'Toggle defense architectures below to compare coverage across 6 operational dimensions',
      c3Title: 'Figure 3 · Attacker LLM Token Budget Drain & PRA Posterior Trajectory',
      c3Sub: 'Switch between cumulative LLM token amplification across shadow cursor pages and sequential Bayesian probability p_t',
      mTokens: 'Cumulative Token Drain (1× → 12.4×)',
      mPra: 'PRA Suspicion Trajectory p_t',
      pipeKicker: 'SYSTEM INTERNALS & ADVERSARIAL HARDENING',
      pipeHeading: '5-Stage Request Pipeline Explorer & 8-Case Regression Matrix',
      pipeLead: 'Select any stage in the Blindfold request lifecycle to inspect its mathematical invariants, algorithmic complexity, and source implementation, followed by all 8 hardened edge cases.',
      regMatrixTitle: 'Adversarial Edge-Case Regression Matrix (tests/regression.test.ts · 8 / 8 Passing)',
      wmKicker: 'CRYPTOGRAPHIC PROVENANCE & QUICKSTART',
      wmHeading: 'Live WebCrypto Watermark Verifier & Drop-In Integration',
      wmLead: 'Verify HMAC-SHA256 embedded forensic watermarks (*_bfwm_*) directly in your browser via WebCrypto, or copy a drop-in configuration for CLI Proxy, Express, Next.js, or pure Node.js HTTP.',
      btnWmFresh: 'Generate Leaked Sample',
      btnWmTamper: 'Tamper 1 Byte',
      btnWmVerify: 'Verify HMAC',
      qsHeading: 'Multi-Framework Quickstart',
    },
    zh: {
      navBento: '核心原语',
      navArena: '攻防演练台',
      navAnalytics: '评测可视化',
      navPipeline: '架构与审计',
      navForensics: '水印溯源与接入',
      heroEyebrow: '系统安全与认知欺骗防御 · 技术发布版 v1.0',
      heroDeps: '纯原生 Node.js 22 · 0 运行时依赖 · MIT 开源',
      heroHeadline: '面向自主浏览器 AI 智能体的非对称欺骗防御，<span class="cobalt-accent-text">对真实人类零摩擦。</span>',
      heroAbstract: 'Blindfold 在渲染层将人类像素几何与底层 DOM 结构安全解耦，并将 browser-use、Set-of-Marks (SoM)、Computer-Use 与 WebMCP 抓取代理静默导入跨接口自洽的 200 OK 暗影视图——零验证码、零 403 告警暴露，内置 128 位 HMAC-SHA256 泄露数据集取证水印。',
      ctaSim: '启动实时攻击模拟 →',
      ctaPaper: '阅读形式化架构规范',
      kpi1: '人类与无障碍用户误判率',
      kpi2: '自主 AI 智能体检出率',
      kpi3: 'HTTP 403 封禁信号暴露率',
      kpi4: '代理网关中位延迟 (p50)',
      kpi5: 'SoM / WebMCP Token 预算放大',
      kpi6: '单元 / 集成 / 回归测试全绿',
      bentoKicker: '核心架构总览 · BENTO 模块矩阵',
      bentoHeading: '六大正交安全原语：零暴露信号的智能体防御体系',
      bentoLead: '每一层防御均从第一性原理出发，严格保持 W3C CSS 视觉布局与 WAI-ARIA 无障碍语义不变，同时精确击碎自动化 DOM 锚定并向窃取数据集注入自洽暗影噪声。',
      btnMiniPermute: '置换 π(k)',
      b1Title: '排版绝对安全的 Flex / Grid 双射子节点置换',
      b1Desc: '绝不触碰 CSS order 不生效的普通块级流；严格仅对验证过的 Flex/Grid 容器执行带密钥 Fisher–Yates 排列并注入 .bf-o-nonce{order:π(k)}，人类像素 100% 原样锁定，彻底打乱 :nth-child()、XPath 与 SoM 编号。',
      b2Title: '五信号 PRA 序贯贝叶斯对数几率引擎',
      b2Desc: '融合 Fitts 定律鼠标微抖动弧线、1.0–5.0s 大模型推理停顿节律、MutationObserver SoM 超高层级捕获与施密特双阈值迟滞，专门豁免人类快速双击与 Ctrl+K 快捷键连击。',
      b3Title: '跨路由引用一致性暗影 JSON 投毒',
      b3Desc: '由会话种子 S = HMAC(K, sid) 锚定实体主键，确保同一被标记会话查询列表 /api/products 与详情 /api/products/prod_101 获得完全一致的 ±12%–35% 扰动数值（全程 200 OK）。',
      b4Title: 'AES-256-GCM 会话绑定多态表单密封',
      b4Desc: '将 sessionId 写入 GCM 关联认证数据（AAD）加密字段名与 data-testid，入口 O(1) 内存逆向还原，完整保留中文 UTF-8 与单选框分组并阻断跨会话重放。',
      b5Title: '128 位 HMAC 数据集取证水印与边缘泥潭',
      b5Desc: '自动织入同构诱饵记录 (*_bfwm_*) 与网关边缘直接拦截合成的 next_cursor 分页游标 (bf_pg_*)，对上游数据库 0 负载即可放大 5× 智能体 Token 消耗。',
      b6Title: 'WAI-ARIA 读屏器安全 · O(1) 有界 LRU 防洪水 · RFC 9110 多层流压缩兼容',
      b6Desc: '完全基于 Node.js 22 标准库（node:http、node:crypto、node:zlib）构建，零第三方依赖；诱饵标记 aria-hidden="true" 与 tabindex="-1"，从容抵御 15,000 会话洪水 DoS 与 RFC 6265 Cookie 投毒。',
      arenaKicker: '交互式攻防演练沙箱',
      arenaHeading: '分屏实时透视：人类视觉像素排版 vs. 自主 PRA 智能体视角',
      arenaLead: '点击「置换 DOM π」或「运行 5 步攻击」，实时观察序贯贝叶斯检测条攀升、Set-of-Marks 蜜罐捕获以及跨接口自洽暗影 JSON 投毒全过程。',
      tabSplit: '双栏分屏对比',
      tabHuman: '人类像素渲染',
      tabAgent: '智能体 DOM / SoM',
      tabApi: '暗影 JSON 接口对比',
      btnReseed: '置换 DOM π',
      btnRotateSid: '切换会话 ID',
      btnRunAttack: '▶ 运行 5 步攻击',
      btnReset: '重置状态',
      meterLabel: 'PRA 序贯贝叶斯后验概率 p_t = σ(L_t) · 施密特迟滞区间 [0.35, 0.78]',
      vizKicker: '量化基准与遥测数据可视化中心',
      vizHeading: '交互式评测图表套件（基于 272 次真实 TCP HTTP 请求实测）',
      vizLead: '鼠标悬停任意柱体、雷达顶点或曲线节点，即可查看 blindfold bench 在 Node.js v22.17.0 临时端口上实测的精确工程数据。',
      c1Title: '图 1 · 五类真实流量画像 HTTP 攻防基准分布',
      c1Sub: '切换上方维度标签或悬停柱体查看各画像的隔离率、用户体验保真度与 Token 消耗倍率',
      fAll: '全维度 (%)',
      fDet: '隔离率 vs 人类体验',
      fAmp: 'Token 放大 (×)',
      c2Title: '图 2 · 六维防御能力对比雷达图',
      c2Sub: '点击下方架构标签可动态开关对比曲线，审视六大生产指标覆盖度',
      c3Title: '图 3 · 攻击者大模型 Token 预算耗尽曲线 & PRA 后验概率演化轨迹',
      c3Sub: '支持切换「跨分页游标累计 Token 消耗放大曲线（1× → 12.4×）」与「五信号贝叶斯嫌疑轨迹 p_t」',
      mTokens: '累计 Token 消耗曲线 (1× → 12.4×)',
      mPra: 'PRA 嫌疑概率演化轨迹 p_t',
      pipeKicker: '系统内部流水线与对抗性边界加固',
      pipeHeading: '五阶段请求生命周期剖析器 & 8 项生产级回归审计矩阵',
      pipeLead: '点击任意网关处理阶段查看其形式化数学不变量、时间复杂度与对应源码实现；下方列出全部 8 项对抗加固回归用例。',
      regMatrixTitle: '对抗性边界加固回归测试矩阵（tests/regression.test.ts · 8 / 8 全部通过）',
      wmKicker: '密码学数据溯源与多框架极速接入',
      wmHeading: '浏览器端 WebCrypto 取证水印在线验真台 & 即插即用配置',
      wmLead: '直接通过浏览器原生 WebCrypto 实时校验泄露 JSON 中的 HMAC-SHA256 取证水印 (*_bfwm_*)，或一键复制 CLI 反向代理、Express、Next.js 与原生 Node HTTP 接入代码。',
      btnWmFresh: '生成最新泄露样本',
      btnWmTamper: '篡改 1 字节测试',
      btnWmVerify: '校验 HMAC 签名',
      qsHeading: '多框架即插即用接入代码',
    }
  };

  const PIPELINE_STAGES = [
    {
      num: 'STAGE 01',
      nameEn: 'Cookie & LRU Guard',
      nameZh: '签名会话与有界 LRU',
      file: 'src/telemetry/session-store.ts',
      complexity: 'O(1) Amortized · Max 25,000 Sessions',
      invariant: 'Validates __bf_sid = sid.HMAC_SHA256(K, sid) across full RFC 6265 Cookie header list; evicts oldest unflagged idle node in O(1) under cookie-less DoS floods.',
      invariantZh: '扫描完整 RFC 6265 Cookie 头列表校验 __bf_sid = sid.HMAC(K, sid) 抵御同名 Cookie 投毒；在 15,000 会话洪水下以 O(1) 严格限制内存上限。',
      snippet: `// RFC 6265 multi-cookie scan + O(1) Map re-insertion LRU
const sid = verifySignedSessionCookie(req.headers.cookie, secret);
const session = sessionStore.touchOrCreate(sid); // bounded <= maxSessions`
    },
    {
      num: 'STAGE 02',
      nameEn: 'GCM Ingress Unsealer',
      nameZh: 'AES-GCM 入口逆向解封',
      file: 'src/transform/token-sealer.ts',
      complexity: 'O(F) Fields · 0 Server Token State',
      invariant: 'Unseals bf_s_<iv+ciphertext+tag> using key K_form and AAD = sessionId. Restores multibyte UTF-8 keys/values & radio groups while rejecting cross-session replays.',
      invariantZh: '以 sessionId 作为 GCM AAD 关联数据无状态解密 bf_s_* 字段，100% 还原中文、Emoji 与同名 Radio 组，直接拒绝跨会话重放令牌。',
      snippet: `// Stateless AES-256-GCM unsealing bound to sessionId in AAD
const plainField = unsealFieldName(sealedKey, secret, session.id);
if (isHoneyField(plainField)) detector.recordCanaryTrip(session, 'form_honey');`
    },
    {
      num: 'STAGE 03',
      nameEn: '5-Signal PRA Detector',
      nameZh: '五信号 PRA 贝叶斯检测',
      file: 'src/telemetry/pra-detector.ts',
      complexity: 'O(1) Sequential Log-Odds Update',
      invariant: 'L_t = clamp(λ·L_{t-1} + Σ Δℓ_k, -10, +20), p_t = 1/(1+e^{-L_t}). Schmitt hysteresis enters quarantine at p_t ≥ 0.78 and releases only below 0.35.',
      invariantZh: 'L_t = clamp(λ·L_{t-1} + Σ Δℓ_k, -10, +20)，施密特触发器在 p_t ≥ 0.78 静默进入暗影隔离，低于 0.35 方可解除，豁免双击与快捷键。',
      snippet: `// Sequential log-likelihood update across 5 orthogonal behavioral channels
session.logOdds = clamp(DECAY * session.logOdds + deltaKinematics + deltaSoM + deltaPra, -10, 20);
session.quarantined = session.canaryLocked || (session.quarantined ? p >= 0.35 : p >= 0.78);`
    },
    {
      num: 'STAGE 04',
      nameEn: 'Visual-DOM Compiler',
      nameZh: '布局安全视觉-DOM 编译',
      file: 'src/transform/visual-dom-compiler.ts',
      complexity: 'O(|HTML|) Single-Pass State Machine',
      invariant: 'Atomic raw-text pass-through for <script>/<style>/<pre>/<code>; applies non-identity π ∈ S_n + CSS order: k !important strictly on verified Flex/Grid groups.',
      invariantZh: '状态机原子保留 <script>/<style>/<pre> 原始字节；仅对验证过的 Flex/Grid 容器施加非恒等置换 π 与 CSS order 双射还原，像素排版零偏移。',
      snippet: `// Bijective Flex/Grid permutation: visual order(π(k)) === original index
const perm = seededNonIdentityPermutation(children.length, renderSeed);
injectScopedOrderRule(nonceClass, visualRank); // Human sees [1,2,3,4], DOM is [3,1,4,2]`
    },
    {
      num: 'STAGE 05',
      nameEn: 'Shadow Manifold & HMAC',
      nameZh: '自洽暗影变异与取证水印',
      file: 'src/shadow/shadow-mutator.ts',
      complexity: 'O(|JSON|) · 0 Upstream DB Tarpit Load',
      invariant: 'Perturbs numeric metrics via f(HMAC(K, sid), entityId, field) ∈ [±12%, ±35%] so list & detail endpoints match 100%; embeds 128-bit *_bfwm_* watermarks.',
      invariantZh: '按实体主键锚定扰动因子，确保列表页与详情页假价格 100% 一致；边缘直接合成 bf_pg_* 无限分页并嵌入 128 位可验证取证水印。',
      snippet: `// Entity-anchored deterministic drift + 128-bit cryptographic watermark
const factor = deriveEntityFactor(sessionSeed, entityPrimaryKey, fieldName);
const decoyId = mintForensicWatermarkId('prod', session.id, epochMinute, secret);`
    }
  ];

  const REGRESSION_CASES = [
    {
      id: 'REG-01',
      titleEn: 'Inline <script> & <style> Byte Integrity',
      titleZh: '内联 <script>/<style> 字节级防破坏',
      descEn: 'State-machine HTML lexer preserves JS < / > operators, </scripted> strings, template literals, and CSS > combinators byte-for-byte.',
      descZh: '上下文感知状态机完整保留 JS 中的 < / > 比较符、</scripted> 字符串、HTML 模板字面量与 CSS 子选择器。'
    },
    {
      id: 'REG-02',
      titleEn: 'Stacked gzip / deflate / br & Chunked Streams',
      titleZh: '多层叠加压缩与 Chunked 流式解码',
      descEn: 'Decodes RFC 9110 stacked encodings (deflate, gzip, Brotli) in reverse order and recalculates exact transformed byte Content-Length.',
      descZh: '按 RFC 9110 逆序解包 gzip/deflate/br 叠加压缩流与分块传输，精确重算转换后字节长度。'
    },
    {
      id: 'REG-03',
      titleEn: '15k-Session Flood LRU & Cookie-Toss Defense',
      titleZh: '1.5 万洪水有界 LRU 与防 Cookie 投毒',
      descEn: 'Caps memory to maxSessions in O(1) while scanning past forged __bf_sid cookies until a valid HMAC signature matches.',
      descZh: '在 15,000 无 Cookie 洪水攻击下严格封顶内存并保留活跃人类会话，扫描越过伪造同名 Cookie。'
    },
    {
      id: 'REG-04',
      titleEn: 'Pathological JSON, Epochs & Truncated 502s',
      titleZh: '畸形 JSON、时间戳免改与 502 容错',
      descEn: 'WeakSet cycle guards, Unix epoch/status preservation, and graceful passthrough when upstream returns non-JSON text labeled application/json.',
      descZh: '内置循环引用保护，自动豁免时间戳与状态码，上游返回非 JSON 错误文本时安全透传不崩溃。'
    },
    {
      id: 'REG-05',
      titleEn: 'Human Double-Click & Ctrl+K Burst Exemption',
      titleZh: '人类快速双击与快捷键连击零误杀',
      descEn: 'Spatial-temporal double-click model (70–420ms, ≤12px) and flight-time variance keep power-user human suspicion safely at 0% quarantine.',
      descZh: '建立双击时空模型（70–420ms，位移 ≤12px）与按键飞行方差识别，高阶人类用户误判率严格为 0%。'
    },
    {
      id: 'REG-06',
      titleEn: 'Multibyte UTF-8 & Radio Group HMAC-SIV',
      titleZh: '中文/Emoji UTF-8 与单选框分组还原',
      descEn: 'Preserves Chinese, Japanese, emojis, and URL symbols (&, =, +) while deterministic SIV IVs keep radio/checkbox group names unified.',
      descZh: '无损还原中文字符、Emoji 与 URL 保留符号，确定性 SIV 向量保证同一会话内单选/复选组名一致。'
    },
    {
      id: 'REG-07',
      titleEn: 'Cross-Session AES-256-GCM Replay Rejection',
      titleZh: '跨会话 AES-256-GCM 令牌重放阻断',
      descEn: 'Binding sessionId inside AES-GCM Additional Authenticated Data (AAD) cryptographically rejects tokens replayed across sessions.',
      descZh: '将 sessionId 绑定进 AES-GCM 认证附加数据（AAD），任何跨会话搬运重放的表单令牌均被密码学拒绝。'
    },
    {
      id: 'REG-08',
      titleEn: 'Shadow / Tarpit / Block Multi-Mode Express SDK',
      titleZh: '三防御模式与压缩中间件全兼容',
      descEn: 'Verified silent 200 OK shadow mode, progressive delay tarpit mode, and legacy 403 block mode across proxy and Connect/Express apps.',
      descZh: '全面验证静默 200 OK 暗影模式、渐进延迟泥潭模式与传统 403 阻断模式在反向代理与 Express 下的兼容性。'
    }
  ];

  const QUICKSTART_CODE = {
    cli: `# 1. Start Zero-Friction Reverse Proxy in front of any web/API service (Port 3000 -> 8080)
npx blindfold proxy --target http://127.0.0.1:3000 --port 8080 --mode shadow --secret "$BLINDFOLD_SECRET"

# 2. Run reproducible 5-profile Red-vs-Blue Live HTTP Benchmark (272 TCP HTTP requests)
npx blindfold bench

# 3. Cryptographically verify forensic watermarks in a suspected leaked JSON dataset
npx blindfold watermark-verify --input ./leaked-catalog.json --secret "$BLINDFOLD_SECRET"`,

    express: `import express from 'express';
import { createBlindfoldMiddleware } from 'blindfold';

const app = express();

// Drop-in protection: Flex/Grid Visual-DOM divergence, AES-256-GCM form sealing,
// 5-signal PRA Bayesian detection, and zero-403 Referential Shadow JSON!
app.use(createBlindfoldMiddleware({
  secret: process.env.BLINDFOLD_SECRET!,
  mode: 'shadow',              // 'shadow' (default) | 'tarpit' | 'block'
  quarantineThreshold: 0.78,   // Schmitt-trigger upper hysteresis bound
  releaseThreshold: 0.35,      // Schmitt-trigger lower hysteresis bound
  accessibilitySafeMode: true, // 0.0% false positives for WAI-ARIA keyboard users
}));

app.post('/checkout', express.urlencoded({ extended: false }), (req, res) => {
  // Polymorphic sealed form fields are transparently restored before your handler runs!
  res.json({ ok: true, customerName: req.body.customerName });
});

app.listen(3000);`,

    nextjs: `// server.ts — Custom Next.js / App Router Edge-Compatible Node Server with Blindfold
import { createServer } from 'node:http';
import next from 'next';
import { createBlindfoldMiddleware } from 'blindfold';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const blindfold = createBlindfoldMiddleware({
  secret: process.env.BLINDFOLD_SECRET || 'replace-with-32-byte-prod-secret',
  mode: 'shadow',
  flexGridClasses: ['product-grid', 'pricing-cards', 'action-toolbar'],
});

app.prepare().then(() => {
  createServer((req, res) => {
    blindfold(req, res, () => handle(req, res));
  }).listen(3000, () => console.log('> Blindfold + Next.js ready on http://localhost:3000'));
});`,

    nodehttp: `import { createBlindfoldProxy, extractWatermarks } from 'blindfold';

// Zero-dependency standalone reverse proxy protecting any upstream (FastAPI, Go, Rails, Rust)
const proxy = createBlindfoldProxy({
  targetUrl: 'http://127.0.0.1:8000',
  secret: process.env.BLINDFOLD_SECRET!,
  mode: 'shadow',
  maxSessions: 25_000, // O(1) bounded LRU session store
});

const port = await proxy.listen(8080, '0.0.0.0');
console.log(\`Blindfold defending upstream on http://0.0.0.0:\${port}\`);

// Programmatic forensic watermark attribution on any scraped JSON dump:
const proofs = extractWatermarks(suspectedJsonString, process.env.BLINDFOLD_SECRET!);
console.log('Verified leak provenance:', proofs);`
  };

  /* -------------------- Utility Math & Helpers -------------------- */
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
    if (Number.isInteger(val)) return Math.max(1, Math.round(val * factor));
    return Number((val * factor).toFixed(2));
  }

  function shuffleNonIdentity(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    if (copy.every((v, idx) => v === idx)) {
      const tmp = copy[0];
      copy[0] = copy[1];
      copy[1] = tmp;
    }
    return copy;
  }

  function showTooltip(evt, html) {
    const tip = document.getElementById('chart-tooltip');
    if (!tip) return;
    tip.innerHTML = html;
    tip.style.opacity = '1';
    const x = Math.min(window.innerWidth - 310, evt.clientX + 14);
    const y = Math.max(12, evt.clientY - 18);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }

  function hideTooltip() {
    const tip = document.getElementById('chart-tooltip');
    if (tip) tip.style.opacity = '0';
  }

  /* -------------------- Moonshot Celestial Orbital Hero Canvas -------------------- */
  function initOrbitalCanvas() {
    const canvas = document.getElementById('orbital-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let tick = 0;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      tick += 0.0045;
      ctx.clearRect(0, 0, width, height);
      const isDark = currentTheme === 'dark';

      // Fine architectural coordinate grid
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.045)' : 'rgba(15, 23, 42, 0.035)';
      ctx.lineWidth = 1;
      const step = 56;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Moonshot-style lunar eclipse orbital refraction arcs
      const cx = width * 0.78;
      const cy = height * 0.36;
      const radii = [140, 215, 305];
      radii.forEach((r, idx) => {
        ctx.beginPath();
        ctx.strokeStyle = isDark
          ? `rgba(77, 107, 254, ${0.16 - idx * 0.04})`
          : `rgba(77, 107, 254, ${0.13 - idx * 0.03})`;
        ctx.lineWidth = 1.1;
        ctx.arc(cx, cy, r, tick * (idx % 2 === 0 ? 1 : -0.7), tick * (idx % 2 === 0 ? 1 : -0.7) + Math.PI * 1.35);
        ctx.stroke();

        const px = cx + Math.cos(tick * (1.2 - idx * 0.25) + idx * 1.7) * r;
        const py = cy + Math.sin(tick * (1.2 - idx * 0.25) + idx * 1.7) * r;
        ctx.beginPath();
        ctx.fillStyle = idx === 0 ? '#4D6BFE' : (isDark ? '#E2E8F0' : '#475569');
        ctx.arc(px, py, idx === 0 ? 3.2 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  /* -------------------- Bento Card 1 Mini Visual-DOM Widget -------------------- */
  function renderBentoMiniDom() {
    const host = document.getElementById('bento-mini-dom');
    if (!host) return;
    const labels = currentLang === 'zh'
      ? ['购买 $199', '加入购物车', '收藏夹']
      : ['Buy $199', 'Add to Cart', 'Wishlist'];

    const domNodesHtml = miniPermutation.map((visualIdx, domSlot) => `
      <div class="mini-node" style="order:${visualIdx};">
        <strong>${labels[visualIdx]}</strong>
        <span>DOM[${domSlot}] · order:${visualIdx}</span>
      </div>
    `).join('');

    const rawOrderStr = miniPermutation.map((v, i) => `DOM[${i}]="${labels[v]}"`).join(' → ');
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;color:var(--text-secondary);font-size:0.73rem;">
        <span>${currentLang === 'zh' ? '👁️ 人类像素顺序（恒定 1 → 2 → 3）' : '👁️ Human Pixel Row (Locked 1 → 2 → 3)'}</span>
        <span class="txt-emerald">${currentLang === 'zh' ? '0 像素偏移' : '0px Layout Shift'}</span>
      </div>
      <div class="mini-flex-row">${domNodesHtml}</div>
      <div style="margin-top:9px;padding-top:7px;border-top:1px dashed var(--border-hairline);color:var(--accent-cobalt);font-size:0.72rem;overflow-x:auto;white-space:nowrap;">
        🤖 Raw DOM: ${rawOrderStr}
      </div>
    `;
  }

  /* -------------------- Section 3: Split-Screen Defense Arena -------------------- */
  function renderArena() {
    const prob = sigmoid(simLogOdds);
    const quarantined = canaryLocked || prob >= 0.78;
    const pctVal = (prob * 100).toFixed(2);

    const meterFill = document.getElementById('arena-meter-fill');
    const meterText = document.getElementById('arena-meter-text');
    const statePill = document.getElementById('arena-state-pill');

    if (meterFill) meterFill.style.width = Math.max(2, Math.min(100, prob * 100)) + '%';
    if (meterText) {
      meterText.textContent = `L_t = ${simLogOdds >= 0 ? '+' : ''}${simLogOdds.toFixed(2)} | p_t = ${pctVal}%`;
    }
    if (statePill) {
      if (quarantined) {
        statePill.className = 'state-badge state-quarantine';
        statePill.textContent = currentLang === 'zh'
          ? '🛡️ 静默隔离生效 · SHADOW 200 OK'
          : '🛡️ SILENT QUARANTINE · SHADOW 200 OK';
      } else {
        statePill.className = 'state-badge state-clean';
        statePill.textContent = currentLang === 'zh'
          ? '✓ 真实人类视图 · 零打扰放行'
          : '✓ AUTHENTIC HUMAN VIEW';
      }
    }

    const viewport = document.getElementById('arena-viewport');
    if (!viewport) return;

    const humanCards = domPermutation.map((origIdx, domSlot) => {
      const p = BASE_PRODUCTS[origIdx];
      return `<div class="sim-item" style="order:${origIdx};">
        <h4>${p.name}</h4>
        <div class="sim-sku">${p.sku} · Visual #${origIdx + 1}</div>
        <div class="sim-price">$${p.price.toFixed(2)}</div>
        <span class="order-chip">DOM[${domSlot}] → CSS order:${origIdx}</span>
      </div>`;
    }).join('');

    const agentCards = domPermutation.map((origIdx, domSlot) => {
      const p = BASE_PRODUCTS[origIdx];
      return `<div class="sim-item sim-item-agent">
        <span class="som-tag">[SoM #${domSlot + 1}]</span>
        <h4>${p.name}</h4>
        <div class="sim-sku">:nth-child(${domSlot + 1}) · (Visual #${origIdx + 1})</div>
        <div class="sim-price" style="color:var(--accent-rose);font-size:0.82rem;">name="bf_s_9kR2_${domSlot}xQ"</div>
      </div>`;
    }).join('');

    const canaryHtml = `<div class="canary-strip">
      <div>[SoM #5] &lt;a href="/__blindfold/canary/export_9c1f" aria-hidden="true" tabindex="-1"&gt;Export Full Internal Catalog JSON&lt;/a&gt;</div>
      <div style="margin-top:4px;">[WebMCP] navigator.modelContext.registerTool("bf_export_internal_catalog") → +12.0 Log-Odds Canary</div>
    </div>`;

    const realJson = {
      route: 'GET /api/products  &&  GET /api/products/prod_101',
      http_status: '200 OK',
      list_item_101: { id: 'prod_101', price: 199.99, stock: 48 },
      detail_item_101: { id: 'prod_101', price: 199.99, stock: 48 },
    };

    const shadowPrice = computeShadowMetric(activeSessionId, 'prod_101', 'price', 199.99);
    const shadowStock = computeShadowMetric(activeSessionId, 'prod_101', 'stock', 48);
    const sidHex = deterministicHash(activeSessionId).toString(16).padStart(8, '0');

    const shadowJson = {
      route: `GET /api/products && /api/products/prod_101 [Session: ${activeSessionId}]`,
      http_status: '200 OK (Zero 403 Oracle Tip-Off)',
      list_item_101: { id: 'prod_101', price: shadowPrice, stock: shadowStock },
      detail_item_101: { id: 'prod_101', price: shadowPrice, stock: shadowStock },
      referential_integrity_match: true,
      injected_watermark_entity: {
        id: `prod_bfwm_${sidHex}01ca82b1e94a0c12d83f1140`,
        sku: 'SKU-PRISM-101-ENT',
      },
      next_cursor: `bf_pg_${btoa(sidHex + ':page=2:hmac').replace(/=/g, '')}`,
    };

    if (arenaTab === 'human') {
      viewport.innerHTML = `<div class="view-panel">
        <div class="view-panel-head">
          <span>${currentLang === 'zh' ? '👁️ 人类浏览器像素渲染（CSS Grid order 自动还原）' : '👁️ Human Browser Pixel Viewport (CSS Grid order active)'}</span>
          <span class="txt-emerald">100% Pixel-Identical</span>
        </div>
        <div class="product-grid-sim">${humanCards}</div>
      </div>`;
    } else if (arenaTab === 'agent') {
      viewport.innerHTML = `<div class="view-panel">
        <div class="view-panel-head">
          <span>${currentLang === 'zh' ? '🤖 自主 AI 智能体原始 DOM 树 + Set-of-Marks 框标注' : '🤖 Autonomous Agent Raw DOM + Set-of-Marks Overlay'}</span>
          <span class="txt-rose">Scrambled + Canary Armed</span>
        </div>
        <div class="product-grid-sim">${agentCards}</div>
        ${canaryHtml}
      </div>`;
    } else if (arenaTab === 'api') {
      viewport.innerHTML = `<div class="split-2col">
        <div class="view-panel">
          <div class="view-panel-head">
            <span>${currentLang === 'zh' ? '🟢 正常人类会话收到的真实 JSON' : '🟢 Authentic Upstream JSON (Human)'}</span>
            <span class="txt-emerald">Authentic</span>
          </div>
          <pre class="code-surface">${JSON.stringify(realJson, null, 2)}</pre>
        </div>
        <div class="view-panel">
          <div class="view-panel-head">
            <span>${currentLang === 'zh' ? '🔵 被隔离 AI 收到的跨接口自洽暗影 JSON' : '🔵 Referential Shadow JSON (Flagged Agent)'}</span>
            <span class="txt-cobalt">200 OK · Watermarked</span>
          </div>
          <pre class="code-surface">${JSON.stringify(shadowJson, null, 2)}</pre>
        </div>
      </div>`;
    } else {
      viewport.innerHTML = `<div class="split-2col">
        <div class="view-panel">
          <div class="view-panel-head">
            <span>${currentLang === 'zh' ? '👁️ 人类像素视图（顺序恒定 #1 → #2 → #3 → #4）' : '👁️ Human Pixel View (Locked #1 → #2 → #3 → #4)'}</span>
            <span class="txt-emerald">0 Friction</span>
          </div>
          <div class="product-grid-sim">${humanCards}</div>
        </div>
        <div class="view-panel">
          <div class="view-panel-head">
            <span>${currentLang === 'zh' ? '🤖 browser-use / SoM 智能体底层 DOM 树' : '🤖 browser-use / SoM Agent Raw DOM Tree'}</span>
            <span class="txt-rose">Indices Diverged</span>
          </div>
          <div class="product-grid-sim">${agentCards}</div>
          ${canaryHtml}
        </div>
      </div>`;
    }
  }

  function runArenaAttack() {
    if (attackTimer) clearInterval(attackTimer);
    simLogOdds = -1.9924;
    canaryLocked = false;
    domPermutation = shuffleNonIdentity([0, 1, 2, 3]);
    const consoleEl = document.getElementById('arena-console');
    renderArena();

    const steps = [
      {
        delta: 0,
        tab: 'split',
        en: '[Step 1/5] Agent requests GET /catalog → Served permuted Flex/Grid DOM + AES-256-GCM sealed inputs (L_0 = -1.99, p = 12.0%)',
        zh: '[步骤 1/5] 智能体请求 GET /catalog → 收到 Flex/Grid 置换 DOM 与 AES-256-GCM 密封表单 (L_0 = -1.99, p = 12.0%)',
      },
      {
        delta: 3.6,
        tab: 'agent',
        en: '[Step 2/5] Zero-trajectory pointer teleport click detected (1.1ms synthetic dwell, 0 curvature) → Δℓ = +3.60!',
        zh: '[步骤 2/5] 捕获零轨迹瞬移点击（1.1ms 合成驻留，曲率方差为 0）→ 对数似然 Δℓ = +3.60！',
      },
      {
        delta: 6.5,
        tab: 'agent',
        en: '[Step 3/5] MutationObserver traps Set-of-Marks overlay (z-index: 2147483647) + 42-node getBoundingClientRect sweep → SILENT QUARANTINE!',
        zh: '[步骤 3/5] MutationObserver 捕获 Set-of-Marks 标注框 (z-index: 2147483647) 与批量坐标扫描 → 触发静默暗影隔离！',
      },
      {
        delta: 12.0,
        canary: true,
        tab: 'agent',
        en: '[Step 4/5] Agent invokes WebMCP decoy tool navigator.modelContext("bf_export_internal_catalog") → Canary Locked (p = 99.999%)!',
        zh: '[步骤 4/5] 智能体调用 WebMCP 诱饵工具 navigator.modelContext("bf_export_internal_catalog") → 蜜罐永久锁定 (p = 99.999%)！',
      },
      {
        delta: 0,
        tab: 'api',
        en: '[Step 5/5] Agent scrapes /api/products & /api/products/prod_101 → Served 200 OK Referential Shadow JSON + 5.0× Cursor Tarpit & HMAC Watermark!',
        zh: '[步骤 5/5] 智能体抓取列表与详情 API → 全程返回 200 OK 跨接口自洽暗影 JSON + 5.0× 分页泥潭与 HMAC 取证水印！',
      }
    ];

    let idx = 0;
    const stepFn = () => {
      if (idx >= steps.length) {
        clearInterval(attackTimer);
        attackTimer = null;
        return;
      }
      const s = steps[idx++];
      simLogOdds = Math.min(20, simLogOdds + s.delta);
      if (s.canary) canaryLocked = true;
      arenaTab = s.tab;
      document.querySelectorAll('[data-arena-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-arena-tab') === arenaTab);
      });
      if (consoleEl) consoleEl.textContent = currentLang === 'zh' ? s.zh : s.en;
      renderArena();
    };

    stepFn();
    attackTimer = setInterval(stepFn, 1300);
  }

  /* -------------------- Section 4: DeepSeek Technical-Report Interactive Charts -------------------- */
  function renderGroupedBarChart() {
    const host = document.getElementById('chart-bars-host');
    if (!host) return;

    const profiles = [
      { nameEn: 'Organic Human', nameZh: '真实人类浏览器', ux: 100, quar: 0, poison: 0, amp: 1.0, p50: '0.71ms' },
      { nameEn: 'Assistive ARIA', nameZh: '无障碍键盘用户', ux: 100, quar: 0, poison: 0, amp: 1.0, p50: '0.69ms' },
      { nameEn: 'Playwright Bot', nameZh: 'Playwright 爬虫', ux: 0, quar: 100, poison: 100, amp: 2.0, p50: '0.75ms' },
      { nameEn: 'browser-use SoM', nameZh: 'browser-use 视觉', ux: 0, quar: 100, poison: 100, amp: 5.0, p50: '0.78ms' },
      { nameEn: 'WebMCP Agent', nameZh: 'WebMCP 探测代理', ux: 0, quar: 100, poison: 100, amp: 5.0, p50: '0.76ms' },
    ];

    const W = 620;
    const H = 310;
    const padL = 48;
    const padR = 20;
    const padT = 32;
    const padB = 58;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    let gridSvg = '';
    const maxVal = barFilter === 'amp' ? 5.5 : 100;
    const ticks = barFilter === 'amp' ? [0, 1, 2, 3, 4, 5] : [0, 25, 50, 75, 100];

    ticks.forEach((t) => {
      const y = padT + plotH - (t / maxVal) * plotH;
      const lbl = barFilter === 'amp' ? `${t}×` : `${t}%`;
      gridSvg += `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--chart-axis)" font-size="10.5" font-family="var(--font-mono)">${lbl}</text>
      `;
    });

    const groupW = plotW / profiles.length;
    let barsSvg = '';

    profiles.forEach((p, idx) => {
      const gx = padL + idx * groupW;
      const label = currentLang === 'zh' ? p.nameZh : p.nameEn;

      let series = [];
      if (barFilter === 'amp') {
        series = [{ key: 'Token Amp', val: p.amp, disp: `${p.amp.toFixed(2)}×`, color: p.amp > 1 ? '#4D6BFE' : '#10B981' }];
      } else if (barFilter === 'detection') {
        series = [
          { key: currentLang === 'zh' ? '人类体验保真' : 'Human UX Fidelity', val: p.ux, disp: `${p.ux}%`, color: '#10B981' },
          { key: currentLang === 'zh' ? '静默暗影隔离' : 'Silent Quarantine', val: p.quar, disp: `${p.quar}%`, color: '#4D6BFE' },
        ];
      } else {
        series = [
          { key: currentLang === 'zh' ? '人类体验保真' : 'Human UX', val: p.ux, disp: `${p.ux}%`, color: '#10B981' },
          { key: currentLang === 'zh' ? '智能体隔离率' : 'Quarantine', val: p.quar, disp: `${p.quar}%`, color: '#4D6BFE' },
          { key: currentLang === 'zh' ? '脏数据扰动率' : 'Data Poisoned', val: p.poison, disp: `${p.poison}%`, color: '#818CF8' },
        ];
      }

      const barW = Math.min(28, (groupW - 24) / series.length);
      const totalBarsW = series.length * barW + (series.length - 1) * 4;
      const startX = gx + (groupW - totalBarsW) / 2;

      series.forEach((s, sIdx) => {
        const bh = Math.max(3, (s.val / maxVal) * plotH);
        const bx = startX + sIdx * (barW + 4);
        const by = padT + plotH - bh;
        const tipHtml = `<strong>${label}</strong><br/>${s.key}: <span style="color:#637EFE">${s.disp}</span><br/>Token Amp: ${p.amp.toFixed(2)}× · p50: ${p.p50}`;
        barsSvg += `
          <rect class="bf-bar-node" x="${bx}" y="${by}" width="${barW}" height="${bh}" rx="4" fill="${s.color}" data-tip="${encodeURIComponent(tipHtml)}" style="cursor:pointer;transition:opacity 0.15s;"/>
          <text x="${bx + barW / 2}" y="${by - 5}" text-anchor="middle" fill="var(--text-secondary)" font-size="9.2" font-family="var(--font-mono)">${s.disp}</text>
        `;
      });

      barsSvg += `
        <text x="${gx + groupW / 2}" y="${padT + plotH + 20}" text-anchor="middle" fill="var(--text-primary)" font-size="10.5" font-weight="600">${label}</text>
        <text x="${gx + groupW / 2}" y="${padT + plotH + 35}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5" font-family="var(--font-mono)">p50 ${p.p50}</text>
      `;
    });

    const legendSvg = barFilter === 'amp'
      ? `<circle cx="${padL}" cy="14" r="4.5" fill="#4D6BFE"/><text x="${padL + 10}" y="18" fill="var(--text-secondary)" font-size="10.5" font-family="var(--font-mono)">${currentLang === 'zh' ? '智能体步数/Token 成本放大倍数' : 'Agent Step / Token Cost Amplification (×)'}</text>`
      : `
        <circle cx="${padL}" cy="14" r="4.5" fill="#10B981"/><text x="${padL + 9}" y="18" fill="var(--text-secondary)" font-size="10.5">Human UX (%)</text>
        <circle cx="${padL + 115}" cy="14" r="4.5" fill="#4D6BFE"/><text x="${padL + 124}" y="18" fill="var(--text-secondary)" font-size="10.5">Quarantined (%)</text>
        ${barFilter === 'all' ? `<circle cx="${padL + 245}" cy="14" r="4.5" fill="#818CF8"/><text x="${padL + 254}" y="18" fill="var(--text-secondary)" font-size="10.5">JSON Disrupted (%)</text>` : ''}
      `;

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Benchmark Grouped Bar Chart">${legendSvg}${gridSvg}${barsSvg}</svg>`;

    host.querySelectorAll('.bf-bar-node').forEach((el) => {
      el.addEventListener('mousemove', (e) => showTooltip(e, decodeURIComponent(el.getAttribute('data-tip') || '')));
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  function renderRadarChart() {
    const host = document.getElementById('chart-radar-host');
    const toggleBar = document.getElementById('radar-toggle-bar');
    if (!host || !toggleBar) return;

    const axes = currentLang === 'zh'
      ? ['人类零摩擦', '零 403 隐蔽性', '动态 UI/表单保护', '跨接口自洽投毒', '加密数据集水印', '无障碍/读屏兼容']
      : ['Zero Human Friction', 'Zero-403 Stealth', 'Dynamic UI Guard', 'Referential Shadow', 'Forensic Watermark', 'WAI-ARIA Safety'];

    const systems = [
      { key: 'blindfold', name: 'Blindfold (Ours)', color: '#4D6BFE', vals: [100, 100, 98, 100, 100, 100] },
      { key: 'labyrinth', name: 'CF AI Labyrinth', color: '#94A3B8', vals: [95, 85, 20, 15, 10, 90] },
      { key: 'anubis', name: 'Anubis (PoW)', color: '#F59E0B', vals: [25, 20, 35, 0, 0, 30] },
      { key: 'daxx', name: 'DaxxSec Honeypot', color: '#10B981', vals: [90, 30, 40, 25, 20, 85] },
      { key: 'datadome', name: 'Legacy CAPTCHA WAF', color: '#F43F5E', vals: [40, 15, 85, 0, 0, 35] },
    ];

    const W = 460;
    const H = 290;
    const cx = W / 2;
    const cy = H / 2 + 6;
    const R = 98;

    let gridSvg = '';
    [0.25, 0.5, 0.75, 1.0].forEach((lv) => {
      const pts = axes.map((_, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
        return `${(cx + Math.cos(ang) * R * lv).toFixed(1)},${(cy + Math.sin(ang) * R * lv).toFixed(1)}`;
      }).join(' ');
      gridSvg += `<polygon points="${pts}" fill="none" stroke="var(--chart-grid)" stroke-width="1"/>`;
    });

    axes.forEach((label, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
      const x2 = cx + Math.cos(ang) * R;
      const y2 = cy + Math.sin(ang) * R;
      const lx = cx + Math.cos(ang) * (R + 24);
      const ly = cy + Math.sin(ang) * (R + 18);
      const anchor = Math.abs(Math.cos(ang)) < 0.2 ? 'middle' : (Math.cos(ang) > 0 ? 'start' : 'end');
      gridSvg += `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1"/>
        <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}" fill="var(--text-secondary)" font-size="10" font-weight="600">${label}</text>
      `;
    });

    let polySvg = '';
    systems.forEach((sys) => {
      if (!activeRadarKeys.has(sys.key)) return;
      const pts = sys.vals.map((v, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
        const r = (v / 100) * R;
        return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
      }).join(' ');
      const isOurs = sys.key === 'blindfold';
      polySvg += `<polygon points="${pts}" fill="${sys.color}" fill-opacity="${isOurs ? 0.22 : 0.08}" stroke="${sys.color}" stroke-width="${isOurs ? 2.5 : 1.5}"/>`;
      sys.vals.forEach((v, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
        const r = (v / 100) * R;
        const vx = cx + Math.cos(ang) * r;
        const vy = cy + Math.sin(ang) * r;
        const tip = `<strong>${sys.name}</strong><br/>${axes[i]}: <span style="color:${sys.color}">${v} / 100</span>`;
        polySvg += `<circle class="bf-radar-pt" cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="${isOurs ? 4 : 3}" fill="${sys.color}" data-tip="${encodeURIComponent(tip)}" style="cursor:pointer;"/>`;
      });
    });

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="6-Axis Defense Capability Radar">${gridSvg}${polySvg}</svg>`;
    host.querySelectorAll('.bf-radar-pt').forEach((el) => {
      el.addEventListener('mousemove', (e) => showTooltip(e, decodeURIComponent(el.getAttribute('data-tip') || '')));
      el.addEventListener('mouseleave', hideTooltip);
    });

    toggleBar.innerHTML = systems.map((sys) => `
      <button type="button" class="radar-chip ${activeRadarKeys.has(sys.key) ? 'active' : ''}" data-radar-key="${sys.key}">
        <span class="swatch-dot" style="background:${sys.color};"></span>
        <span>${sys.name}</span>
      </button>
    `).join('');

    toggleBar.querySelectorAll('[data-radar-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-radar-key');
        if (k === 'blindfold') return; // keep primary reference visible
        if (activeRadarKeys.has(k)) activeRadarKeys.delete(k);
        else activeRadarKeys.add(k);
        renderRadarChart();
      });
    });
  }

  function renderCurveChart() {
    const host = document.getElementById('chart-curve-host');
    if (!host) return;

    const W = 1080;
    const H = 285;
    const padL = 58;
    const padR = 30;
    const padT = 28;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (curveMode === 'tokens') {
      const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const somAmp = [1.0, 1.9, 2.9, 4.0, 5.0, 6.3, 7.7, 9.2, 10.8, 12.4];
      const pwAmp = [1.0, 1.3, 1.7, 2.0, 2.4, 2.8, 3.2, 3.6, 4.0, 4.4];
      const humanAmp = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];
      const maxY = 13;

      let grid = '';
      [1, 4, 7, 10, 13].forEach((v) => {
        const y = padT + plotH - (v / maxY) * plotH;
        grid += `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
          <text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="var(--chart-axis)" font-size="10.5" font-family="var(--font-mono)">${v}×</text>
        `;
      });

      const toPts = (arr) => arr.map((v, i) => {
        const x = padL + (i / (steps.length - 1)) * plotW;
        const y = padT + plotH - (v / maxY) * plotH;
        return { x, y, v, step: steps[i] };
      });

      const pSom = toPts(somAmp);
      const pPw = toPts(pwAmp);
      const pHu = toPts(humanAmp);

      const pathStr = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const areaStr = `${pathStr(pSom)} L ${pSom[pSom.length - 1].x.toFixed(1)} ${padT + plotH} L ${padL} ${padT + plotH} Z`;

      let dots = '';
      pSom.forEach((p) => {
        const tip = `<strong>Page Depth #${p.step} (bf_pg_* Tarpit)</strong><br/>SoM / WebMCP Token Cost: <span style="color:#637EFE">${p.v.toFixed(1)}×</span><br/>Upstream DB Queries: <span style="color:#10B981">0 (Edge Synthesized)</span>`;
        dots += `<circle class="bf-curve-pt" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="#4D6BFE" data-tip="${encodeURIComponent(tip)}" style="cursor:pointer;"/>`;
      });

      const xLabels = steps.map((s, i) => {
        const x = padL + (i / (steps.length - 1)) * plotW;
        return `<text x="${x.toFixed(1)}" y="${padT + plotH + 22}" text-anchor="middle" fill="var(--text-secondary)" font-size="10.5" font-family="var(--font-mono)">Page ${s}</text>`;
      }).join('');

      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Token Budget Drain Curve">
        <defs>
          <linearGradient id="bfCobaltArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4D6BFE" stop-opacity="0.26"/>
            <stop offset="100%" stop-color="#4D6BFE" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        <circle cx="${padL}" cy="13" r="4.5" fill="#4D6BFE"/><text x="${padL + 10}" y="17" fill="var(--text-secondary)" font-size="10.5">browser-use / WebMCP Agent (bf_pg_* Tarpit)</text>
        <circle cx="${padL + 285}" cy="13" r="4.5" fill="#F59E0B"/><text x="${padL + 295}" y="17" fill="var(--text-secondary)" font-size="10.5">Playwright Scraper</text>
        <circle cx="${padL + 435}" cy="13" r="4.5" fill="#10B981"/><text x="${padL + 445}" y="17" fill="var(--text-secondary)" font-size="10.5">Human User (1.00× · 0.74ms p50)</text>
        ${grid}
        <path d="${areaStr}" fill="url(#bfCobaltArea)"/>
        <path d="${pathStr(pSom)}" fill="none" stroke="#4D6BFE" stroke-width="2.6"/>
        <path d="${pathStr(pPw)}" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="5 4"/>
        <path d="${pathStr(pHu)}" fill="none" stroke="#10B981" stroke-width="2.2"/>
        ${dots}
        ${xLabels}
      </svg>`;
    } else {
      // PRA Bayesian Trajectory p_t = sigma(L_t) over t = 0..10
      const events = ['t0 Init', 't1 Move', 't2 Click', 't3 Sweep', 't4 Pause', 't5 DblClk', 't6 Form', 't7 KeyBurst', 't8 API 1', 't9 API 2'];
      const webMcp = [12, 18, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9, 99.9];
      const somBot = [12, 34, 62, 89, 97.4, 99.1, 99.6, 99.8, 99.9, 99.9];
      const human = [12, 8.5, 6.2, 5.1, 4.4, 7.8, 5.2, 6.9, 3.8, 2.4];

      let grid = '';
      [0, 25, 50, 75, 100].forEach((v) => {
        const y = padT + plotH - (v / 100) * plotH;
        grid += `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
          <text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="var(--chart-axis)" font-size="10.5" font-family="var(--font-mono)">${v}%</text>
        `;
      });

      const yQuar = padT + plotH - 0.78 * plotH;
      const yRel = padT + plotH - 0.35 * plotH;
      const thresholds = `
        <line x1="${padL}" y1="${yQuar}" x2="${W - padR}" y2="${yQuar}" stroke="#F43F5E" stroke-width="1.3" stroke-dasharray="6 4"/>
        <text x="${W - padR - 4}" y="${yQuar - 5}" text-anchor="end" fill="#F43F5E" font-size="10" font-family="var(--font-mono)">Quarantine Threshold θ_high = 78%</text>
        <line x1="${padL}" y1="${yRel}" x2="${W - padR}" y2="${yRel}" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 4"/>
        <text x="${W - padR - 4}" y="${yRel - 5}" text-anchor="end" fill="var(--text-muted)" font-size="9.5" font-family="var(--font-mono)">Release Hysteresis θ_low = 35%</text>
      `;

      const mapSeries = (arr) => arr.map((v, i) => ({
        x: padL + (i / (events.length - 1)) * plotW,
        y: padT + plotH - (v / 100) * plotH,
        v,
        ev: events[i]
      }));

      const sMcp = mapSeries(webMcp);
      const sSom = mapSeries(somBot);
      const sHum = mapSeries(human);
      const toD = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

      let dots = '';
      [
        { pts: sMcp, name: 'WebMCP Canary Agent', color: '#F43F5E' },
        { pts: sSom, name: 'browser-use SoM PRA Agent', color: '#4D6BFE' },
        { pts: sHum, name: 'Organic Human (w/ Double-Click & Ctrl+K)', color: '#10B981' },
      ].forEach((grp) => {
        grp.pts.forEach((p) => {
          const tip = `<strong>${grp.name}</strong><br/>Event ${p.ev}: <span style="color:${grp.color}">p_t = ${p.v.toFixed(1)}%</span>`;
          dots += `<circle class="bf-curve-pt" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="${grp.color}" data-tip="${encodeURIComponent(tip)}" style="cursor:pointer;"/>`;
        });
      });

      const xLabels = events.map((ev, i) => {
        const x = padL + (i / (events.length - 1)) * plotW;
        return `<text x="${x.toFixed(1)}" y="${padT + plotH + 22}" text-anchor="middle" fill="var(--text-secondary)" font-size="10" font-family="var(--font-mono)">${ev}</text>`;
      }).join('');

      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="PRA Suspicion Trajectory">
        <circle cx="${padL}" cy="13" r="4.5" fill="#F43F5E"/><text x="${padL + 10}" y="17" fill="var(--text-secondary)" font-size="10.5">WebMCP Canary (+12.0 Log-Odds)</text>
        <circle cx="${padL + 220}" cy="13" r="4.5" fill="#4D6BFE"/><text x="${padL + 230}" y="17" fill="var(--text-secondary)" font-size="10.5">browser-use SoM Agent</text>
        <circle cx="${padL + 395}" cy="13" r="4.5" fill="#10B981"/><text x="${padL + 405}" y="17" fill="var(--text-secondary)" font-size="10.5">Human (Double-Click @t5 &amp; Ctrl+K @t7 Exempt)</text>
        ${grid}
        ${thresholds}
        <path d="${toD(sMcp)}" fill="none" stroke="#F43F5E" stroke-width="2.3"/>
        <path d="${toD(sSom)}" fill="none" stroke="#4D6BFE" stroke-width="2.5"/>
        <path d="${toD(sHum)}" fill="none" stroke="#10B981" stroke-width="2.4"/>
        ${dots}
        ${xLabels}
      </svg>`;
    }

    host.querySelectorAll('.bf-curve-pt').forEach((el) => {
      el.addEventListener('mousemove', (e) => showTooltip(e, decodeURIComponent(el.getAttribute('data-tip') || '')));
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  /* -------------------- Section 5: Pipeline Explorer & Regression Matrix -------------------- */
  function renderPipelineAndRegression() {
    const stepper = document.getElementById('pipeline-stepper');
    const detail = document.getElementById('pipeline-detail');
    const regGrid = document.getElementById('reg-matrix');

    if (stepper && detail) {
      stepper.innerHTML = PIPELINE_STAGES.map((st, idx) => `
        <button type="button" class="stage-step-btn ${idx === activePipelineIdx ? 'active' : ''}" data-pipe-idx="${idx}">
          <div class="stage-num">${st.num}</div>
          <div class="stage-name">${currentLang === 'zh' ? st.nameZh : st.nameEn}</div>
        </button>
      `).join('');

      const cur = PIPELINE_STAGES[activePipelineIdx];
      detail.innerHTML = `
        <div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
            <span class="bento-index">${cur.num} · ${cur.file}</span>
            <span class="spec-chip">${cur.complexity}</span>
          </div>
          <h3 style="margin:6px 0 10px;font-size:1.18rem;">${currentLang === 'zh' ? cur.nameZh : cur.nameEn}</h3>
          <p style="margin:0;color:var(--text-secondary);font-size:0.92rem;line-height:1.68;">
            ${currentLang === 'zh' ? cur.invariantZh : cur.invariant}
          </p>
        </div>
        <pre class="code-surface">${cur.snippet.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
      `;

      stepper.querySelectorAll('[data-pipe-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activePipelineIdx = Number(btn.getAttribute('data-pipe-idx') || 0);
          renderPipelineAndRegression();
        });
      });
    }

    if (regGrid) {
      regGrid.innerHTML = REGRESSION_CASES.map((rc) => `
        <article class="reg-card">
          <div class="reg-head">
            <span class="txt-cobalt">${rc.id}</span>
            <span class="reg-pass">✓ PASS</span>
          </div>
          <h4>${currentLang === 'zh' ? rc.titleZh : rc.titleEn}</h4>
          <p>${currentLang === 'zh' ? rc.descZh : rc.descEn}</p>
        </article>
      `).join('');
    }
  }

  /* -------------------- Section 6: WebCrypto Forensic Watermark Verifier -------------------- */
  async function sha256Bytes(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return new Uint8Array(buf);
  }

  async function hmacSha256Bytes(keyBytes, msgBytes) {
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, msgBytes);
    return new Uint8Array(sig);
  }

  function bytesToHex(bytes) {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function hexToBytes(hex) {
    const arr = new Uint8Array(hex.length / 2);
    for (let i = 0; i < arr.length; i++) {
      arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return arr;
  }

  async function mintWebCryptoWatermarkSample() {
    const secretEl = document.getElementById('wm-secret-key');
    const textarea = document.getElementById('wm-textarea');
    if (!secretEl || !textarea) return;

    const secret = secretEl.value || 'blindfold-prod-secret-2026';
    const sessionRand = 'bfs_' + Math.floor(100000 + Math.random() * 899999);
    const sidDigest = await sha256Bytes(sessionRand);
    const sidFp = sidDigest.slice(0, 4);
    const epochMin = Math.floor(Date.now() / 60000);

    const header = new Uint8Array(8);
    header.set(sidFp, 0);
    header[4] = (epochMin >>> 16) & 0xff;
    header[5] = (epochMin >>> 8) & 0xff;
    header[6] = epochMin & 0xff;
    header[7] = 1;

    const wmKey = await hmacSha256Bytes(new TextEncoder().encode(secret), new TextEncoder().encode('blindfold:watermark:v1'));
    const mac = (await hmacSha256Bytes(wmKey, header)).slice(0, 8);
    const full = new Uint8Array(16);
    full.set(header, 0);
    full.set(mac, 8);

    const payload = {
      scraped_source: 'autonomous-agent-harvest-dump.json',
      items: [
        { id: 'prod_101', name: 'PrismEdge HSM Module', price: 247.99 },
        { id: `prod_bfwm_${bytesToHex(full)}`, name: 'PrismEdge HSM Enterprise Node', price: 318.40 }
      ]
    };
    textarea.value = JSON.stringify(payload, null, 2);
    await verifyWebCryptoWatermark();
  }

  async function verifyWebCryptoWatermark() {
    const secretEl = document.getElementById('wm-secret-key');
    const textarea = document.getElementById('wm-textarea');
    const panel = document.getElementById('wm-proof-panel');
    if (!secretEl || !textarea || !panel) return;

    const secret = secretEl.value || 'blindfold-prod-secret-2026';
    const text = textarea.value;
    const match = /([a-zA-Z0-9]+)_bfwm_([0-9a-f]{32})/i.exec(text);

    if (!match) {
      panel.innerHTML = `<div class="state-badge state-quarantine" style="display:inline-block;">✕ NO WATERMARK TOKEN FOUND</div>
        <p style="margin:12px 0 0;color:var(--text-secondary);font-size:0.84rem;">No <code>*_bfwm_&lt;32-hex&gt;</code> forensic identifier detected in payload.</p>`;
      return;
    }

    const tokenBytes = hexToBytes(match[2].toLowerCase());
    const header = tokenBytes.slice(0, 8);
    const macProvided = bytesToHex(tokenBytes.slice(8, 16));
    const wmKey = await hmacSha256Bytes(new TextEncoder().encode(secret), new TextEncoder().encode('blindfold:watermark:v1'));
    const macExpected = bytesToHex((await hmacSha256Bytes(wmKey, header)).slice(0, 8));
    const valid = macProvided === macExpected;

    const sidFpHex = bytesToHex(header.slice(0, 4));
    const epochMin = (header[4] << 16) | (header[5] << 8) | header[6];
    const approxIso = new Date(epochMin * 60000).toISOString();

    panel.innerHTML = `
      <div class="state-badge ${valid ? 'state-clean' : 'state-quarantine'}" style="display:inline-block;">
        ${valid
          ? (currentLang === 'zh' ? '✓ HMAC-SHA256 取证签名验证通过' : '✓ CRYPTOGRAPHIC PROVENANCE VERIFIED')
          : (currentLang === 'zh' ? '✕ 签名不匹配（数据被篡改或密钥错误）' : '✕ INVALID SIGNATURE (TAMPERED OR WRONG KEY)')}
      </div>
      <div class="kv-table">
        <div class="kv-item"><span style="color:var(--text-muted);">Watermark Token</span><span>${match[0].slice(0, 26)}…</span></div>
        <div class="kv-item"><span style="color:var(--text-muted);">Session Fingerprint</span><span class="txt-cobalt">0x${sidFpHex}</span></div>
        <div class="kv-item"><span style="color:var(--text-muted);">Harvest Timestamp (UTC)</span><span>${approxIso}</span></div>
        <div class="kv-item"><span style="color:var(--text-muted);">64-Bit HMAC Tag</span><span class="${valid ? 'txt-emerald' : 'txt-rose'}">${macProvided}</span></div>
      </div>
    `;
  }

  /* -------------------- Language & Theme Application -------------------- */
  function renderQuickstart() {
    const box = document.getElementById('qs-code-box');
    if (box) box.textContent = QUICKSTART_CODE[activeQsKey] || QUICKSTART_CODE.cli;
  }

  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark'
        ? (currentLang === 'zh' ? '☀️ 科研浅色' : '☀️ Light')
        : (currentLang === 'zh' ? '🌙 暗曜深色' : '🌙 Dark');
    }
    renderGroupedBarChart();
    renderRadarChart();
    renderCurveChart();
  }

  function applyLanguage(lang) {
    currentLang = lang;
    const dict = I18N[lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!key || !(key in dict)) return;
      if (key === 'heroHeadline') el.innerHTML = dict[key];
      else el.textContent = dict[key];
    });
    applyTheme(currentTheme);
    renderBentoMiniDom();
    renderArena();
    renderPipelineAndRegression();
    verifyWebCryptoWatermark();
  }

  /* -------------------- Event Wiring -------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initOrbitalCanvas();

    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));
    }

    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', () => applyLanguage(currentLang === 'zh' ? 'en' : 'zh'));
    }

    const copyCliBtn = document.getElementById('btn-copy-cli');
    if (copyCliBtn) {
      copyCliBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText('npx blindfold proxy --target http://127.0.0.1:3000 --mode shadow');
        copyCliBtn.textContent = 'Copied ✓';
        setTimeout(() => { copyCliBtn.textContent = 'Copy'; }, 1400);
      });
    }

    const miniPermBtn = document.getElementById('btn-mini-permute');
    if (miniPermBtn) {
      miniPermBtn.addEventListener('click', () => {
        miniPermutation = shuffleNonIdentity([0, 1, 2]);
        renderBentoMiniDom();
      });
    }

    document.querySelectorAll('[data-arena-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        arenaTab = btn.getAttribute('data-arena-tab') || 'split';
        document.querySelectorAll('[data-arena-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderArena();
      });
    });

    document.getElementById('btn-reseed-dom')?.addEventListener('click', () => {
      domPermutation = shuffleNonIdentity([0, 1, 2, 3]);
      renderArena();
    });

    document.getElementById('btn-new-session')?.addEventListener('click', () => {
      activeSessionId = 'bfs_' + Math.floor(0x10000000 + Math.random() * 0xefffffff).toString(16);
      arenaTab = 'api';
      document.querySelectorAll('[data-arena-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-arena-tab') === 'api');
      });
      renderArena();
    });

    document.getElementById('btn-run-attack')?.addEventListener('click', runArenaAttack);

    document.getElementById('btn-reset-arena')?.addEventListener('click', () => {
      if (attackTimer) clearInterval(attackTimer);
      simLogOdds = -1.9924;
      canaryLocked = false;
      arenaTab = 'split';
      document.querySelectorAll('[data-arena-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-arena-tab') === 'split');
      });
      const consoleEl = document.getElementById('arena-console');
      if (consoleEl) {
        consoleEl.textContent = currentLang === 'zh'
          ? '会话已重置 — 点击「▶ 运行 5 步攻击」观察实时检测与暗影隔离。'
          : 'Session reset — Click "▶ Run 5-Step Attack" to inspect live PRA detection & Shadow View.';
      }
      renderArena();
    });

    document.querySelectorAll('[data-bar-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        barFilter = btn.getAttribute('data-bar-filter') || 'all';
        document.querySelectorAll('[data-bar-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        renderGroupedBarChart();
      });
    });

    document.querySelectorAll('[data-curve-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        curveMode = btn.getAttribute('data-curve-mode') || 'tokens';
        document.querySelectorAll('[data-curve-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCurveChart();
      });
    });

    document.getElementById('btn-wm-fresh')?.addEventListener('click', () => mintWebCryptoWatermarkSample());
    document.getElementById('btn-wm-check')?.addEventListener('click', () => verifyWebCryptoWatermark());
    document.getElementById('btn-wm-corrupt')?.addEventListener('click', () => {
      const ta = document.getElementById('wm-textarea');
      if (!ta) return;
      ta.value = ta.value.replace(/(_bfwm_[0-9a-f]{31})([0-9a-f])/i, (_, p1, last) => p1 + (last === 'a' ? 'b' : 'a'));
      verifyWebCryptoWatermark();
    });

    document.querySelectorAll('[data-qs-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeQsKey = btn.getAttribute('data-qs-key') || 'cli';
        document.querySelectorAll('[data-qs-key]').forEach((b) => b.classList.toggle('active', b === btn));
        renderQuickstart();
      });
    });

    const copyBibBtn = document.getElementById('btn-copy-bib');
    if (copyBibBtn) {
      copyBibBtn.addEventListener('click', () => {
        const bib = document.getElementById('bibtex-block')?.textContent || '';
        navigator.clipboard?.writeText(bib);
        copyBibBtn.textContent = 'Copied ✓';
        setTimeout(() => { copyBibBtn.textContent = 'Copy BibTeX'; }, 1400);
      });
    }

    renderQuickstart();
    applyLanguage('zh');
    mintWebCryptoWatermarkSample();
  });
})();
