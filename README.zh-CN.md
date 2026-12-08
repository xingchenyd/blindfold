<div align="center">

# 🛡️ Blindfold

**面向自主浏览器 AI 智能体防御的零摩擦“视觉-DOM 结构分化”与“会话一致性暗影视图（Shadow-View）”安全中间件与反向代理**

<h3>🌐 官方交互式网站与实时 AI 攻防模拟器：<a href="https://xingchenyd.github.io/blindfold/">https://xingchenyd.github.io/blindfold/</a></h3>

[![CI](https://github.com/xingchenyd/blindfold/actions/workflows/ci.yml/badge.svg)](https://github.com/xingchenyd/blindfold/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/xingchenyd/blindfold/actions/workflows/pages.yml/badge.svg)](https://xingchenyd.github.io/blindfold/)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22.0.0-10b981?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-00f0ff)](./package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-8b5cf6.svg)](./LICENSE)

**[English (README.md)](./README.md)** | **简体中文** · **[系统架构规范](./docs/ARCHITECTURE.md)** · **[测试与安全审计报告](./docs/TEST_REPORT.md)**

</div>

---

## 1. Blindfold 是什么？为什么需要它？

当下的自动化抓取与越权操作早已不再依赖脆弱的正则表达式脚本。以 **`browser-use`**、**Computer-Use 视觉操作智能体 (CUA)**、**Set-of-Marks (SoM) + Playwright/CDP 混合智能体**以及 **WebMCP (`navigator.modelContext`) 工具收割器**为代表的自主 AI 智能体，能够直接在真实浏览器中注入交互框标注、批量扫描 DOM 几何坐标并自动化调用业务表单与 JSON API。

传统反爬与机器人防御方案在面对自主 AI 智能体时面临三大致命短板：
1. **验证码（CAPTCHA）与算力工作量证明（PoW）严重伤害真实用户体验**：弹窗拼图和数秒的前端 SHA-256 阻塞等待直接拉低业务转化率并阻碍残障屏幕阅读器用户，而多模态大模型却能轻松识别视觉验证码。
2. **返回 `403 Forbidden` 等于给智能体发送“告警提示（Oracle Tip-Off）”**：一旦收到 `403` 或 `429` 状态码，智能体框架会立刻感知被拦截，随即自动切换住宅代理 IP 与浏览器指纹继续重试。
3. **静态爬虫链接迷宫无法保护动态交互页面与 JSON API**：隐藏的 HTML 静态链接迷宫只能困住无脑爬 `href` 的传统蜘蛛，无法保护电商结算表单、SaaS 控制台或核心 REST JSON 接口。

**Blindfold 采用了截然不同的欺骗防御范式 —— 对人类用户 100% 零摩擦，对 AI 智能体静默致盲与投毒：**
- **对真实人类与无障碍用户（`0` 验证码、`0` 阻塞等待）**：页面视觉像素排版 **100% 原样呈现**，WAI-ARIA 键盘 `Tab` 导航与屏幕阅读器语义完整保留，正常表单提交透明还原。
- **对自主浏览器 AI 智能体（`0` 次 `403` 暴露）**：
  1. **布局安全的视觉-DOM 结构分化**：仅在经验证的 CSS Flex/Grid 交互容器上对子节点进行每次渲染动态排列，同时注入双射 CSS `order` 规则使人类视觉顺序丝毫不变——彻底击碎 `:nth-child()`、固定 XPath 与基于 DOM 顺序的 Set-of-Marks 编号；表单字段与 `data-testid` 则通过绑定会话的 **AES-256-GCM** 动态多态加密，并在网关入口自动逆向解封。
  2. **五信号 PRA（感知-推理-行动）贝叶斯序列检测器**：实时融合指针运动学曲率、大模型 `1.0s–5.0s` 周期性推理停顿、`MutationObserver` 超高 `z-index > 2,000,000` Set-of-Marks 标注注入检测，以及零视觉占位的语义蜜罐与 WebMCP 诱饵工具。
  3. **跨接口引用一致的暗影视图（Shadow-View）与加密取证水印**：被标记的智能体会继续收到 `200 OK`，但价格、库存、营收等核心业务数值会基于会话种子确定性扰动（`±12%–35%`），确保同一会话访问列表 `/api/products` 与详情 `/api/products/prod_101` 拿到的假价格 **100% 自洽**；同时自动注入消耗大模型上下文预算的**无限分页游标（`next_cursor`）**与 **HMAC-SHA256 加密取证水印**，一旦被窃数据外泄即可数学证明泄密源头与抓取时间。

### 与主流方案对比（2026 全景）

| 防御系统 | 核心机制 | 人类交互摩擦 | `403`/封禁提示泄露 | 保护动态 UI 与表单 | 跨接口自洽 JSON 暗影投毒 | 加密取证数据集水印 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Cloudflare AI Labyrinth** | 隐藏静态 `nofollow` 爬虫链接迷宫 | 零 | 低 | 否（仅限静态爬虫链接） | 否 | 否 |
| **Anubis** | 前端 SHA-256 工作量证明拦截页 | **高**（2–8 秒白屏等待） | **有**（算完前完全阻断） | 通过拦截页后无后续保护 | 否 | 否 |
| **Nepenthes** | 马尔可夫链无限静态链接泥潭 | 零 | 低 | 否（仅针对传统蜘蛛） | 否 | 否 |
| **DaxxSec / Labyrinth** | 静态蜜罐路由 + IP 封禁 | 零 | **有**（触发后返回 `403`） | 部分（仅限路由级诱饵） | 否 | 否 |
| **DataDome / 传统企业 WAF** | TLS/JA4 指纹 + 验证码墙 | **中–高**（VPN 易误伤） | **有**（`403` / 验证码拦截） | 是 | 否（仅阻断，无暗影欺骗） | 否 |
| **Blindfold（本项目）** | **视觉-DOM 结构分化 + PRA 贝叶斯检测 + 引用一致性暗影变异** | **零**（0 验证码，无障碍安全） | **零**（全程 `200 OK` 暗影数据） | **是**（Flex/Grid 置换 + AES-256-GCM 多态表单） | **是**（HMAC 会话种子保证跨接口自洽） | **是**（HMAC-SHA256 实体与游标可验证水印） |

---

## 2. 核心工作原理与架构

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

### 四大工程支柱

1. **多信号 PRA 循环贝叶斯序列检测器（[`src/telemetry/`](./src/telemetry/pra-detector.ts)）**：
   - 维护会话对数几率 $L_t \in [-10, +20]$ 并通过 Sigmoid 映射为嫌疑概率 $p_t \in (0, 1)$：
     - *指针运动学*：区分符合 Fitts 定律的人类微抖动弧线轨迹（按压驻留 `45–180ms`）与智能体零轨迹瞬移点击、零抖动直线插值及 `<5ms` 合成点击（同时专门豁免人类快速双击操作！）。
     - *PRA 认知节律*：识别大模型特有的 `1.0s–5.0s` 低方差（$\text{CV} < 0.18$）周期推理停顿 + 瞬间高流速程序化赋值（`>40 字符/秒` 或无按键飞行时间方差），同时对人类高阶快捷键连击（`Ctrl+K`、`Tab`）零误伤。
     - *DOM 几何与 Set-of-Marks (SoM) 探测陷阱*：`MutationObserver` 实时捕获 `z-index > 2,000,000` 悬浮标注框注入与单事件循环批量 `getBoundingClientRect()` 扫描（单 Tick `>25` 个节点）。
     - *零占位语义蜜罐与 WebMCP 诱饵*：注入 `tabindex="-1"`、`aria-hidden="true"` 的隐形诱饵控件与客户端 `navigator.modelContext.registerTool` 诱饵工具，一旦触碰立即累加 `+12.0` 决定性对数几率。
     - *施密特触发器双阈值迟滞与无障碍安全*：采用 `0.78` 进入隔离 / `0.35` 解除隔离双阈值防止抖动，`accessibilitySafeMode` 确保纯键盘及屏幕阅读器用户 **0% 误判**。
2. **布局安全的视觉-DOM 分化编译器（[`src/transform/`](./src/transform/visual-dom-compiler.ts)）**：
   - **绝对排版安全不变量**：绝不打乱 CSS `order` 不生效的普通块级容器（如 `<article>`、`<p>`、普通 `<div>`），仅对经验证的 Flex/Grid 交互组（带有 `data-bf-group="flex|grid"`、行内 `display: flex|grid` 或配置的 `flexGridClasses`）执行带密钥 Fisher-Yates 非恒等排列与 CSS `order` 双射还原。
   - **上下文感知 HTML 词法分析器**：将 `<script>`、`<style>`、`<pre>`、`<textarea>`、`<code>` 作为原子原始块保留，彻底杜绝破坏内联 JS 中的 `<` / `>` 运算符或 HTML 模板字符串。
   - **无状态会话绑定多态表单密封（AES-256-GCM）**：将 `sessionId` 作为 GCM 关联认证数据（AAD）加密表单 `name` 与 `data-testid`，在网关入口自动还原，完整保留中文、Emoji 等多字节 UTF-8 数据并防御跨会话重放。
3. **跨接口引用一致性暗影变异与取证水印（[`src/shadow/`](./src/shadow/shadow-mutator.ts)）**：
   - 基于会话主种子 $S = \text{HMAC-SHA256}(\text{secret}, \text{sessionId})$ 并锚定实体主键（`id`、`sku`、`uuid`、`productId`），确保同一隔离会话查询列表接口与单品详情接口时得到**完全一致的扰动数值**，同时严格保持整数/小数位数、布尔值、`null`、状态码与时间戳格式不变。
   - 在集合中注入带加密取证水印的诱饵记录（`prod_bfwm_<32位十六进制>`）与无限分页游标（`bf_pg_<base64url>`），游标请求由网关边缘直接生成合成页拦截，**对上游数据库产生 0 负载**。
4. **纯原生零依赖反向代理、中间件与红蓝基准套件（[`src/middleware/`](./src/middleware/proxy.ts)、[`src/bench/`](./src/bench/benchmark.ts)）**：
   - 仅使用 Node.js 22 原生内置模块，透明支持上游 `gzip`、`deflate`、Brotli (`br`)、RFC 9110 多层叠加压缩与 `chunked` 流式传输，并内置 O(1) 有界 LRU 会话存储抵御无 Cookie 洪水 DoS 攻击。

---

## 3. 快速上手与完整使用指南

### 3.1 安装与构建

```bash
# 克隆并本地构建（要求 Node.js >= 22.0.0，0 运行时依赖）
git clone https://github.com/xingchenyd/blindfold.git
cd blindfold
npm install
npm run build
```

或在现有 Node.js / TypeScript 项目中直接引入：

```bash
npm install github:xingchenyd/blindfold
```

### 3.2 独立命令行反向代理模式（`blindfold proxy`）

无需修改上游业务代码，即可直接部署在任意 Web / API 服务（FastAPI、Go、Spring、Rails、Next.js 等）前端：

```bash
# 保护运行在 3000 端口的上游应用，在 8080 端口启动 Blindfold 防御网关
npx blindfold proxy \
  --target http://127.0.0.1:3000 \
  --port 8080 \
  --mode shadow \
  --secret "your-32-char-production-master-secret"
```

> **提示**：在前端 HTML 模板中的任意 CSS Flex 或 Grid 列表/导航容器上添加 `data-bf-group="flex"` 或 `data-bf-group="grid"`，即可对该组件开启每次渲染动态 DOM 顺序分化！

### 3.3 Express / Connect 代码级中间件接入

```typescript
import express from 'express';
import { createBlindfoldMiddleware } from 'blindfold';

const app = express();

// 挂载在业务路由之前（自动完成多态表单与 JSON 请求体的逆向解封！）
app.use(
  createBlindfoldMiddleware({
    secret: process.env.BLINDFOLD_SECRET ?? 'replace-with-strong-production-secret',
    mode: 'shadow',              // 'shadow'（默认静默暗影）| 'tarpit'（渐进延迟）| 'block'（403 阻断）
    quarantineThreshold: 0.78,
    releaseThreshold: 0.35,
    accessibilitySafeMode: true,
    flexGridClasses: ['product-grid', 'nav-toolbar'],
  })
);

app.get('/api/products', (_req, res) => {
  // 真实人类获得准确价格；被标记的 AI 智能体静默获得跨接口自洽的暗影价格与取证水印！
  res.json({
    products: [
      { id: 'prod_101', name: 'PrismEdge 硬件安全模块', price: 199.99, stock: 48 },
    ],
  });
});

app.post('/order', (req, res) => {
  // req.body 已自动还原为原始字段名（完美支持中文等 UTF-8 字符）
  res.json({ accepted: true, order: req.body });
});

app.listen(3000);
```

### 3.4 泄露数据集加密取证水印溯源（`watermark-verify`）

当发现外部数据集或竞品平台上出现疑似被 AI 智能体抓取的数据时，可通过主密钥一键验证加密水印真伪，精确提取抓取会话指纹与 UTC 分钟级时间戳：

```bash
node dist/cli.js watermark-verify \
  --input ./suspected-leak.json \
  --secret "your-32-char-production-master-secret"
```

也可以在代码中调用 SDK 验证：

```typescript
import { extractWatermarks } from 'blindfold';

const proofs = extractWatermarks(leakedJsonText, process.env.BLINDFOLD_SECRET!);
console.log(proofs);
// 输出: [{ valid: true, type: 'entity-id', sessionFingerprint: '7a91c2f4', issuedAtMinuteUtc: '...', pageDepth: 0 }]
```

### 3.5 完整配置参数表（`BlindfoldOptions`）

| 参数名 | 类型 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- |
| `secret` | `string` | *(必填)* | 主密钥（至少 8 字符），用于签名 Cookie、AES-256-GCM 字段密封、暗影种子与取证水印。 |
| `mode` | `'shadow' \| 'tarpit' \| 'block'` | `'shadow'` | 隔离响应策略：`'shadow'` 零 403 暗影投毒；`'tarpit'` 渐进延迟+暗影；`'block'` 传统 `403` 封禁。 |
| `targetUrl` | `string` | — | 使用 `createBlindfoldProxy` 时的上游源站地址。 |
| `cookieName` | `string` | `'__bf_sid'` | HMAC-SHA256 签名会话 Cookie 名称。 |
| `maxSessions` | `number` | `10000` | O(1) 有界 LRU 会话库最大容量上限（防御内存耗尽 DoS）。 |
| `sessionTtlMs` | `number` | `1800000` | 会话空闲过期时间（默认 30 分钟）。 |
| `priorProbability` | `number` | `0.12` | 初始先验嫌疑概率 $p_0 \in (0, 1)$。 |
| `quarantineThreshold` | `number` | `0.78` | 进入暗影隔离的施密特触发器上限概率阈值 $\theta_{\text{high}}$。 |
| `releaseThreshold` | `number` | `0.35` | 退出隔离的施密特触发器下限概率阈值 $\theta_{\text{low}}$。 |
| `accessibilitySafeMode` | `boolean` | `true` | 保护 WAI-ARIA 无障碍语义，确保纯键盘与屏幕阅读器用户零误判。 |
| `flexGridClasses` | `string[]` | `[]` | 额外指定允许执行子节点排列的 Flex/Grid CSS 类名列表。 |
| `sealForms` | `boolean` | `true` | 启用表单 `name` 与 `data-testid` 的 AES-256-GCM 多态密封及入口自动解封。 |
| `injectCanaries` | `boolean` | `true` | 注入零视觉占位的语义蜜罐控件与客户端 `navigator.modelContext` WebMCP 诱饵工具。 |
| `enablePaginationTarpit` | `boolean` | `true` | 在暗影 JSON 中注入带水印诱饵实体及消耗上下文预算的 `next_cursor` 分页游标。 |
| `tarpitDelayMs` | `number` | `450` | `mode === 'tarpit'` 时的单次渐进延迟基数（毫秒）。 |
| `controlPrefix` | `string` | `'/__blindfold'` | 内部遥测与蜜罐路由前缀。 |

---

## 4. 真实基准评测与回归测试结果

所有测试与红蓝基准套件均绑定操作系统随机临时端口（`listen(0)`），在本地 5 秒内即可完整复现：

```bash
npm test                 # 运行全部 5 个测试套件（共 26 项单元、集成与回归测试）
npm run test:regression  # 单独运行 8 项极端边界与对抗加固回归测试
npm run bench            # 启动临时上游与 Blindfold 代理，执行 5 类真实 HTTP 流量对抗基准
```

### 红蓝对抗真实 HTTP 基准报告（`node dist/cli.js bench`）

| 核心评测指标（272 次真实 TCP HTTP 请求，40 个完整会话） | 实测结果 |
| :--- | :---: |
| **人类视觉-DOM 像素排版还原准确率** | **`100.0%`** |
| **人类与无障碍键盘用户误判率（False Positive）** | **`0.0%`** |
| **自主 AI 智能体隔离检出率** | **`100.0%`** |
| **HTTP `403` 封禁提示泄露率** | **`0.0%`** |
| **被标记智能体抓取数据失真破坏率** | **`100.0%`** |
| **加密取证水印验真成功率** | **`100.0%`** |
| **智能体平均请求步数 / Token 消耗放大倍数** | **`4.00x`**（`browser-use`/SoM 与 WebMCP 达 **`5.00x`**） |
| **反向代理延迟开销（`p50` / `p99`）** | **`0.74 ms` / `4.58 ms`** |

| 流量画像 | 隔离率 | 人类体验 / 智能体数据投毒 | 跨接口引用一致性 | 取证水印验真 | 步数/成本放大 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. 真实人类浏览器会话** | `0.0%` | `100.0%` 交互与中文表单成功 | `100.0%` | N/A（真实视图） | `1.00x` |
| **2. 无障碍 / 纯键盘人类会话** | `0.0%` | `100.0%` 交互与 ARIA 正常 | `100.0%` | N/A（真实视图） | `1.00x` |
| **3. Playwright / DOM 索引抓取器** | `100.0%` | `100.0%` 业务指标扰动投毒 | `100.0%` | `100.0%` | `2.00x` |
| **4. `browser-use` / SoM PRA 智能体** | `100.0%` | `100.0%` 业务指标扰动投毒 | `100.0%` | `100.0%` | `5.00x` |
| **5. WebMCP 工具发现智能体** | `100.0%` | `100.0%` 业务指标扰动投毒 | `100.0%` | `100.0%` | `5.00x` |

---

## 5. 开源许可证

本项目基于 [MIT License](./LICENSE) 开源发布。
