# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js (App Router) + TypeScript + Tailwind CSS v4 + Motion + Canvas/WebGL shaders, chosen for zero-config Vercel deployment, built-in Serverless/Edge SSE streaming API routes (protecting default LLM credentials while supporting BYOK), and high-craft interactive motion.

## Users

Chinese-speaking MBTI, Jungian cognitive functions, and self-exploration enthusiasts visiting on desktop or mobile—often in quiet, reflective moments—who are tired of rigid multiple-choice personality quizzes and want to understand how their natural writing and worldview reveal their cognitive patterns.

## Product Purpose

Reimagine and surpass `soulstation.club/aimbti` as a zero-login, publicly hostable AI MBTI text-typing and cognitive-analysis web experience. Users answer 10 open-ended philosophical/life questions (with topic-based question swapping and a 5-question quick mode option) or paste an original piece of writing, and receive an immediate, deeply interpretable dual-engine personality reading with sentence-level attribution, Jungian 8-function breakdown, interactive follow-up Q&A, local IndexedDB history/comparison, and shareable visual cards.

## Positioning

Dual-Engine Cross-Validation without login walls or skewed black-box delays:
1. **Engine 1 — Instant Psycholinguistic & Stylometric Classifier**: Runs in milliseconds with zero cold-start skew, extracting 24+ verifiable linguistic fingerprints (pronoun stance, abstraction vs. sensory concreteness, causal logic density, modality/hedging, emotional polarity, lexical diversity, syntactic rhythm) and computing genuine Leave-One-Sentence-Out (LOSO) perturbation attribution for every sentence, while reserving a clean adapter interface for an optional external neural classifier endpoint (`CLASSIFIER_ENDPOINT`).
2. **Engine 2 — Streaming LLM Deep Semantic & Jungian Analyst**: Streams structured semantic reasoning, 4-axis continuous spectrum calibration, Jungian 8-function stack inference (Ni/Ne/Ti/Te/Fi/Fe/Si/Se), exact-span evidence annotations, and a **Dual-Engine Consensus vs. Divergence** reading that exposes the tension between surface writing style ("mask") and deep value reasoning ("core").

## Operating Context

- Deployed publicly on Vercel with zero user-account system, zero coin/paywall friction.
- LLM API access uses Vercel server environment variables (`LLM_API_BASE`, `LLM_API_KEY`, `LLM_MODEL` — OpenAI-compatible such as 9Router, DeepSeek, or Gemini) with lightweight rate limiting as the default, while visitors can optionally override with their own BYOK credentials stored strictly in browser local storage. When no LLM key is configured, Engine 1 runs standalone cleanly with a sample dual-engine showcase report.
- Drafts and past reports persist locally in browser IndexedDB (`localforage` / native IndexedDB wrapper), supporting pause/resume, re-editing with different modes/models, and side-by-side historical drift comparison.
- Fixes key flaws found in the reference site: eliminates 49x N/I training-data skew, replaces equal-weight 10-question averaging with length-and-entropy weighted fusion, preserves English/mixed-language spaces during sentence segmentation, anchors attribution by exact character offsets, upgrades sentence highlighting with directional strength heatmaps, and replaces 1-second polling with live SSE streaming.

## Capabilities and Constraints

- Two input modes: **10-Question Philosophical Q&A** (from a deduplicated, proofread ~130-question curated bank with category tags, quick 5-question option, and per-question swapping) and **Freeform Stylometry** (paste any original passage, 10–3000 chars).
- Instant local Engine 1 results (< 200ms) followed by progressive SSE-streamed Engine 2 semantic analysis; built-in contextual follow-up chat drawer grounded in the current report.
- Client-side high-resolution share poster export (PNG) and stateless shareable summary links.
- No database or authentication dependency required for core Vercel deployment.
- Working brand name proposal: **言棱 · LexiPrism** (provisional; open to user rename).

## Evidence on Hand

- Full technical teardown of `soulstation.club/aimbti` recorded in conversation analysis artifact (`aimbti_analysis.md`), including real metadata distribution (27,423 samples; N=86.30%, I=73.88%, INTP/ESFJ=48.98x), API contracts, and UI/algorithmic defects.
- Synthetic demonstration texts and sample dual-engine reports authored for landing-page live demonstrations must be clearly labeled as synthetic examples (示例文本).

## Product Principles

1. **Instant Intuition, Deep Reasoning**: Never leave users staring at a dead 60-second queue; Engine 1 reveals real stylometric signals immediately while Engine 2 streams depth.
2. **Honest Interpretability over Barnum Flattery**: Show exact sentence-level evidence, directional strength, cognitive-function reasoning, and where the two engines disagree—treat MBTI as a mirror for reflection, not fatalistic fortune-telling.
3. **Calm Craft during Writing, Unforgettable Choreography at Discovery**: Keep the writing chamber focused, responsive, and frictionless; invest signature motion and sensory wonder into the entry mechanism and the moment text transforms into a cognitive portrait.
4. **Zero-Friction Portability**: Works out of the box on Vercel without accounts, databases, or paywalls, and degrades gracefully even with no LLM key configured.
