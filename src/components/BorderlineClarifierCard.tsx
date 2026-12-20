"use client";

import { useState } from "react";
import { Compass, Loader2, Send, CheckCircle2, ArrowRight } from "lucide-react";
import { loadLlmConfig, saveReport } from "@/lib/storage";
import type { AxisScores, FusedReport } from "@/types/aimbti";
import type { ClarifierQuestion } from "@/app/api/clarify/route";

const AXIS_NAMES: Record<keyof AxisScores, { pair: string; left: string; right: string }> = {
  ie: { pair: "I/E", left: "I 内倾", right: "E 外倾" },
  ns: { pair: "S/N", left: "S 实感", right: "N 直觉" },
  tf: { pair: "F/T", left: "F 情感", right: "T 思考" },
  pj: { pair: "P/J", left: "P 感知", right: "J 判断" },
};

interface BorderlineClarifierCardProps {
  report: FusedReport;
  onCalibrated: (updatedReport: FusedReport) => void;
}

export function BorderlineClarifierCard({
  report,
  onCalibrated,
}: BorderlineClarifierCardProps) {
  const [step, setStep] = useState<"idle" | "loading_q" | "answering" | "recalibrating">("idle");
  const [questions, setQuestions] = useState<ClarifierQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sourceTag, setSourceTag] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const borderline = report.borderlineAxes ?? [];
  const shouldOffer = !report.isDemo && (borderline.length > 0 || Boolean(report.signalWeak));

  // If already calibrated, render a crisp monochrome before -> after drift readout
  if (report.calibration) {
    const cal = report.calibration;
    return (
      <section className="rounded-md border border-[#0a0b0a] bg-white/85 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e6e8] pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0a0b0a]" />
            <h2 className="m-0 text-sm font-extrabold">自适应澄清校准已完成</h2>
          </div>
          <span className="text-[11px] text-[#595b5e] tabular-nums">
            补充 {cal.addedQuestions.length} 道定向情景题 · {cal.beforeMbti}
            {cal.beforeMbti !== report.topMbti ? ` → ${report.topMbti}` : "（维持一致，边界更清晰）"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(["ie", "ns", "tf", "pj"] as const).map((ax) => {
            const beforePct = Math.round(((cal.beforeAxis[ax] + 1) / 2) * 100);
            const afterPct = Math.round(((report.fusedAxis[ax] + 1) / 2) * 100);
            const delta = afterPct - beforePct;
            const targeted = cal.targetedAxes.includes(ax);
            return (
              <div
                key={ax}
                className={`rounded border p-3 tabular-nums ${
                  targeted
                    ? "border-[#0a0b0a] bg-[#f7f7f7]"
                    : "border-[#e5e6e8] bg-[#fcfcfb]"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#0a0b0a]">{AXIS_NAMES[ax].pair}</span>
                  {targeted && (
                    <span className="rounded-full border border-[#0a0b0a] px-1.5 py-0.5 text-[9px] font-bold">
                      重点校准
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between text-xs">
                  <span className="text-[#595b5e]">
                    {beforePct}% → <strong className="text-[#0a0b0a]">{afterPct}%</strong>
                  </span>
                  <span className="font-mono font-bold text-[#0a0b0a]">
                    {delta > 0 ? `+${delta}%` : `${delta}%`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (!shouldOffer) return null;

  const targetAxisLabels = (
    borderline.length > 0 ? borderline.slice(0, 2) : (["pj", "ie"] as Array<keyof AxisScores>)
  )
    .map((k) => AXIS_NAMES[k].pair)
    .join("、");

  const handleGenerateQuestions = async () => {
    setStep("loading_q");
    setError(null);
    try {
      const llm = loadLlmConfig();
      const res = await fetch("/api/clarify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          borderlineAxes: borderline,
          currentAxis: report.fusedAxis,
          existingEntries: report.engine1.perQuestion.map((q) => ({
            questionId: q.questionId,
            questionText: q.questionText,
            answer: q.answer,
          })),
          llm,
        }),
      });
      if (!res.ok) throw new Error("暂时无法生成定制追问，请稍后再试。");
      const data = (await res.json()) as {
        questions?: ClarifierQuestion[];
        source?: string;
      };
      if (!data.questions || data.questions.length === 0) {
        throw new Error("未获取到澄清问题，请重试。");
      }
      setQuestions(data.questions);
      setSourceTag(data.source === "llm-adaptive" ? "AI 定向出题" : "高区分度精选情景");
      setStep("answering");
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成追问失败，请重试");
      setStep("idle");
    }
  };

  const canSubmitAnswers =
    questions.length > 0 &&
    questions.every((q) => (answers[q.axis] ?? "").trim().length >= 15);

  const handleSubmitCalibration = async () => {
    if (!canSubmitAnswers || step === "recalibrating") return;
    setStep("recalibrating");
    setError(null);

    try {
      const llm = loadLlmConfig();
      const baseEntries = report.engine1.perQuestion.map((q) => ({
        questionId: q.questionId,
        questionText: q.questionText,
        answer: q.answer,
      }));
      const addedEntries = questions.map((q, idx) => ({
        questionId: 900 + idx,
        questionText: `[精准校准 · ${q.axisLabel}] ${q.question}`,
        answer: (answers[q.axis] ?? "").trim(),
      }));

      // Keep total entries within server cap (12)
      const combinedEntries = [...baseEntries, ...addedEntries].slice(-12);

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: report.mode,
          qaLength: report.qaLength,
          entries: combinedEntries,
          llm,
        }),
      });

      if (!res.ok || !res.body) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || "重新校准请求失败，请稍后重试。");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let completedReport: FusedReport | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const blocks = buf.split("\n\n");
        buf = blocks.pop() ?? "";
        for (const block of blocks) {
          let ev = "message";
          let dataStr = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event:")) ev = line.slice(6).trim();
            else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
          }
          if (!dataStr) continue;
          const parsed = JSON.parse(dataStr);
          if (ev === "complete") {
            completedReport = parsed as FusedReport;
          } else if (ev === "error") {
            throw new Error(parsed.message || "校准分析中断");
          }
        }
      }

      if (!completedReport) {
        throw new Error("未收到完整校准结果，请重试。");
      }

      // Preserve report ID, self-report metadata, and record calibration drift snapshot
      const merged: FusedReport = {
        ...completedReport,
        id: report.id,
        selfReportMbti: report.selfReportMbti,
        selfReportFit: report.selfReportFit,
        selfReportUpdatedAt: report.selfReportUpdatedAt,
        calibration: {
          calibratedAt: Date.now(),
          beforeMbti: report.topMbti,
          beforeAxis: report.fusedAxis,
          targetedAxes: questions.map((q) => q.axis),
          addedQuestions: questions.map((q) => ({
            questionText: q.question,
            answer: (answers[q.axis] ?? "").trim(),
          })),
        },
      };

      await saveReport(merged);
      onCalibrated(merged);
      setStep("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "重新校准失败，请稍后重试。");
      setStep("answering");
    }
  };

  return (
    <section className="rounded-md border border-[#0a0b0a] bg-white/85 p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-[#0a0b0a]" />
            <h2 className="m-0 text-sm font-extrabold">
              1 分钟自适应精准校准（针对近中轴 {targetAxisLabels}）
            </h2>
            {sourceTag && (
              <span className="rounded-full border border-[#c5c7cb] bg-[#f7f7f7] px-2 py-0.5 text-[10px] font-semibold text-[#595b5e]">
                {sourceTag}
              </span>
            )}
          </div>
          <p className="m-0 text-xs leading-relaxed text-[#404040]">
            系统检测到你的 <strong className="text-[#0a0b0a]">{targetAxisLabels}</strong>{" "}
            线索处于近中轴弹性区。补充回答 1–2 道定制生活情景题，即可增量收敛边界并对比校准前后的坐标漂移。
          </p>
        </div>

        {step === "idle" && (
          <button
            type="button"
            onClick={() => void handleGenerateQuestions()}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] transition-colors cursor-pointer"
          >
            生成定制澄清题
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {step === "loading_q" && (
        <div className="mt-4 flex items-center gap-2 border-t border-[#e5e6e8] pt-4 text-xs text-[#404040]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0a0b0a]" />
          <span>正在结合你已写的内容定制高区分度情景追问…</span>
        </div>
      )}

      {(step === "answering" || step === "recalibrating") && questions.length > 0 && (
        <div className="mt-5 space-y-4 border-t border-[#e5e6e8] pt-4">
          {questions.map((q, idx) => {
            const val = answers[q.axis] ?? "";
            return (
              <div
                key={q.axis}
                className="rounded border border-[#d8dadd] bg-[#fcfcfb] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-full border border-[#0a0b0a] px-2 py-0.5 font-bold text-[#0a0b0a]">
                    追问 {idx + 1} · {q.axisLabel}
                  </span>
                  <span className="text-[#595b5e]">{q.hint}</span>
                </div>
                <p className="m-0 text-sm font-bold leading-relaxed text-[#0a0b0a]">
                  {q.question}
                </p>
                <textarea
                  value={val}
                  disabled={step === "recalibrating"}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.axis]: e.target.value.slice(0, 800),
                    }))
                  }
                  rows={3}
                  placeholder="写出你真实的第一反应和日常习惯即可（建议每题 ≥ 15 字）……"
                  className="w-full resize-y rounded border border-[#c5c7cb] bg-white p-3 text-xs leading-6 text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none disabled:opacity-60"
                />
                <div className="text-right text-[11px] tabular-nums text-[#595b5e]">
                  {val.trim().length} / 800 字{val.trim().length < 15 ? "（需 ≥ 15 字）" : ""}
                </div>
              </div>
            );
          })}

          {error && (
            <div className="rounded border border-[#0a0b0a] bg-white px-3 py-2 text-xs text-[#0a0b0a]">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={step === "recalibrating"}
              onClick={() => {
                setStep("idle");
                setError(null);
              }}
              className="rounded border border-[#c5c7cb] px-3.5 py-2 text-xs font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] disabled:opacity-40 cursor-pointer"
            >
              暂不校准
            </button>
            <button
              type="button"
              disabled={!canSubmitAnswers || step === "recalibrating"}
              onClick={() => void handleSubmitCalibration()}
              className="inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {step === "recalibrating" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  正在增量重算并收敛坐标…
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  提交并精准校准
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {step === "idle" && error && (
        <div className="mt-3 rounded border border-[#0a0b0a] bg-white px-3 py-2 text-xs text-[#0a0b0a]">
          {error}
        </div>
      )}
    </section>
  );
}
