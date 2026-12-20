# 言棱 · LexiPrism — 双引擎 AI MBTI 文字判型与荣格八维解析

> **字句即人格**：用双引擎交叉验证取代机械勾选问卷——毫秒级本地心理语言学文风直觉 × 流式大模型荣格八维语义推理，零账号、免登录、IndexedDB 本地档案主权。

## 核心特性

- **引擎 1 · 校准心理语言学 × `Qwen3-Embedding-8B` 向量分类头 + 逐句语义归因**
  - 本地毫秒级心理语言学规则引擎（去重中英双语词表、从句级否定/转折作用域、滑动窗口 MATTR、固定分母 LOSO 句级消融）零延迟先出初稿。
  - 在线并发调用 `Qwen3-Embedding-8B`（1024 维 L2 归一化 + 44 KB 静态 Platt 校准 5 轴线性探针），理解零关键词隐式语义、中英混排与语义级逐句归因；若网关无嵌入接口则自动无感回退本地引擎。
  - 采用「长度 × 低熵信息量」动态加权融合多题信号，并独立剥离情绪敏感度（A 笃定 ↔ T 敏感高觉察）辅助轴，避免将压力/内耗误判为 I 或 F。
- **引擎 2 · 真·双盲 SSE 流式 LLM 深度语义与荣格八维推演**
  - 彻底切断引擎 1 先验，执行「先摘原文证据 → 四轴双面行为锚定推演 → 打分定型 → 叙事解读」的防锚定流程，并对引文做原文验真与轴-型自洽校验。
  - 自适应动态门控融合双引擎四轴坐标，统一由融合四轴导出 16 型概率与贝叶斯期望荣格八维，输出真实独立双盲共识度与表里张力剖析。
  - 支持报告内上下文流式追问对话（`/api/chat`）。
- **零账号 · 托管 / 自带 Key 自由切换**
  - 无登录墙、无代币付费墙；草稿与历史报告全部保存于浏览器 `IndexedDB`。
  - 支持在 Vercel 环境变量配置默认 OpenAI 兼容接口（带轻量防刷限流），访客也可随时在「双引擎设置」中填入自有 API Key（仅存于浏览器 `localStorage`），无 Key 时自动优雅降级为纯本地引擎 1。
- **完整交互与视觉体验**
  - 「言辞气象场 · Alphabet Storm」视觉世界：Canvas2D 实时风场与水波涟漪物理粒子、CTA 按钮右缘字符消融、提交凝聚旋涡转场，全程遵守 `prefers-reduced-motion`。
  - 支持 5 题极速版 / 10 题深度版情景思辨简答、109 题五维全轴向标定题库、自由原创文风速测、近中轴 AI 自适应澄清校准、自评三方对照、无状态分享与双人「言棱合盘」、跨时间历史漂移对比、报告内持久化流式追问、一键重编与高分辨率 PNG 社媒海报导出。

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
