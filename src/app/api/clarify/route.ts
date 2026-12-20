import { NextRequest } from "next/server";
import {
  fetchUpstreamWithGuard,
  sanitizeAnalyzeEntries,
  validateByokBaseUrl,
} from "@/lib/apiSecurity";
import { consumeHostedLlmQuota } from "@/lib/rateLimit";
import { repairAndParseJson } from "@/lib/streamingJson";
import type { AxisScores } from "@/types/aimbti";

export const runtime = "nodejs";
export const maxDuration = 30;

export interface ClarifierQuestion {
  axis: keyof AxisScores;
  axisLabel: string;
  question: string;
  hint: string;
}

const AXIS_LABELS: Record<keyof AxisScores, string> = {
  ie: "I/E · 精力恢复与互动",
  ns: "S/N · 信息关注与推演",
  tf: "F/T · 决策判准与温度",
  pj: "P/J · 行动节奏与收束",
};

const FALLBACK_CLARIFIERS: Record<keyof AxisScores, ClarifierQuestion> = {
  ie: {
    axis: "ie",
    axisLabel: AXIS_LABELS.ie,
    question:
      "假设你刚攻克完一个难题、心情不错但身体略累，这时朋友邀你去一个七八个人的轻松晚餐局。你会更想立刻赴约边聊边放松，还是更想先独自待上一晚再约？说说脑海里最先浮现的真实感觉。",
    hint: "区分社交是为你充电还是消耗电量",
  },
  ns: {
    axis: "ns",
    axisLabel: AXIS_LABELS.ns,
    question:
      "看一部口碑很好的电影或读完一本书后，和朋友聊起它时，你通常先复述哪些印象最深的具体场景、台词或真实细节，还是先提炼它背后的隐喻、结构或由此联想到的别的话题？",
    hint: "区分优先抓取具象细节还是抽象模式",
  },
  tf: {
    axis: "tf",
    axisLabel: AXIS_LABELS.tf,
    question:
      "你很在乎的一位朋友准备辞职做一个你一眼就能看出风险极大的项目，他满怀期待地来问你意见。你会怎么跟他说？你最怕的是「没拦住他踩坑」还是「泼冷水伤了他的热情与信任」？",
    hint: "区分困境下的核心判准：客观后果 vs 关系感受",
  },
  pj: {
    axis: "pj",
    axisLabel: AXIS_LABELS.pj,
    question:
      "如果要在三个月内筹备一次 5 天自由行，你更享受提前把交通、住宿和每日大致节奏定下来心里才踏实，还是更喜欢只订机票酒店、到了当地看心情和天气临时决定？途中计划被突然打乱时你会烦躁还是觉得有趣？",
    hint: "区分对提前确定秩序与保留临场弹性的真实偏好",
  },
};

interface ClarifyRequestBody {
  borderlineAxes?: Array<keyof AxisScores>;
  existingEntries?: Array<{ questionId: number; questionText: string; answer: string }>;
  currentAxis?: AxisScores;
  llm?: {
    enabled?: boolean;
    useCustomKey?: boolean;
    apiBase?: string;
    apiKey?: string;
    model?: string;
  };
}

