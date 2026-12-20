"use client";

import { useState, useRef, useEffect } from "react";
import { X, Send, MessageSquare, Sparkles, Trash2 } from "lucide-react";
import {
  clearChatHistory,
  loadChatHistory,
  loadLlmConfig,
  saveChatHistory,
} from "@/lib/storage";
import type { StructuredChatReportContext } from "@/lib/apiSecurity";
import type { ChatMessageItem, FusedReport } from "@/types/aimbti";

const SUGGESTED_PROMPTS = [
  "为什么我的说话风格和深层想法会有相似或反差？",
  "我最容易和哪个相近类型混淆？核心区别是什么？",
  "结合我容易忽略的盲点，给我两条日常小建议。",
  "我刚才写的哪句话最能体现我的性格底色？",
];

function buildStructuredReportContext(report: FusedReport): StructuredChatReportContext {
  const e1Top = report.engine1.top3[0];
  return {
    topMbti: report.topMbti,
    top3: report.top3.slice(0, 3),
    consensusScore: report.consensusScore,
    engine1TopMbti: e1Top?.mbti,
    engine1TopProb: e1Top?.probability,
    engine1Axis: report.engine1.axisScores,
    engine2PrimaryMbti: report.engine2.primaryMbti,
    fusedAxis: report.fusedAxis,
    fusedJungian: report.fusedJungian,
    headline: report.engine2.headline,
    deepNarrative: report.engine2.deepNarrative,
    surfaceVsCoreAnalysis: report.engine2.surfaceVsCoreAnalysis,
    blindSpotReflection: report.engine2.blindSpotReflection,
    divergenceNote: report.divergenceNote,
    sufficiencyLabel: report.sufficiency?.label,
    sufficiencyChars: report.sufficiency?.charCount,
    emotionalTag: report.emotionalSensitivity?.tag,
    emotionalLabel: report.emotionalSensitivity?.label,
    emotionalScore: report.emotionalSensitivity?.score,
    excerpts: report.engine1.perQuestion.slice(0, 5).map((q) => ({
      questionText: q.questionText.slice(0, 48),
      answer: q.answer.slice(0, 220),
    })),
  };
}

interface FollowUpChatDrawerProps {
  open: boolean;
  onClose: () => void;
  report: FusedReport;
}

export function FollowUpChatDrawer({
  open,
  onClose,
  report,
}: FollowUpChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(false), 230);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Reset & hydrate persisted conversation whenever report.id changes
  useEffect(() => {
    let active = true;
    setMessages([]);
    setError(null);
    loadChatHistory(report.id).then((saved) => {
      if (active) setMessages(saved);
    });
    return () => {
      active = false;
    };
  }, [report.id]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  if (!rendered) return null;

  const handleClear = async () => {
    if (loading) return;
    setMessages([]);
    setError(null);
    await clearChatHistory(report.id);
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessageItem = {
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };
    const nextMessages: ChatMessageItem[] = [...messages, userMsg];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const llm = loadLlmConfig();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportContext: buildStructuredReportContext(report),
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          llm,
        }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || "暂时无法连接 AI，请稍后重试");
      }
      if (!res.body) throw new Error("暂未收到回复，请稍后重试");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let acc = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith("data:")) continue;
          const payload = t.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload) as { delta?: string };
            if (parsed.delta) {
              acc += parsed.delta;
              setMessages([...nextMessages, { role: "assistant", content: acc }]);
            }
          } catch {
            // ignore chunk
          }
        }
      }

      if (acc.trim()) {
        const finalized: ChatMessageItem[] = [
          ...nextMessages,
          { role: "assistant", content: acc, createdAt: Date.now() },
        ];
        setMessages(finalized);
        await saveChatHistory(report.id, finalized);
      } else {
        setMessages(nextMessages);
        await saveChatHistory(report.id, nextMessages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "追问失败，请稍后重试");
      setMessages(nextMessages);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-open={visible ? "true" : "false"}
      className="drawer-scrim fixed inset-0 z-50 flex justify-end bg-[#0a0b0a]/25 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="继续追问 AI"
      onClick={onClose}
    >
      <div
        data-open={visible ? "true" : "false"}
        className="drawer-sheet flex h-full w-full max-w-[480px] flex-col border-l border-[#d8dadd] bg-[#f7f7f7] text-[#0a0b0a] shadow-2xl"
        style={{
          backgroundImage: "url('/assets/plates/paper-texture.png')",
          backgroundRepeat: "repeat",
          backgroundSize: "420px 480px",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#d8dadd] px-6 py-4">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="m-0 flex items-center gap-1.5 text-base font-extrabold truncate">
              <MessageSquare className="h-4 w-4 shrink-0" />
              继续追问 AI · {report.topMbti}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => void handleClear()}
                disabled={loading}
                title="清空本报告对话记录"
                aria-label="清空本报告对话记录"
                className="flex h-9 w-9 items-center justify-center rounded border border-[#d8dadd] text-[#595b5e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭追问窗口"
              className="flex h-9 w-9 items-center justify-center rounded border border-[#d8dadd] text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="space-y-3">
              <div className="rounded border border-[#d8dadd] bg-white/75 p-4 text-xs leading-relaxed text-[#404040]">
                AI 已经读完了你这次的 <strong>{report.topMbti}</strong> 性格报告和全部作答内容。对话会自动保存在本机，刷新不丢失。可以直接点选下面的问题，或聊聊你在意的任何细节：
              </div>
              <div className="space-y-2">
                {SUGGESTED_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="w-full flex items-start gap-2 rounded border border-[#d8dadd] bg-white/80 px-3.5 py-2.5 text-left text-xs text-[#0a0b0a] hover:border-[#0a0b0a] transition-colors cursor-pointer"
                  >
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#595b5e]" />
                    <span>{q}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`evidence-ink-in flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-md px-3.5 py-2.5 text-xs leading-6 whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-[#0a0b0a] text-[#f7f7f7]"
                    : "border border-[#d8dadd] bg-white/90 text-[#0a0b0a]"
                }`}
              >
                {msg.content || (loading && idx === messages.length - 1 ? "正在思考回复……" : "")}
              </div>
            </div>
          ))}

          {error && (
            <div className="rounded border border-[#0a0b0a] bg-white p-3 text-xs leading-relaxed text-[#0a0b0a]">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="border-t border-[#d8dadd] p-4 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            maxLength={800}
            onChange={(e) => setInput(e.target.value)}
            placeholder="想再聊聊这份报告的哪一部分……"
            className="flex-1 rounded border border-[#c5c7cb] bg-white px-3 py-2 text-xs text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1 rounded bg-[#0a0b0a] px-3.5 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            发送
          </button>
        </form>
      </div>
    </div>
  );
}
