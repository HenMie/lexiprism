"use client";

import { useState } from "react";
import { Check, Scale, X } from "lucide-react";
import { ALL_MBTI_CODES, MBTI_PROFILES } from "@/data/mbtiProfiles";
import { saveReport } from "@/lib/storage";
import type { AxisScores, FusedReport, MbtiCode } from "@/types/aimbti";

const AXIS_INFO: Array<{
  key: keyof AxisScores;
  idx: number;
  label: string;
  neg: string;
  pos: string;
  divergenceHint: string;
}> = [
  {
    key: "ie",
    idx: 0,
    label: "I / E · 精力方向",
    neg: "I",
    pos: "E",
    divergenceHint: "文字作答环境本身偏安静内省，外倾者认真写作时常显克制；若当下略显疲惫也容易被拉近内倾侧。",
  },
  {
    key: "ns",
    idx: 1,
    label: "S / N · 信息加工",
    neg: "S",
    pos: "N",
    divergenceHint: "实感者讨论抽象议题时可能显露 N 倾向，直觉者在生活叙事里聚焦感官细节时也可能落向 S 侧。",
  },
  {
    key: "tf",
    idx: 2,
    label: "F / T · 价值判准",
    neg: "F",
    pos: "T",
    divergenceHint: "理性表达外壳与内在共情立场常有错位——例如表达冷静克制的 F 型，或重视关系边界的 T 型。",
  },
  {
    key: "pj",
    idx: 3,
    label: "P / J · 行动节奏",
    neg: "P",
    pos: "J",
    divergenceHint: "思维上的开放好奇（N）常与行动上的规划收束（J）共存，日常作息和工作习惯最能印证这一轴。",
  },
];

const FIT_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "偏差较大",
  2: "部分贴合",
  3: "大致吻合",
  4: "高度贴合",
  5: "精准共鸣",
};

interface SelfReportCalibrationCardProps {
  report: FusedReport;
  onUpdate: (updated: FusedReport) => void;
}