export async function POST(req: NextRequest) {
  let body: ClarifyRequestBody;
  try {
    body = (await req.json()) as ClarifyRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "请求格式无效" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const validAxes = (["ie", "ns", "tf", "pj"] as const).filter((ax) =>
    Array.isArray(body.borderlineAxes) ? body.borderlineAxes.includes(ax) : false
  );
  // Pick up to 2 most ambiguous axes (or fallback to axes closest to 0)
  let targetAxes: Array<keyof AxisScores> = validAxes.slice(0, 2);
  if (targetAxes.length === 0) {
    const ax = body.currentAxis;
    if (ax) {
      targetAxes = (["ie", "ns", "tf", "pj"] as const)
        .slice()
        .sort((a, b) => Math.abs(ax[a] ?? 0) - Math.abs(ax[b] ?? 0))
        .slice(0, 2);
    } else {
      targetAxes = ["pj", "ie"];
    }
  }

  const fallbacks = targetAxes.map((ax) => FALLBACK_CLARIFIERS[ax]);

  const wantLlm = body.llm?.enabled !== false;
  const usingByok = Boolean(body.llm?.useCustomKey && body.llm?.apiKey?.trim());
  const apiKey = usingByok
    ? body.llm!.apiKey!.trim()
    : (process.env.LLM_API_KEY ?? "").trim();

  if (!wantLlm || !apiKey) {
    return new Response(
      JSON.stringify({ questions: fallbacks, source: "curated-fallback" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  let apiBase = (
    process.env.LLM_API_BASE?.trim() || "https://api.openai.com/v1"
  ).replace(/\/+$/, "");

  if (usingByok && body.llm?.apiBase?.trim()) {
    const checked = await validateByokBaseUrl(body.llm.apiBase);
    if (!checked.ok || !checked.normalizedUrl) {
      return new Response(
        JSON.stringify({ questions: fallbacks, source: "curated-fallback" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    apiBase = checked.normalizedUrl;
  }

  if (!usingByok) {
    const quota = await consumeHostedLlmQuota(req, "chat");
    if (!quota.allowed) {
      return new Response(
        JSON.stringify({ questions: fallbacks, source: "curated-fallback" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  const model =
    (usingByok && body.llm?.model?.trim()
      ? body.llm.model.trim()
      : process.env.LLM_MODEL?.trim()) || "gpt-4o-mini";

  const { entries } = sanitizeAnalyzeEntries(body.existingEntries ?? []);
  const excerptText = entries
    .slice(0, 4)
    .map((e, i) => `Q${i + 1}(${e.questionText.slice(0, 40)}): ${e.answer.slice(0, 140)}`)
    .join("\n");

  const systemPrompt = [
    "你是「言棱 LexiPrism」的心理测量学自适应出题专家（CAT 澄清追问生成器）。",
    "用户刚完成一轮文字 MBTI 测试，但有 1–2 个维度处于近中轴弹性区。请你为每个目标维度设计 1 道高度贴近日常生活、无诱导性、无社会期许偏差的二难情景开放题（55–95字），帮助自然区分两个极端。",
    "要求：",
    "1. 避免与用户已答题目雷同，禁止提及 MBTI / I / E / S / N / T / F / P / J 等专业术语。",
    "2. 两个方向都必须显得同样合理、体面，绝不暗示哪一方更“高级”或更“正确”。",
    "3. 严格只输出一个合法 JSON 对象，格式如下：",
    JSON.stringify({
      questions: [
        {
          axis: "<ie|ns|tf|pj 之一>",
          question: "<55-95字生活化二难情景提问>",
          hint: "<10-20字简短说明本题帮助分辨什么>",
        },
      ],
    }),
  ].join("\n");

  const userPrompt = [
    `需要精准澄清的目标轴（共 ${targetAxes.length} 题，每轴 1 题）：${targetAxes
      .map((a) => `${a} (${AXIS_LABELS[a]})`)
      .join("、")}`,
    excerptText ? `\n<existing_answers>\n${excerptText}\n</existing_answers>` : "",
  ].join("\n");

  try {
    const res = await fetchUpstreamWithGuard(
      `${apiBase}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.55,
          stream: false,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      },
      { timeoutMs: 20000, isByok: usingByok }
    );

    if (!res.ok) {
      return new Response(
        JSON.stringify({ questions: fallbacks, source: "curated-fallback" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content ?? "";
    const parsed = repairAndParseJson(raw);
    const list = Array.isArray(parsed?.questions) ? parsed!.questions : [];

    const resolved: ClarifierQuestion[] = targetAxes.map((ax) => {
      const hit = list.find(
        (item) =>
          item &&
          typeof item === "object" &&
          String((item as Record<string, unknown>).axis ?? "").toLowerCase() === ax
      ) as Record<string, unknown> | undefined;
      const qText = String(hit?.question ?? "").trim();
      const hintText = String(hit?.hint ?? "").trim();
      if (qText.length >= 20 && qText.length <= 220) {
        return {
          axis: ax,
          axisLabel: AXIS_LABELS[ax],
          question: qText,
          hint: hintText.slice(0, 40) || FALLBACK_CLARIFIERS[ax].hint,
        };
      }
      return FALLBACK_CLARIFIERS[ax];
    });

    return new Response(JSON.stringify({ questions: resolved, source: "llm-adaptive" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(
      JSON.stringify({ questions: fallbacks, source: "curated-fallback" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}
