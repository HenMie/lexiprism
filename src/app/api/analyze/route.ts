import { NextRequest } from "next/server";
import { ALL_FUNCTIONS, ALL_MBTI_CODES } from "@/data/mbtiProfiles";
import {
  axisToProbabilities,
  fuseDualEngines,
  runStylometricEngine,
  type AnalyzeEntryInput,
} from "@/lib/engine1";
import type {
  AnalysisMode,
  AxisScores,
  CognitiveFunction,
  FusedReport,
  MbtiCode,
  SemanticEngineResult,
  SemanticEvidenceItem,
} from "@/types/aimbti";

export const runtime = "nodejs";
export const maxDuration = 60;

// Lightweight per-instance rate limiter for hosted default LLM key (serverless-friendly)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const maxReqs = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 12);
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 600_000);
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxReqs) return false;
  bucket.count += 1;
  return true;
}

interface AnalyzeRequestBody {
  mode: AnalysisMode;
  qaLength?: 5 | 10;
  entries: AnalyzeEntryInput[];
  llm?: {
    enabled?: boolean;
    useCustomKey?: boolean;
    apiBase?: string;
    apiKey?: string;
    model?: string;
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function sanitizeJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

function buildSemanticSystemPrompt(): string {
  return [
    "你是「言棱 LexiPrism」的双引擎类型学与荣格八维分析专家（Engine 2 · 深度语义推演引擎）。",
    "你将收到用户的中文（或中英混排）作答文本，以及 Engine 1（心理语言学文风统计模型）的先验快照。",
    "你的任务是独立、诚实、不迎合巴纳姆效应地做深层认知功能与四维连续谱剖析，并对比你与 Engine 1 的共识或分歧。",
    "严禁产生“N型滤镜”或默认往 INTP/INFP/INTJ 倾斜：务必依据文本实际的决策依据、感官/抽象锚点、情感/逻辑优先级和收束/开放节奏公正评估全部 16 型。",
    "必须只输出一个合法 JSON 对象（不要包含任何额外解释文字），严格遵循以下 schema：",
    JSON.stringify({
      primaryMbti: "INTP",
      axisScores: { ie: -0.45, ns: 0.62, tf: 0.58, pj: -0.34 },
      jungianScores: { Ti: 86, Ne: 78, Ni: 61, Te: 54, Si: 46, Fi: 41, Fe: 28, Se: 24 },
      headline: "一句话精准概括其核心认知张力（18-32字）",
      deepNarrative: "200-320字自然流畅的性格剖析，像一位克制敏锐的心理专栏作者直接对读者说话，剖析其思考路径、感受方式与表达特点，不要使用「引擎1/引擎2/留一法/信息熵/算法」等技术词汇，也不说空洞恭维话。",
      surfaceVsCoreAnalysis: "100-180字：用自然平实的语言对照读者「字面上的行文风格」与「观点背后的深层思路」，说明二者一致或形成反差的原因，不要在正文中出现「引擎1/引擎2/Engine 1/Engine 2」等工程代号。",
      blindSpotReflection: "90-140字：结合其较弱的认知功能，给出 1-2 条具体、温和、贴近日常生活的觉察提醒。",
      evidence: [
        {
          quote: "必须逐字摘自用户原文的短句（8-45字）",
          questionIndex: 0,
          cognitiveFunction: "Ti",
          axis: "T/F",
          direction: "偏向 T 逻辑拆解",
          insight: "一句精炼解释为什么这句话体现了该功能（25-50字）",
        },
      ],
    }),
    "其中 axisScores 各轴范围为 [-0.95, 0.95]（ie: 负=I 正=E；ns: 负=S 正=N；tf: 负=F 正=T；pj: 负=P 正=J），jungianScores 为 10-98 整数，evidence 返回 3-5 条最关键原句证据。",
  ].join("\n");
}

function normalizeSemanticOutput(parsed: Record<string, unknown>): SemanticEngineResult {
  const rawAxis = (parsed.axisScores as Record<string, unknown>) ?? {};
  const axisScores: AxisScores = {
    ie: clamp(Number(rawAxis.ie ?? 0) || 0, -0.95, 0.95),
    ns: clamp(Number(rawAxis.ns ?? 0) || 0, -0.95, 0.95),
    tf: clamp(Number(rawAxis.tf ?? 0) || 0, -0.95, 0.95),
    pj: clamp(Number(rawAxis.pj ?? 0) || 0, -0.95, 0.95),
  };

  const probs = axisToProbabilities(axisScores, 0.48);
  const candidateCode = String(parsed.primaryMbti ?? "").toUpperCase() as MbtiCode;
  const primaryMbti: MbtiCode = ALL_MBTI_CODES.includes(candidateCode)
    ? candidateCode
    : probs[0].mbti;

  const rawJungian = (parsed.jungianScores as Record<string, unknown>) ?? {};
  const jungianScores = {} as Record<CognitiveFunction, number>;
  for (const fn of ALL_FUNCTIONS) {
    const n = Number(rawJungian[fn]);
    jungianScores[fn] = Number.isFinite(n) ? Math.round(clamp(n, 10, 98)) : 50;
  }

  const rawEvidence = Array.isArray(parsed.evidence) ? parsed.evidence : [];
  const evidence: SemanticEvidenceItem[] = rawEvidence
    .slice(0, 6)
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      const fn = String(obj.cognitiveFunction ?? "Ti") as CognitiveFunction;
      const axis = String(obj.axis ?? "T/F") as "I/E" | "N/S" | "T/F" | "P/J";
      return {
        quote: String(obj.quote ?? "").slice(0, 120),
        questionIndex: Math.max(0, Number(obj.questionIndex ?? 0) || 0),
        cognitiveFunction: ALL_FUNCTIONS.includes(fn) ? fn : "Ti",
        axis: ["I/E", "N/S", "T/F", "P/J"].includes(axis) ? axis : "T/F",
        direction: String(obj.direction ?? "").slice(0, 32),
        insight: String(obj.insight ?? "").slice(0, 180),
      };
    })
    .filter((e) => e.quote.length > 0);

