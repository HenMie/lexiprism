import { NextRequest } from "next/server";
import {
  buildSafeChatSystemPrompt,
  fetchUpstreamWithGuard,
  sanitizeChatMessages,
  validateByokBaseUrl,
  type StructuredChatReportContext,
} from "@/lib/apiSecurity";
import { consumeHostedLlmQuota } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 45;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  reportContext?: StructuredChatReportContext;
  /** Legacy fallback; strictly constrained & isolated inside <report_data> */
  reportSummary?: string;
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
    return new Response(JSON.stringify({ error: "无效请求" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const safeMessages = sanitizeChatMessages(body.messages);
  if (safeMessages.length === 0) {
    return new Response(JSON.stringify({ error: "请输入有效的追问内容。" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const usingByok = Boolean(body.llm?.useCustomKey && body.llm?.apiKey?.trim());
  const apiKey = usingByok
    ? body.llm!.apiKey!.trim()
    : (process.env.LLM_API_KEY ?? "").trim();

  let apiBase = (
    process.env.LLM_API_BASE?.trim() || "https://api.openai.com/v1"
  ).replace(/\/+$/, "");

  if (usingByok && body.llm?.apiBase?.trim()) {
    const checked = await validateByokBaseUrl(body.llm.apiBase);
    if (!checked.ok || !checked.normalizedUrl) {
      return new Response(
        JSON.stringify({ error: checked.error ?? "自定义 API Base URL 安全校验未通过。" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }
    apiBase = checked.normalizedUrl;
  }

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

  const systemPrompt = buildSafeChatSystemPrompt(body.reportContext, body.reportSummary);

  let upstream: Response;
  try {
    upstream = await fetchUpstreamWithGuard(
      `${apiBase}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.65,
          stream: true,
          messages: [{ role: "system", content: systemPrompt }, ...safeMessages],
        }),
      },
      { timeoutMs: 35000, isByok: usingByok }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "AI 回复连接超时或网络不稳定，请稍后重试。" }),
      { status: 504, headers: { "Content-Type": "application/json" } }
    );
  }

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
              // ignore malformed SSE chunk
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
