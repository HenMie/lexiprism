"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  BATTERY_VERSION,
  DEFAULT_10_IDS,
  LEGACY_REVISED_PROMPT_TEXT,
  QA_MAX_LEN,
  QA_MIN_LEN,
  QUESTION_BANK,
  QUICK_5_IDS,
  getQuestionById,
} from "@/data/questions";
import { segmentSentencesWithOffsets } from "@/lib/engine1";
import {
  clearDraft,
  createEmptyDraft,
  loadDraft,
  loadLlmConfig,
  sanitizeDemoPoisonedDraft,
  saveDraft,
  savePendingRun,
} from "@/lib/storage";
import type { DraftState } from "@/types/aimbti";

function QaWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [draft, setDraft] = useState<DraftState>(() => createEmptyDraft("qa", 10));
  const [hydrated, setHydrated] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string>("草稿自动保存于本机");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [legacyBannerDismissed, setLegacyBannerDismissed] = useState(false);
  const draftRef = useRef<DraftState>(draft);
  draftRef.current = draft;

  // Hydrate draft from IndexedDB + optional query params (?len=5 or ?q=<id>)
  useEffect(() => {
    let active = true;
    loadDraft("qa").then((existing) => {
      if (!active) return;
      const paramLen = searchParams.get("len");
      const paramQ = searchParams.get("q");

      let next = existing && existing.order.length > 0 ? existing : createEmptyDraft("qa", 10);

      // Self-heal any QA draft that was previously contaminated with built-in demo answers
      const sanitized = sanitizeDemoPoisonedDraft(next);
      if (sanitized.cleaned) {
        next = sanitized.draft;
        void saveDraft(next);
      }

      // If an older cached draft has zero typed answers, upgrade its question order to the latest balanced battery
      const hasAnyAnswer = Object.values(next.answersByQuestion ?? {}).some(
        (ans) => typeof ans === "string" && ans.trim().length > 0
      );
      if (!hasAnyAnswer) {
        next = {
          ...next,
          batteryVersion: BATTERY_VERSION,
          order: next.qaLength === 5 ? [...QUICK_5_IDS] : [...DEFAULT_10_IDS],
          questionTextSnapshots: {},
        };
      } else if ((next.batteryVersion ?? 1) < BATTERY_VERSION) {
        // Preserve legacy v1 prompt texts for revised question IDs so old answers never pair with rewritten prompts
        const patchedSnapshots: Record<number, string> = { ...(next.questionTextSnapshots ?? {}) };
        for (const [idStr, legacyPrompt] of Object.entries(LEGACY_REVISED_PROMPT_TEXT)) {
          const id = Number(idStr);
          if ((next.answersByQuestion?.[id] ?? "").trim().length > 0 && !patchedSnapshots[id]) {
            patchedSnapshots[id] = legacyPrompt;
          }
        }
        next = {
          ...next,
          questionTextSnapshots: patchedSnapshots,
        };
      }

      if (paramLen === "5" && next.qaLength !== 5) {
        next = {
          ...next,
          qaLength: 5,
          order: [...QUICK_5_IDS],
          current: Math.min(next.current, 4),
        };
      } else if (paramLen === "10" && next.qaLength !== 10) {
        next = {
          ...next,
          qaLength: 10,
          order: [...DEFAULT_10_IDS],
          current: Math.min(next.current, 9),
        };
      }

      if (paramQ !== null) {
        const qId = Number(paramQ);
        if (Number.isFinite(qId) && getQuestionById(qId)) {
          const existingIdx = next.order.indexOf(qId);
          if (existingIdx >= 0) {
            next = { ...next, current: existingIdx };
          } else {
            const newOrder = [...next.order];
            newOrder[0] = qId;
            next = { ...next, order: newOrder, current: 0 };
          }
        }
      }

      setDraft(next);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [searchParams]);

  // Debounced autosave + pagehide/visibilitychange flush
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      saveDraft(draft).then(() => {
        const now = new Date();
        setSavedNotice(
          `已自动保存 ${now.getHours().toString().padStart(2, "0")}:${now
            .getMinutes()
            .toString()
            .padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`
        );
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft, hydrated]);

  useEffect(() => {
    const flush = () => {
      if (hydrated) {
        void saveDraft(draftRef.current);
      }
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [hydrated]);

  const currentIdx = Math.min(draft.current, Math.max(0, draft.order.length - 1));
  const currentQId = draft.order[currentIdx] ?? 0;
  const currentQuestion = getQuestionById(currentQId) ?? QUESTION_BANK[0];
  const currentAnswer = draft.answersByQuestion[currentQId] ?? "";

  const standardIdForSlot =
    (draft.qaLength === 5 ? QUICK_5_IDS[currentIdx] : DEFAULT_10_IDS[currentIdx]) ?? 0;
  const isSwapped = currentQId !== standardIdForSlot;

  const answeredStats = useMemo(() => {
    let validCount = 0;
    let totalChars = 0;
    for (const qId of draft.order) {
      const len = (draft.answersByQuestion[qId] ?? "").trim().length;
      totalChars += len;
      if (len >= QA_MIN_LEN) validCount += 1;
    }
    return { validCount, totalChars };
  }, [draft]);

  // Neutral writing rhythm telemetry only (no cognitive-function spoilers during answering to prevent reactivity bias)
  const currentSentenceCount = useMemo(() => {
    const trimmed = currentAnswer.trim();
    if (trimmed.length < 4) return 0;
    return segmentSentencesWithOffsets(trimmed).length;
  }, [currentAnswer]);

  const handleModeLengthSwitch = (len: 5 | 10) => {
    if (draft.qaLength === len) return;
    const targetOrder = len === 5 ? [...QUICK_5_IDS] : [...DEFAULT_10_IDS];
    setDraft((prev) => ({
      ...prev,
      batteryVersion: BATTERY_VERSION,
      qaLength: len,
      order: targetOrder,
      current: Math.min(prev.current, len - 1),
    }));
  };

  const handleSwapQuestion = (sameAxisOnly: boolean) => {
    const usedSet = new Set(draft.order);
    const unused = QUESTION_BANK.filter((q) => !usedSet.has(q.id));
    if (unused.length === 0) return;

    let candidates = unused;
    if (sameAxisOnly) {
      const axis = currentQuestion.targetAxis;
      const hasSpecificAxis = Boolean(axis && axis !== "综合");
      if (hasSpecificAxis) {
        // Priority 1: exact same targetAxis AND same category
        const exactBoth = unused.filter(
          (q) => q.targetAxis === axis && q.category === currentQuestion.category
        );
        // Priority 2: exact same targetAxis (preserves 4-axis psychometric balance!)
        const sameAxis = unused.filter((q) => q.targetAxis === axis);
        // Priority 3: fallback to same category only if same-axis pool is exhausted
        const sameCat = unused.filter((q) => q.category === currentQuestion.category);
        candidates =
          exactBoth.length > 0
            ? exactBoth
            : sameAxis.length > 0
              ? sameAxis
              : sameCat.length > 0
                ? sameCat
                : unused;
      } else {
        const sameCat = unused.filter((q) => q.category === currentQuestion.category);
        candidates = sameCat.length > 0 ? sameCat : unused;
      }
    }

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setDraft((prev) => {
      const nextOrder = [...prev.order];
      nextOrder[currentIdx] = pick.id;
      return { ...prev, order: nextOrder };
    });
  };

  const handleRestoreStandard = () => {
    setDraft((prev) => {
      const nextOrder = [...prev.order];
      nextOrder[currentIdx] = standardIdForSlot;
      return { ...prev, order: nextOrder };
    });
  };

  const handleAnswerChange = (val: string) => {
    const clipped = val.slice(0, QA_MAX_LEN);
    setDraft((prev) => ({
      ...prev,
      answersByQuestion: {
        ...prev.answersByQuestion,
        [currentQId]: clipped,
      },
      questionTextSnapshots: {
        ...(prev.questionTextSnapshots ?? {}),
        [currentQId]: currentQuestion.text,
      },
    }));
  };

  const handleNext = useCallback(() => {
    if (currentIdx < draft.order.length - 1) {
      setDraft((prev) => ({ ...prev, current: currentIdx + 1 }));
    } else {
      setReviewOpen(true);
    }
  }, [currentIdx, draft.order.length]);

  const handleClearAll = async () => {
    await clearDraft("qa");
    setDraft(createEmptyDraft("qa", draft.qaLength));
    setLegacyBannerDismissed(false);
    setSavedNotice("已清空全部草稿");
  };

  const handleUpgradeToBalancedBattery = async () => {
    await clearDraft("qa");
    const fresh = createEmptyDraft("qa", draft.qaLength);
    setDraft(fresh);
    setLegacyBannerDismissed(true);
    setSavedNotice("已切换至新版四轴均衡题库");
  };

  const isLegacyDraft =
    hydrated &&
    ((draft.batteryVersion ?? 1) < BATTERY_VERSION ||
      (!draft.order.some((id) => id >= 102) && answeredStats.totalChars > 0));
  const hasRevisedPromptInLegacy =
    isLegacyDraft &&
    Object.keys(LEGACY_REVISED_PROMPT_TEXT).some(
      (idStr) =>
        draft.order.includes(Number(idStr)) &&
        (draft.answersByQuestion[Number(idStr)] ?? "").trim().length > 0
    );

  const handleSubmit = () => {
    const entries = draft.order
      .map((qId) => {
        const q = getQuestionById(qId);
        const answer = (draft.answersByQuestion[qId] ?? "").trim();
        const snappedText = draft.questionTextSnapshots?.[qId];
        return {
          questionId: qId,
          questionText: snappedText || q?.text || `问题 #${qId}`,
          answer,
        };
      })
      .filter((e) => e.answer.length > 0);

    if (entries.length === 0) return;

    const runId = savePendingRun({
      mode: "qa",
      qaLength: draft.qaLength,
      entries,
    });
    setReviewOpen(false);
    router.push(`/result?run=1&rid=${encodeURIComponent(runId)}`);
  };

  const [llmCfg, setLlmCfg] = useState<ReturnType<typeof loadLlmConfig> | null>(null);
  useEffect(() => {
    setLlmCfg(loadLlmConfig());
  }, [reviewOpen]);

  return (
    <AppShell
      pageTitle="情景与思辨简答"
      pageSubtitle="均衡涵盖日常精力恢复、做事习惯、关系决策与开放思辨。像平时聊天一样写出真实做法与想法，系统会在交卷后做双盲独立解析。"
      headerRight={
        <div className="inline-flex rounded border border-[#c5c7cb] bg-white/75 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => handleModeLengthSwitch(5)}
            className={`rounded px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
              draft.qaLength === 5
                ? "bg-[#0a0b0a] text-[#f7f7f7]"
                : "text-[#404040] hover:text-[#0a0b0a]"
            }`}
          >
            5 题快速版
          </button>
          <button
            type="button"
            onClick={() => handleModeLengthSwitch(10)}
            className={`rounded px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
              draft.qaLength === 10
                ? "bg-[#0a0b0a] text-[#f7f7f7]"
                : "text-[#404040] hover:text-[#0a0b0a]"
            }`}
          >
            10 题完整版
          </button>
        </div>
      }
    >
      {/* Legacy battery upgrade banner */}
      {isLegacyDraft && !legacyBannerDismissed && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#0a0b0a] bg-[#f7f7f7] px-4 py-3 text-xs text-[#262626]">
          <div className="space-y-0.5 max-w-2xl">
            <p className="font-bold text-[#0a0b0a]">
              检测到你本机保留的是旧版纯哲学题库草稿（建议切换新版四轴均衡题）
            </p>
            <p className="text-[#404040] leading-relaxed">
              旧版题序缺少日常社交充电（I/E）与计划收束（J/P）情景题，容易让 INFJ/INTJ/INFP/INTP 在中轴处互相串型。
              {hasRevisedPromptInLegacy
                ? " 已自动锁定旧版修订题干，避免旧答案与新题干错配。"
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUpgradeToBalancedBattery}
              className="rounded bg-[#0a0b0a] px-3 py-1.5 font-semibold text-[#f7f7f7] hover:bg-[#262626] transition-colors cursor-pointer"
            >
              一键切换新版 {draft.qaLength} 题
            </button>
            <button
              type="button"
              onClick={() => setLegacyBannerDismissed(true)}
              className="rounded border border-[#c5c7cb] px-2.5 py-1.5 font-medium text-[#595b5e] hover:text-[#0a0b0a] transition-colors cursor-pointer"
            >
              继续旧草稿
            </button>
          </div>
        </div>
      )}

      {/* Segmented progress bar */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs text-[#595b5e] tabular-nums">
          <span>
            第 <strong className="text-[#0a0b0a]">{currentIdx + 1}</strong> / {draft.order.length} 题 · 已写满{" "}
            <strong className="text-[#0a0b0a]">{answeredStats.validCount}</strong> 题 · 共{" "}
            <strong className="text-[#0a0b0a]">{answeredStats.totalChars}</strong> 字
          </span>
          <span>{savedNotice}</span>
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${draft.order.length}, 1fr)` }}>
          {draft.order.map((qId, idx) => {
            const len = (draft.answersByQuestion[qId] ?? "").trim().length;
            const ok = len >= QA_MIN_LEN;
            const active = idx === currentIdx;
            return (
              <button
                key={`${qId}-${idx}`}
                type="button"
                aria-label={`跳到第 ${idx + 1} 题`}
                onClick={() => setDraft((prev) => ({ ...prev, current: idx }))}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  active
                    ? "bg-[#0a0b0a]"
                    : ok
                      ? "bg-[#63666c]"
                      : len > 0
                        ? "bg-[#bcbcbf]"
                        : "bg-[#dfe0e3]"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Main Writing Chamber + Sticky Answer Sheet */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Writing Card */}
        <div className="lg:col-span-8 flex flex-col border border-[#d8dadd] bg-white/80 rounded-md p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e6e8] pb-4">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#0a0b0a] px-2.5 py-0.5 text-[11px] font-bold">
                Q{String(currentIdx + 1).padStart(2, "0")}
              </span>
              <span className="rounded-full border border-[#d0d2d6] px-2.5 py-0.5 text-[11px] font-medium text-[#404040]">
                {currentQuestion.category}
              </span>
              {currentQuestion.isStandard && (
                <span className="text-[11px] text-[#595b5e]">精选题目</span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleSwapQuestion(true)}
                className="inline-flex items-center gap-1 rounded border border-[#c5c7cb] px-2.5 py-1 font-medium text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                换一道类似题
              </button>
              {isSwapped && (
                <button
                  type="button"
                  onClick={handleRestoreStandard}
                  className="inline-flex items-center gap-1 rounded border border-[#c5c7cb] px-2.5 py-1 font-medium text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  换回原题
                </button>
              )}
            </div>
          </div>

          <div key={`${currentIdx}-${currentQId}`} className="sheet-slip-in">
            <h2
              className="mt-5 mb-0 text-xl font-extrabold leading-snug tracking-tight text-[#0a0b0a] sm:text-2xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {draft.questionTextSnapshots?.[currentQId] || currentQuestion.text}
            </h2>
            {currentQuestion.desc && (
              <p className="mt-2.5 mb-0 rounded border border-[#d8dadd] bg-[#f7f7f7] px-3.5 py-2.5 text-xs leading-relaxed text-[#404040]">
                {currentQuestion.desc}
              </p>
            )}
          </div>

          <div className="mt-5 flex-1">
            <textarea
              value={currentAnswer}
              onChange={(e) => handleAnswerChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleNext();
                }
              }}
              rows={9}
              placeholder="像平时聊天或写日记那样直接写下想法就好，没有标准答案。建议每题写 20 字以上（按 Ctrl/Cmd + Enter 切下一题）……"
              className="w-full resize-y rounded-md border border-[#c5c7cb] bg-[#fcfcfb] p-4 text-[15px] leading-8 text-[#0a0b0a] focus:border-[#0a0b0a] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Footer Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e6e8] pt-4">
            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
              <span
                className={
                  currentAnswer.trim().length >= QA_MIN_LEN
                    ? "font-semibold text-[#0a0b0a]"
                    : "text-[#595b5e]"
                }
              >
                {currentAnswer.trim().length} / {QA_MAX_LEN} 字
                {currentAnswer.trim().length < QA_MIN_LEN && `（建议 ≥ ${QA_MIN_LEN} 字）`}
              </span>
              {currentSentenceCount > 0 && (
                <span className="rounded-full border border-[#d8dadd] bg-[#f7f7f7] px-2.5 py-0.5 text-[11px] text-[#595b5e]">
                  已写 {currentSentenceCount} 句 · 作答中隐藏实时偏向，避免干扰自然表达
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setDraft((prev) => ({ ...prev, current: currentIdx - 1 }))}
                className="ink-press inline-flex items-center gap-1 rounded border border-[#c5c7cb] px-3.5 py-2 text-xs font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] disabled:opacity-35 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                上一题
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="ink-press inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] cursor-pointer"
              >
                {currentIdx < draft.order.length - 1 ? (
                  <>
                    下一题
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    核对并生成报告
                    <Send className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Answer Sheet Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="border border-[#d8dadd] bg-white/75 rounded-md p-5">
            <div className="flex items-center justify-between border-b border-[#e5e6e8] pb-3">
              <h3 className="m-0 text-sm font-bold">答题进度</h3>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 text-[11px] text-[#595b5e] hover:text-[#0a0b0a] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                清空重写
              </button>
            </div>

            <div className="mt-3 space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {draft.order.map((qId, idx) => {
                const q = getQuestionById(qId);
                const len = (draft.answersByQuestion[qId] ?? "").trim().length;
                const ok = len >= QA_MIN_LEN;
                const active = idx === currentIdx;
                return (
                  <button
                    key={`${qId}-${idx}`}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, current: idx }))}
                    className={`w-full flex items-start justify-between gap-2 rounded border px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                        : "border-[#e5e6e8] bg-[#f7f7f7]/70 text-[#0a0b0a] hover:border-[#0a0b0a]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        <span>Q{String(idx + 1).padStart(2, "0")}</span>
                        <span
                          className={active ? "text-[#bcbcbf] font-normal" : "text-[#595b5e] font-normal"}
                        >
                          {q?.category}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 truncate text-xs ${
                          active ? "text-[#f7f7f7]" : "text-[#404040]"
                        }`}
                      >
                        {q?.text}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1 pt-0.5 text-[11px] tabular-nums">
                      <span className={active ? "text-[#c5c7cb]" : "text-[#595b5e]"}>{len}字</span>
                      {ok && (
                        <Check
                          className={`h-3.5 w-3.5 ${active ? "text-[#f7f7f7]" : "text-[#0a0b0a]"}`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={answeredStats.totalChars < 20}
              onClick={() => setReviewOpen(true)}
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded bg-[#0a0b0a] py-2.5 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              生成性格报告（已写 {answeredStats.validCount}/{draft.order.length} 题）
            </button>
            <p className="mt-2 mb-0 text-[11px] leading-relaxed text-[#595b5e]">
              不用全部答完也可以提前生成；回答越真实具体，报告就越贴近你。
            </p>
          </div>
        </aside>
      </div>

      {/* Pre-submit Review Modal */}
      {reviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0b0a]/30 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setReviewOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-md border border-[#0a0b0a] bg-[#f7f7f7] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="m-0 text-xl font-extrabold">准备好生成性格报告了吗？</h3>
            <div className="mt-4 space-y-2 border-y border-[#d8dadd] py-3.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#595b5e]">已作答题目</span>
                <span className="font-bold">
                  {
                    draft.order.filter(
                      (id) => (draft.answersByQuestion[id] ?? "").trim().length > 0
                    ).length
                  }{" "}
                  题（写满建议字数 {answeredStats.validCount} 题）
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#595b5e]">总字数</span>
                <span className="font-bold">{answeredStats.totalChars} 字</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#595b5e]">文风与逐句拆解</span>
                <span className="font-bold">即时生成</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#595b5e]">AI 深度解读</span>
                <span className="font-bold">
                  {llmCfg && !llmCfg.enabled
                    ? "已关闭"
                    : llmCfg?.useCustomKey && llmCfg?.apiKey
                      ? "使用自定义密钥"
                      : "使用默认服务"}
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="rounded border border-[#c5c7cb] px-4 py-2 text-xs font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] cursor-pointer"
              >
                再补充几句
              </button>
              <button
                type="button"
                disabled={answeredStats.totalChars < 15}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-5 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                生成报告
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function QaPage() {
  return (
    <Suspense
      fallback={
        <AppShell pageTitle="哲学简答测试" pageSubtitle="正在恢复上次的草稿……">
          <div className="py-16 text-center text-xs text-[#595b5e]">加载中…</div>
        </AppShell>
      }
    >
      <QaWorkspaceInner />
    </Suspense>
  );
}
