<p align="center">
  <img src="./assets/hero-banner.svg" width="100%" alt="Blindfold — 零摩擦视觉-DOM 结构分化与会话一致性暗影视图防御网关"/>
</p>

<div align="center">

<h3>🌐 官方研究主页与交互式实时攻防模拟器：<a href="https://xingchenyd.github.io/blindfold/">https://xingchenyd.github.io/blindfold/</a></h3>

[![CI](https://github.com/xingchenyd/blindfold/actions/workflows/ci.yml/badge.svg)](https://github.com/xingchenyd/blindfold/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/xingchenyd/blindfold/actions/workflows/pages.yml/badge.svg)](https://xingchenyd.github.io/blindfold/)
[![Node.js >= 22](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-10B981?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Runtime Dependencies](https://img.shields.io/badge/Runtime_Dependencies-0-4D6BFE)](./package.json)
[![Test Pass Rate](https://img.shields.io/badge/Tests-26%2F26_Passing-0F172A)](./docs/TEST_REPORT.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B.svg)](./LICENSE)

**[English (README.md)](./README.md)** | **简体中文** · **[系统架构规范](./docs/ARCHITECTURE.md)** · **[测试与对抗审计报告](./docs/TEST_REPORT.md)**

</div>

---

## 1. 核心背景 —— 为什么需要 Blindfold？

Web 自动化对抗已经跨越代际拐点。传统的正则表达式爬虫早已被具备视觉与推理能力的**感知-推理-行动（PRA）自主浏览器 AI 智能体**取代——包括 **`browser-use`**、**Set-of-Marks (SoM) + Playwright/CDP 混合智能体**、**Computer-Use 视觉操作智能体 (CUA)** 以及 **WebMCP (`navigator.modelContext`) 工具收割器**。

面对自主 AI 智能体，传统反爬与 WAF 体系存在三大根本性失效：

1. **验证码（CAPTCHA）与工作量证明（PoW）对真人的惩罚远大于 AI**：2–8 秒的前端 SHA-256 算力等待和拼图弹窗严重拉低真实用户转化率并阻断残障屏幕阅读器用户，而多模态大模型却能高准确率破解视觉验证码。
2. **返回 `403 Forbidden` 等于向智能体提供“被检出信号（Oracle Tip-Off）”**：一旦收到 `403` 或 `429`，智能体调度框架会立刻感知会话暴露，自动轮换住宅代理 IP 与指纹特征重新发起攻击。
3. **静态链接迷宫无法保护动态交互界面与 JSON API**：隐藏的 HTML 静态爬虫链接只能困住无脑追踪 `href` 的传统蜘蛛，一旦智能体直接操作 SaaS 控制台、提交业务表单或调用 `/api/products` 接口便形同虚设。

**Blindfold 构建了非对称欺骗防御架构 —— 对人类用户 100% 零摩擦，对自主 AI 智能体实施“视觉-DOM 分化致盲”与“跨接口自洽暗影投毒”：**

<p align="center">
  <img src="./assets/visual-dom-blueprint.svg" width="100%" alt="图 2：布局安全的视觉-DOM 同构分化与零 403 引用一致性暗影视图流水线"/>
</p>

> **图 2（视觉-DOM 分化与暗影投毒蓝图）**：真实人类与无障碍浏览器看到的是 **100% 像素级完全一致的视觉界面**（`0` 验证码、`0.74 ms` 中位代理开销）与真实 API 数据；而自主 DOM/SoM 智能体读取到的则是每次渲染随机置换的底层 DOM 树、绑定会话的 AES-256-GCM 多态加密表单字段与零占位语义蜜罐——被标记的会话在全程 `200 OK` 无感知状态下切入**跨接口引用一致的暗影 JSON 视图**，并嵌入可数学溯源的 **128 位 HMAC-SHA256 取证水印**。

### 主流方案全景对比（2026）

| 防御系统 | 核心机制 | 人类交互摩擦 | `403`/阻断信号泄露 | 动态交互 UI 与表单保护 | 跨接口自洽 JSON 暗影投毒 | 加密取证数据集水印 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Cloudflare AI Labyrinth** | 隐藏静态 `nofollow` 爬虫链接迷宫 | 零 | 低 | 否（仅限静态爬虫链接） | 否 | 否 |
| **Anubis** | 前端 SHA-256 工作量证明拦截页 | **高**（2–8 秒白屏阻塞） | **有**（算完前完全阻断） | 通过拦截页后无持续保护 | 否 | 否 |
| **Nepenthes** | 马尔可夫链无限静态链接泥潭 | 零 | 低 | 否（仅针对传统蜘蛛） | 否 | 否 |
| **DaxxSec / Labyrinth** | 静态蜜罐路由 + IP 封禁 | 零 | **有**（触发后返回 `403`） | 部分（仅限路由级诱饵） | 否 | 否 |
| **DataDome / 传统企业 WAF** | TLS/JA4 指纹 + 验证码墙 | **中–高**（VPN 易误伤） | **有**（`403` / 弹窗挑战） | 是 | 否（仅阻断，无欺骗投毒） | 否 |
| **Blindfold（本项目）** | **布局安全视觉-DOM 分化 + 五信号 PRA 贝叶斯检测 + 引用一致暗影变异** | **零**（0 验证码，无障碍安全） | **零**（全程 `200 OK` 暗影视图） | **是**（Flex/Grid 置换 + AES-256-GCM 多态表单） | **是**（HMAC 会话种子保证跨接口自洽） | **是**（HMAC-SHA256 实体与游标可验证水印） |

---

## 2. 真实红蓝对抗量化基准评测（`blindfold bench`）

以下所有指标均由内置的**红蓝对抗真实 HTTP 基准引擎**（[`src/bench/benchmark.ts`](./src/bench/benchmark.ts)）在操作系统临时端口（`listen(0)`）上执行 **272 次真实 TCP HTTP 请求**（5 类真实流量画像 × 每类 8 个完整多步会话）实测得出：

<p align="center">
  <img src="./assets/benchmark-chart.svg" width="100%" alt="图 1：5 类真实 HTTP 流量画像下的红蓝对抗基准评测结果"/>
</p>

### 核心实测指标汇总（运行 `npm run bench` 3 秒内本地复现）

| 核心评测指标（272 次真实 TCP HTTP 请求，40 个完整会话） | 实测结果 |
| :--- | :---: |
| **人类视觉-DOM 像素排版还原准确率** | **`100.0%`** |
| **人类与 WAI-ARIA 无障碍用户误判率（False Positive）** | **`0.0%`** |
| **自主 AI 智能体静默隔离检出率** | **`100.0%`** |
| **HTTP `403` 封禁提示泄露率（默认 Shadow 模式）** | **`0.0%`** |
| **被标记智能体抓取核心业务指标扰动投毒率** | **`100.0%`** |
| **加密取证水印验真成功率** | **`100.0%`** |
| **智能体平均请求步数 / Token 预算消耗放大倍数** | **`4.00x`**（`browser-use`/SoM 与 WebMCP 达 **`5.00x`**） |
| **反向代理延迟开销（`p50` / `p99`）** | **`0.74 ms` / `4.58 ms`** |

| 流量画像 | 静默隔离率 | 人类体验 / 智能体数据投毒 | 跨接口引用一致性 | 取证水印验真 | 步数/Token 放大 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. 真实人类浏览器会话**（弧线运动学 + 中文 UTF-8 表单） | `0.0%` | `100.0%` 交互与订单提交正常 | `100.0%` | N/A（真实视图） | `1.00x` |
| **2. 无障碍 / 纯键盘人类会话**（WAI-ARIA `Tab` 焦点遍历） | `0.0%` | `100.0%` 交互与无障碍语义正常 | `100.0%` | N/A（真实视图） | `1.00x` |
| **3. Playwright / DOM 索引抓取器**（`:nth-child` + 蜜罐枚举） | `100.0%` | `100.0%` 业务数值确定性扰动 | `100.0%` | `100.0%` | `2.00x` |
| **4. `browser-use` / SoM PRA 智能体**（`z-index > 2e6` + `2.1s` 推理循环） | `100.0%` | `100.0%` 业务数值确定性扰动 | `100.0%` | `100.0%` | `5.00x` |
| **5. WebMCP 工具发现智能体**（调用 `navigator.modelContext` 诱饵工具） | `100.0%` | `100.0%` 业务数值确定性扰动 | `100.0%` | `100.0%` | `5.00x` |

---

## 3. 核心架构与数学模型

### 3.1 五信号 PRA 贝叶斯序列行为检测引擎（[`src/telemetry/`](./src/telemetry/pra-detector.ts)）

针对每个签名会话 Cookie（`__bf_sid`），Blindfold 从先验概率 $p_0 = 0.12$（$L_0 \approx -1.9924$）出发持续更新对数几率状态 $L_t \in [-10.0, +20.0]$，并通过 Sigmoid 函数映射为后验嫌疑概率 $p_t = (1 + e^{-L_t})^{-1}$：

$$L_t = \text{clip}\!\left(\lambda(\Delta\tau)\cdot L_{t-1} + \ell_{\text{kin}} + \ell_{\text{pra}} + \ell_{\text{dom}} + \ell_{\text{canary}} + \ell_{\text{assistive}},\; -10,\; +20\right)$$

<p align="center">
  <img src="./assets/pra-log-odds-curve.svg" width="100%" alt="图 3：PRA 贝叶斯后验嫌疑概率演化轨迹与施密特触发器双阈值迟滞机制"/>
</p>

> **图 3（后验嫌疑概率演化轨迹）**：双阈值施密特触发器（$\theta_{\text{high}} = 0.78$ 进入隔离，$\theta_{\text{low}} = 0.35$ 解除隔离）彻底消除了临界点抖动。触碰语义蜜罐或 WebMCP 诱饵工具将瞬间注入 $+12.0$ 对数几率并永久锁定隔离；而人类正常的快速双击（`115ms` 间隔，`-0.45 L`）与高阶用户 `Ctrl+K` 快捷键连击（`-0.45 L`）则会平滑拉低嫌疑值，确保零误伤。

### 3.2 布局安全的视觉-DOM 分化与 AES-256-GCM 多态表单（[`src/transform/`](./src/transform/visual-dom-compiler.ts)）

- **严格视觉无损数学证明**：CSS `order` 属性**仅**在 `display: flex | inline-flex | grid | inline-grid` 格式化上下文中生效。因此 Blindfold 绝不打乱任何普通块级流容器（`<article>`、`<p>`、普通 `<div>`）。在经验证的 Flex/Grid 容器上，编译器生成带密钥的非恒等双射排列 $\pi \in S_m$，以 $[e_{\pi(0)}, \dots, e_{\pi(m-1)}]$ 顺序输出 DOM 节点并注入 `.bf-o-<nonce>-<k> { order: \pi(k) !important; }`——浏览器渲染引擎按 `order` 升序排列后精确还原 $[e_0, \dots, e_{m-1}]$，实现**零像素偏移**。
- **上下文感知状态机 HTML 分词器**：将 `<script>`、`<style>`、`<pre>`、`<textarea>`、`<code>` 及注释作为原子原始块处理，保证内联 JS 中的比较运算符（`a < b && c > d`）与模板字面量原封不动。
- **无状态会话绑定 AES-256-GCM 密封**：采用确定性 HMAC-SIV 派生初始向量（完美兼容 HTML 单选框 `radio` / 复选框组共享字段名！），并将 `sessionId` 绑定为 GCM **关联认证数据（AAD）**，在网关入口以 $O(1)$ 内存开销自动解封表单与 JSON 请求体，无损保留中文与 Emoji 等多字节 UTF-8 字符。

### 3.3 请求全生命周期流转图

```mermaid
flowchart TD
    Client["人类浏览器 / 无障碍键盘用户 / 自主 AI 智能体"]
    Session["入口签名 Cookie (__bf_sid) + O(1) 有界 LRU 会话存储"]
    Unseal["AES-256-GCM 多态表单与 JSON 字段自动逆向解封器"]
    Probe["遥测与蜜罐端点 (/__blindfold/*)"]
    PRA["五信号 PRA 贝叶斯序列检测引擎 (对数几率 L_t -> p_t)"]
    App["上游 Web 应用与 JSON API 服务"]
    DOM["布局安全的视觉-DOM 编译器 (Flex/Grid Order + 零占位蜜罐)"]
    Shadow["跨接口引用一致性暗影变异器 + 加密取证水印引擎"]

    Client -->|"HTTP 请求"| Session
    Session -->|"/__blindfold/telemetry, /canary, /webmcp"| Probe
    Probe -->|"对数似然增量"| PRA
    Session -->|"POST/PUT 表单或 JSON"| Unseal
    Unseal -->|"蜜罐字段校验"| PRA
    Unseal -->|"还原原始字段名 (完整保留 UTF-8)"| App
    Session -->|"GET HTML / JSON"| App
    App -->|"text/html"| DOM
    App -->|"application/json"| Shadow
    PRA -.->|"静默隔离状态 (p_t >= 0.78)"| Shadow
    DOM -->|"像素完全一致的已置换 HTML"| Client
    Shadow -->|"真实 JSON (人类) 或自洽暗影 JSON (被标记智能体)"| Client
```

---

## 4. 快速接入与完整使用指南

### 4.1 本地构建与验证

```bash
git clone https://github.com/xingchenyd/blindfold.git
cd blindfold
npm install
npm run build

# 运行全部 26 项单元、真实 HTTP 集成、对抗回归测试以及红蓝基准评测：
npm test
npm run bench
```

### 4.2 独立命令行反向代理模式（`blindfold proxy`）

无需改动上游任何业务代码，即可直接防护任意语言编写的 Web / API 服务（Next.js、FastAPI、Go、Spring、Rails、PHP）：

```bash
npx blindfold proxy \
  --target http://127.0.0.1:3000 \
  --port 8080 \
  --mode shadow \
  --secret "your-32-char-production-master-secret"
```

### 4.3 Express / Connect / Next.js 中间件 SDK 接入

```typescript
import express from 'express';
import { createBlindfoldMiddleware } from 'blindfold';

const app = express();

app.use(
  createBlindfoldMiddleware({
    secret: process.env.BLINDFOLD_SECRET!,
    mode: 'shadow',              // 'shadow'（默认静默暗影）| 'tarpit'（渐进延迟）| 'block'（403 封禁）
    quarantineThreshold: 0.78,
    releaseThreshold: 0.35,
    accessibilitySafeMode: true,
    flexGridClasses: ['catalog-grid', 'action-toolbar'],
  })
);

app.get('/api/products', (_req, res) => {
  // 真实人类获得真实价格；被隔离的 AI 智能体静默收到跨接口自洽的带水印暗影数据
  res.json({
    products: [{ id: 'prod_101', name: 'PrismEdge 硬件安全模块', price: 199.99, stock: 48 }],
  });
});

app.post('/order', (req, res) => {
  // 多态加密字段已在入口自动还原为原始字段名（完美支持中文 UTF-8）
  res.json({ accepted: true, order: req.body });
});

app.listen(3000);
```

### 4.4 外泄数据集加密取证水印溯源（`watermark-verify`）

```bash
node dist/cli.js watermark-verify \
  --input ./suspected-scraped-dataset.json \
  --secret "your-32-char-production-master-secret"
```

### 4.5 核心配置项参考（`BlindfoldOptions`）

| 参数名 | 类型 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- |
| `secret` | `string` | *(必填)* | 主密钥（至少 8 字符），用于签名 Cookie、AES-256-GCM 字段密封、暗影种子与取证水印。 |
| `mode` | `'shadow' \| 'tarpit' \| 'block'` | `'shadow'` | 隔离响应策略：`'shadow'` 零 403 暗影投毒；`'tarpit'` 渐进延迟+暗影；`'block'` 传统 `403` 封禁。 |
| `targetUrl` | `string` | — | 使用 `createBlindfoldProxy` 时的上游源站 URL。 |
| `cookieName` | `string` | `'__bf_sid'` | HMAC-SHA256 签名会话 Cookie 名称。 |
| `maxSessions` | `number` | `10000` | O(1) 有界 LRU 会话库容量上限（防御无 Cookie 洪水内存耗尽攻击）。 |
| `sessionTtlMs` | `number` | `1800000` | 会话空闲过期时长（默认 30 分钟）。 |
| `priorProbability` | `number` | `0.12` | 贝叶斯初始先验嫌疑概率 $p_0 \in (0, 1)$。 |
| `quarantineThreshold` | `number` | `0.78` | 进入暗影隔离的施密特触发器上限阈值 $\theta_{\text{high}}$。 |
| `releaseThreshold` | `number` | `0.35` | 退出隔离的施密特触发器下限阈值 $\theta_{\text{low}}$。 |
| `accessibilitySafeMode` | `boolean` | `true` | 保护 WAI-ARIA 无障碍语义，确保纯键盘与屏幕阅读器用户零误判。 |
| `flexGridClasses` | `string[]` | `[]` | 额外指定允许执行子节点排列的 Flex/Grid CSS 类名列表。 |
| `sealForms` | `boolean` | `true` | 启用表单 `name` 与 `data-testid` 的 AES-256-GCM 多态密封及入口自动解封。 |
| `injectCanaries` | `boolean` | `true` | 注入零视觉占位的语义蜜罐控件与客户端 `navigator.modelContext` WebMCP 诱饵工具。 |
| `enablePaginationTarpit` | `boolean` | `true` | 在暗影 JSON 中注入带水印诱饵实体及边缘拦截的 `next_cursor` 无限分页游标。 |

---

## 5. 对抗自审与边界回归测试矩阵（`26 / 26` 全数通过）

每次构建均运行 `5` 大测试套件（共 `26` 项测试，含 [`tests/regression.test.ts`](./tests/regression.test.ts) 中的 `8` 项极端生产边界回归验证）：

- **`REG-01`**：内联 `<script>`（含 `<`、`>`、`</scripted>`、HTML 模板字面量）与 `<style>` 子选择器（`>`）字节级无损保留。
- **`REG-02`**：透明解码上游 `gzip`、`deflate`、Brotli (`br`)、RFC 9110 多层叠加压缩（`deflate, gzip`）与 `chunked` 流，精确重算 UTF-8 字节 `Content-Length`。
- **`REG-03`**：`15,000` 会话洪水 DoS 下的 O(1) 有界 LRU 淘汰保护 + RFC 6265 子域名 Cookie 投毒覆盖防御。
- **`REG-04`**：基于 `WeakSet` 的循环引用防护、Unix 时间戳/状态码免扰动保护，以及上游 `502` 截断非 JSON 响应的安全透传。
- **`REG-05`**：人类快速双击（`115ms`）与高阶用户 `Ctrl+K` 快捷键爆发输入零误判。
- **`REG-06`**：多字节 UTF-8（`陈星辰 · 反重力安全架构师 🛡️`）无损还原与单选/复选框组的确定性同组密封。
- **`REG-07`**：跨会话 AES-256-GCM 密封表单令牌重放攻击的加密认证拒绝。
- **`REG-08`**：压缩中间件响应及 `'shadow'` / `'tarpit'` / `'block'` 三种防御模式的端到端验证。

---

## 6. 学术与工程引用（Citation）与开源协议

```bibtex
@software{blindfold2026,
  author  = {xingchenyd},
  title   = {Blindfold: Zero-Friction Visual-DOM Structural Divergence and Session-Consistent Shadow-View Middleware},
  year    = {2026},
  url     = {https://github.com/xingchenyd/blindfold},
  version = {1.0.0}
}
```

基于 [MIT License](./LICENSE) 开源发布。