  return {
    status: "ready",
    primaryMbti,
    axisScores,
    probabilities: probs,
    jungianScores,
    headline: String(parsed.headline ?? "").slice(0, 80),
    deepNarrative: String(parsed.deepNarrative ?? "").slice(0, 800),
    surfaceVsCoreAnalysis: String(parsed.surfaceVsCoreAnalysis ?? "").slice(0, 500),
    blindSpotReflection: String(parsed.blindSpotReflection ?? "").slice(0, 400),
    evidence,
  };
}

export async function POST(req: NextRequest) {
  let body: AnalyzeRequestBody;
  try {
    body = (await req.json()) as AnalyzeRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "请求体格式无效" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const entries = (body.entries ?? []).filter((e) => e && typeof e.answer === "string" && e.answer.trim().length > 0);
  if (entries.length === 0) {
    return new Response(JSON.stringify({ error: "请先写一段文字再生成报告" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      try {
        // Stage 1: Instant stylometric & sentence attribution (< 50ms)
        send("stage", { step: "stylometry", message: "正在细读你的用词习惯与关键句…" });
        const engine1 = runStylometricEngine(entries);
        send("engine1", engine1);

        // Determine LLM credentials (BYOK overrides hosted Vercel env vars)
        const wantLlm = body.llm?.enabled !== false;
        const usingByok = Boolean(body.llm?.useCustomKey && body.llm?.apiKey?.trim());
        const apiKey = usingByok
          ? body.llm!.apiKey!.trim()
          : (process.env.LLM_API_KEY ?? "").trim();
        const apiBase = (
          usingByok && body.llm?.apiBase?.trim()
            ? body.llm.apiBase.trim()
            : process.env.LLM_API_BASE?.trim() || "https://api.openai.com/v1"
        ).replace(/\/+$/, "");
        const model =
          (usingByok && body.llm?.model?.trim()
            ? body.llm.model.trim()
            : process.env.LLM_MODEL?.trim()) || "gpt-4o-mini";

        let engine2: SemanticEngineResult = {
          status: "skipped",
          errorMessage: wantLlm
            ? "当前站点暂未开启默认 AI 服务，已为你生成完整的即时文风分析与逐句拆解；如需 AI 深度解读，可在「AI 深度解读设置」中填入自己的密钥。"
            : "已按设置关闭 AI 深度解读，本次为你展示即时文风分析与逐句拆解。",
        };

        if (wantLlm && apiKey) {
          const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
          if (!usingByok && !checkRateLimit(ip)) {
            engine2 = {
              status: "error",
              errorMessage: "当前体验人数较多，公共 AI 服务暂时繁忙；你可以稍后再试，或在左下角「AI 深度解读设置」填入自己的密钥继续使用。",
            };
          } else {
            send("stage", {
              step: "semantic",
              message: "正在为你撰写性格解读与荣格八维分析…",
            });
            const t2 = Date.now();
            try {
              const userPrompt = [
                `【模式】${body.mode === "qa" ? "开放哲学简答" : "原创文风文本"}`,
                `【引擎 1 文风直觉快照】Top3: ${engine1.top3.map((x) => `${x.mbti}(${(x.probability * 100).toFixed(1)}%)`).join(" / ")}`,
                `四轴连续坐标: I/E=${engine1.axisScores.ie.toFixed(2)}, N/S=${engine1.axisScores.ns.toFixed(2)}, T/F=${engine1.axisScores.tf.toFixed(2)}, P/J=${engine1.axisScores.pj.toFixed(2)}`,
                `【用户作答原文】`,
                ...entries.map((e, i) => `Q${i + 1}（${e.questionText}）：\n${e.answer.trim()}`),
              ].join("\n\n");

              const llmRes = await fetch(`${apiBase}/chat/completions`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                  model,
                  temperature: 0.45,
                  stream: true,
                  messages: [
                    { role: "system", content: buildSemanticSystemPrompt() },
                    { role: "user", content: userPrompt },
                  ],
                }),
              });

              if (!llmRes.ok || !llmRes.body) {
                engine2 = {
                  status: "error",
                  modelUsed: model,
                  errorMessage: "AI 深度解读服务暂时连接不稳定，已为你保留完整的即时文风分析与逐句拆解，稍后可点击「修改重测」再试。",
                };
              } else {
                const reader = llmRes.body.getReader();
                const decoder = new TextDecoder();
                let buf = "";
                let fullContent = "";
                let tokenCount = 0;

                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  buf += decoder.decode(value, { stream: true });
                  const lines = buf.split("\n");
                  buf = lines.pop() ?? "";
                  for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed.startsWith("data:")) continue;
                    const dataStr = trimmed.slice(5).trim();
                    if (dataStr === "[DONE]") continue;
                    try {
                      const chunk = JSON.parse(dataStr);
                      const delta = chunk.choices?.[0]?.delta?.content ?? "";
                      if (delta) {
                        fullContent += delta;
                        tokenCount += 1;
                        if (tokenCount % 6 === 0) {
                          send("delta", { chars: fullContent.length });
                        }
                      }
                    } catch {
                      // ignore malformed SSE chunk
                    }
                  }
                }

                const cleanJson = sanitizeJsonPayload(fullContent);
                const parsed = JSON.parse(cleanJson) as Record<string, unknown>;
                engine2 = {
                  ...normalizeSemanticOutput(parsed),
                  modelUsed: model,
                  latencyMs: Date.now() - t2,
                };
              }
            } catch {
              engine2 = {
                status: "error",
                modelUsed: model,
                errorMessage: "AI 深度解读生成遇到临时中断，已为你完整保留即时文风分析与逐句拆解，稍后可再试一次。",
              };
            }
          }
        }

        send("engine2", engine2);

        // Stage 3: Dual-engine fusion
        const fusion = fuseDualEngines(
          engine1,
          engine2.status === "ready" ? engine2.axisScores : undefined,
          engine2.status === "ready" ? engine2.probabilities : undefined,
          engine2.status === "ready" ? engine2.jungianScores : undefined
        );

        const report: FusedReport = {
          id: `lp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
          mode: body.mode,
          qaLength: body.qaLength,
          topMbti: fusion.fusedProbabilities[0].mbti,
          top3: fusion.fusedProbabilities.slice(0, 3),
          fusedProbabilities: fusion.fusedProbabilities,
          fusedAxis: fusion.fusedAxis,
          fusedJungian: fusion.fusedJungian,
          consensusScore: fusion.consensusScore,
          divergenceNote: fusion.divergenceNote,
          engine1,
          engine2,
        };

        send("complete", report);
      } catch (e) {
        send("error", { message: e instanceof Error ? e.message : "分析过程出现未知异常" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
