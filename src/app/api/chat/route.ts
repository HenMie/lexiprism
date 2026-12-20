import { NextRequest } from "next/server";
import { consumeHostedLlmQuota } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 45;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  reportSummary: string;
  messages: ChatMessage[];
  llm?: {
    useCustomKey?: boolean;
    apiBase?: string;
    apiKey?: string;
    model?: string;
  };
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "无效请求" }), { status: 400 });
  }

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

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: "当前尚未开启 AI 追问服务。点击「AI 深度解读设置」填入你的 API Key，即可开始对话。",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!usingByok) {
    const quota = await consumeHostedLlmQuota(req, "chat");
    if (!quota.allowed) {
      return new Response(
        JSON.stringify({
          error:
            quota.message ??
            "当前公共 AI 追问人数较多，请稍后再试，或在「AI 深度解读设置」填入自己的密钥继续对话。",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(quota.retryAfterSec ?? 60),
          },
        }
      );
    }
  }

  const systemPrompt = [
    "你是「言棱 LexiPrism」的性格解读与荣格八维对话顾问。",
    "用户刚完成了一次基于文字表达的 MBTI 性格解析。请结合下方的报告内容与作答原文回答用户的追问（如为什么某句话体现某种思考习惯、表达风格和内心想法为何有反差、日常可以注意哪些盲点等）。",
    "回答要求：像一位敏锐、温和、克制的心理专栏作者直接与读者交谈，紧扣用户原句，不说空洞恭维话，也不使用「引擎1/引擎2/留一法/信息熵/算法」等生硬技术词；长度控制在 120-260 字。",
    "\n--- 当前性格报告参考 ---\n",
    body.reportSummary.slice(0, 4000),
  ].join("\n");

  const upstream = await fetch(`${apiBase}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.65,
      stream: true,
      messages: [
        { role: "system", content: systemPrompt },
        ...(body.messages ?? []).slice(-10),
      ],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    return new Response(
      JSON.stringify({ error: "AI 回复暂时连接不稳定，请稍后重试。" }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      let buf = "";
      try {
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
              const json = JSON.parse(dataStr);
              const delta = json.choices?.[0]?.delta?.content ?? "";
              if (delta) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
              }
            } catch {
              // ignore
            }
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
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
