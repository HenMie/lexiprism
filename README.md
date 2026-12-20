# 言棱 · LexiPrism — 双引擎 AI MBTI 文字判型与荣格八维解析

> **字句即人格**：用双引擎交叉验证取代机械勾选问卷——毫秒级本地心理语言学文风直觉 × 流式大模型荣格八维语义推理，零账号、免登录、IndexedDB 本地档案主权。

## 核心特性

- **引擎 1 · 本地心理语言学与真实 LOSO 句级归因（<120ms）**
  - 24 维心理语言学词类与句式特征提取，支持中英混排且完整保留精确字符偏移（修复空格转句号导致的错位问题）。
  - 采用「长度 × 低熵信息量」动态加权融合多题信号，而非简单均权平均。
  - 真实留一法（Leave-One-Sentence-Out）逐句扰动，可视化每句话对 16 型概率的正向推进与反向拉扯。
- **引擎 2 · SSE 流式 LLM 深度语义与荣格八维推演**
  - 先毫秒级呈现引擎 1 骨架，再实时流式输出荣格八维（主导→劣势 + 阴影四维）与原句举证，告别 60 秒死等轮询。
  - 输出双引擎共识度与表里张力剖析，明确区分表层文风惯性与深层价值取向。
  - 支持报告内上下文流式追问对话（`/api/chat`）。
- **零账号 · 托管 / 自带 Key 自由切换**
  - 无登录墙、无代币付费墙；草稿与历史报告全部保存于浏览器 `IndexedDB`。
  - 支持在 Vercel 环境变量配置默认 OpenAI 兼容接口（带轻量防刷限流），访客也可随时在「双引擎设置」中填入自有 API Key（仅存于浏览器 `localStorage`），无 Key 时自动优雅降级为纯本地引擎 1。
- **完整交互与视觉体验**
  - 「言辞气象场 · Alphabet Storm」视觉世界：Canvas2D 实时风场与水波涟漪物理粒子、CTA 按钮右缘字符消融、提交凝聚旋涡转场，全程遵守 `prefers-reduced-motion`。
  - 支持 5 题极速版 / 10 题深度版哲学简答、102 题五维分类题库、自由原创文风速测、跨时间历史漂移对比、基于报告一键重编与高分辨率 PNG 社媒海报导出。

## 本地运行

- **Windows 一键启动**：直接双击根目录的 `start-dev.bat`。
- **终端运行**：
  ```bash
  npm install
  npm run dev
  ```
  浏览器访问 `http://localhost:3000`。

## Vercel 托管部署

支持 **Vercel 控制台一键导入** 与 **GitHub Actions 自动部署** 两种方式：

### 方式一：GitHub Actions 自动部署（已预置 `.github/workflows/vercel-deploy.yml`）

工作流会在每次推送到 `main` 或发起 PR 时自动执行 `npm run typecheck` 与 `npm run build`；配置好以下 3 个 GitHub Secrets 后，推送 `main` 将自动部署生产环境，PR 将自动部署预览环境，也支持在 Actions 页面手动触发：

1. 在本地或 Vercel 控制台关联项目并获取参数：
   - `VERCEL_TOKEN`：在 Vercel **Account Settings → Tokens** 创建 Personal Access Token。
   - `VERCEL_ORG_ID` 与 `VERCEL_PROJECT_ID`：在项目根目录运行一次 `npx vercel link` 后，从生成的 `.vercel/project.json` 中读取 `orgId` 与 `projectId`。
2. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中添加上述 3 项 Secrets。
3. （可选）在 Vercel **Project Settings → Environment Variables** 中配置服务端默认 LLM 环境变量：
   - `LLM_API_BASE`：OpenAI 兼容接口地址（如 `https://api.deepseek.com/v1` 或中转地址）
   - `LLM_API_KEY`：服务端托管 API Key
   - `LLM_MODEL`：默认推理模型（如 `deepseek-chat`、`gpt-4o-mini`、`gemini-2.5-flash`）
   - 限流阈值（均可选，基于 Vercel Runtime Cache 跨实例共享，仅约束服务端默认 Key，访客自备 Key 不受限）：
     - 单 IP 10 分钟：`RATE_LIMIT_MAX_REQUESTS`（报告默认 `5`）、`RATE_LIMIT_CHAT_MAX_REQUESTS`（追问默认 `15`）、`RATE_LIMIT_WINDOW_MS`（默认 `600000`）
     - 全站全局：`RATE_LIMIT_GLOBAL_ANALYZE_10M`（默认 `30`）、`RATE_LIMIT_GLOBAL_ANALYZE_1H`（默认 `120`）、`RATE_LIMIT_GLOBAL_CHAT_10M`（默认 `80`）、`RATE_LIMIT_GLOBAL_CHAT_1H`（默认 `300`）
     - 全站总熔断：`RATE_LIMIT_GLOBAL_LLM_1H`（默认 `360`）、`RATE_LIMIT_GLOBAL_LLM_24H`（默认 `1200`）
   > 若留空，站内仍可完整运行本地文风判型与逐句拆解，访客也可在页面内填入自己的 API Key。

### 方式二：Vercel 控制台直接导入

1. 在 Vercel 中点击 **Add New → Project** 并导入本 GitHub 仓库（框架自动识别为 **Next.js**）。
2. 按需在 **Environment Variables** 中填入上述环境变量（可留空）。
3. 点击 **Deploy** 即可公开访问。