export function SelfReportCalibrationCard({
  report,
  onUpdate,
}: SelfReportCalibrationCardProps) {
  const [pickerOpen, setPickerOpen] = useState(!report.selfReportMbti);
  const [saving, setSaving] = useState(false);

  const selected = report.selfReportMbti;
  const fit = report.selfReportFit;

  const persistUpdate = async (patch: Partial<FusedReport>) => {
    setSaving(true);
    try {
      const updated: FusedReport = {
        ...report,
        ...patch,
        selfReportUpdatedAt: Date.now(),
      };
      if (!report.isDemo) {
        await saveReport(updated);
      }
      onUpdate(updated);
    } finally {
      setSaving(false);
    }
  };

  const handleSelectSelf = async (code: MbtiCode) => {
    await persistUpdate({ selfReportMbti: code });
    setPickerOpen(false);
  };

  const handleClearSelf = async () => {
    await persistUpdate({ selfReportMbti: undefined, selfReportFit: undefined });
    setPickerOpen(true);
  };

  const handleRateFit = async (rating: 1 | 2 | 3 | 4 | 5) => {
    await persistUpdate({ selfReportFit: rating });
  };

  const e1Code = report.engine1.top3[0]?.mbti;
  const e2Code = report.engine2.primaryMbti;

  const matchCount = selected
    ? AXIS_INFO.filter((a) => selected[a.idx] === report.topMbti[a.idx]).length
    : 0;

  return (
    <section className="rounded-md border border-[#d8dadd] bg-white/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e6e8] pb-3.5">
        <div>
          <h2 className="m-0 flex items-center gap-1.5 text-sm font-extrabold">
            <Scale className="h-4 w-4" />
            自评对照 · 三方镜面
          </h2>
          <p className="mt-0.5 mb-0 text-[11px] text-[#595b5e]">
            选填你平时自认或测过的类型，立即对比「你的自评 × 表达文风 × 深层思路」的异同（仅保存在本机）。
          </p>
        </div>

        {selected && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="rounded border border-[#c5c7cb] px-2.5 py-1 text-[11px] font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] cursor-pointer"
            >
              {pickerOpen ? "收起选型" : "更换自评"}
            </button>
            <button
              type="button"
              onClick={() => void handleClearSelf()}
              aria-label="清除自评记录"
              className="flex h-7 w-7 items-center justify-center rounded border border-[#d8dadd] text-[#595b5e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 16-Type Compact Monochrome Picker */}
      {pickerOpen && (
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-semibold text-[#595b5e]">
            你以往测过或直觉更认同的类型：
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {ALL_MBTI_CODES.map((code) => {
              const active = selected === code;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSelectSelf(code)}
                  className={`rounded border py-1.5 text-center transition-colors cursor-pointer ${
                    active
                      ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                      : "border-[#d8dadd] bg-[#f7f7f7]/80 text-[#0a0b0a] hover:border-[#0a0b0a]"
                  }`}
                >
                  <div
                    className="text-sm font-bold leading-none"
                    style={{ fontFamily: "var(--font-condensed)" }}
                  >
                    {code}
                  </div>
                  <div
                    className={`mt-0.5 text-[10px] ${
                      active ? "text-[#c5c7cb]" : "text-[#595b5e]"
                    }`}
                  >
                    {MBTI_PROFILES[code].title}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tri-Way Comparison Table once Self-Report is chosen */}
      {selected && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#d8dadd] bg-[#f7f7f7] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-[#595b5e]">你的自评</span>
              <span
                className="text-xl font-bold text-[#0a0b0a]"
                style={{ fontFamily: "var(--font-condensed)" }}
              >
                {selected}
              </span>
              <span className="font-bold text-[#0a0b0a]">{MBTI_PROFILES[selected].title}</span>
              <span className="text-[#595b5e]">vs 言棱融合</span>
              <span
                className="text-xl font-bold text-[#0a0b0a]"
                style={{ fontFamily: "var(--font-condensed)" }}
              >
                {report.topMbti}
              </span>
            </div>
            <span className="rounded-full border border-[#0a0b0a] px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
              四轴吻合 {matchCount} / 4
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {AXIS_INFO.map((ax) => {
              const selfLetter = selected[ax.idx];
              const fusedLetter = report.topMbti[ax.idx];
              const e1Letter = e1Code?.[ax.idx] ?? "—";
              const e2Letter = e2Code?.[ax.idx] ?? "—";
              const isMatch = selfLetter === fusedLetter;
              const isBorderline = (report.borderlineAxes ?? []).includes(ax.key);

              return (
                <div
                  key={ax.key}
                  className={`rounded border p-3.5 text-xs ${
                    isMatch
                      ? "border-[#e5e6e8] bg-[#fcfcfb]"
                      : "border-[#0a0b0a] bg-[#f7f7f7]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0a0b0a]">{ax.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isMatch
                          ? "border border-[#d0d2d6] text-[#595b5e]"
                          : "bg-[#0a0b0a] text-[#f7f7f7]"
                      }`}
                    >
                      {isMatch ? (
                        <>
                          <Check className="h-2.5 w-2.5" />
                          一致
                        </>
                      ) : isBorderline ? (
                        "中轴微差"
                      ) : (
                        "存在分歧"
                      )}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center tabular-nums">
                    {[
                      { name: "自评", val: selfLetter },
                      { name: "文风", val: e1Letter },
                      { name: "思路", val: e2Letter },
                      { name: "融合", val: fusedLetter },
                    ].map((cell) => (
                      <div
                        key={cell.name}
                        className="rounded border border-[#e5e6e8] bg-white py-1"
                      >
                        <div className="text-[10px] text-[#595b5e]">{cell.name}</div>
                        <div className="text-sm font-extrabold text-[#0a0b0a]">{cell.val}</div>
                      </div>
                    ))}
                  </div>

                  {!isMatch && (
                    <p className="mt-2 mb-0 text-[11px] leading-relaxed text-[#404040]">
                      {ax.divergenceHint}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* 1-5 Resonance Rating */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e6e8] pt-3.5 text-xs">
            <span className="font-semibold text-[#404040]">
              这份报告的文字解读与你的真实感受有多共鸣？
            </span>
            <div className="flex items-center gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((score) => {
                const active = fit === score;
                return (
                  <button
                    key={score}
                    type="button"
                    disabled={saving}
                    onClick={() => void handleRateFit(score)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      active
                        ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                        : "border-[#c5c7cb] text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
                    }`}
                  >
                    {score} · {FIT_LABELS[score]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
