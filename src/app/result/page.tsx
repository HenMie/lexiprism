"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toPng } from "html-to-image";
import {
  MessageSquare,
  Download,
  Edit3,
  FileJson,
  Sparkles,
  ChevronDown,
  Layers,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  Share2,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BorderlineClarifierCard } from "@/components/BorderlineClarifierCard";
import { FollowUpChatDrawer } from "@/components/FollowUpChatDrawer";
import { OpticalReflectionCanvas } from "@/components/OpticalReflectionCanvas";
import { ResultPosterCard } from "@/components/ResultPosterCard";
import { SelfReportCalibrationCard } from "@/components/SelfReportCalibrationCard";
import { StormCondensationOverlay } from "@/components/StormCondensationOverlay";
import { createDemoReport } from "@/lib/demoReport";

const CognitivePrism3D = dynamic(
  () => import("@/components/CognitivePrism3D").then((m) => m.CognitivePrism3D),
  { ssr: false }
);
import { useAnimatedNumber } from "@/lib/motion";
import { encodeSharePayload } from "@/lib/shareCodec";
import {
  clearPendingRun,
  getReportById,
  listReports,
  loadLlmConfig,
  loadPendingRun,
  saveReport,
  seedDraftFromReport,
} from "@/lib/storage";
import { FUNCTION_META, MBTI_PROFILES } from "@/data/mbtiProfiles";
import type {
  AnalysisMode,
  CognitiveFunction,
  FusedReport,
  MbtiCode,
  PartialSemanticStream,
  SentenceAttribution,
  StylometricEngineResult,
} from "@/types/aimbti";

function renderHighlightedText(
  answer: string,
  attributions: SentenceAttribution[],
  activeId: string | null,
  onSelect: (attr: SentenceAttribution) => void
) {
  if (attributions.length === 0) return <span>{answer}</span>;
  const sorted = [...attributions].sort((a, b) => a.start - b.start);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const attr of sorted) {
    if (attr.start > cursor) {
      nodes.push(<span key={`gap-${cursor}`}>{answer.slice(cursor, attr.start)}</span>);
    }
    const isActive = activeId === attr.id;
    const isSupport = attr.polarityTowardTop1 === "support";
    const isOppose = attr.polarityTowardTop1 === "oppose";
    const alpha = Math.round(attr.strength * 16);

    nodes.push(
      <button
        key={attr.id}
        type="button"
        onClick={() => onSelect(attr)}
        className={`inline text-left rounded-[2px] px-0.5 py-0.5 transition-all cursor-pointer border-0 align-baseline ${
          isActive ? "ring-1 ring-[#0a0b0a] font-semibold" : ""
        }`}
        style={{
          backgroundColor: isActive
            ? "rgba(10, 11, 10, 0.14)"
            : isSupport
              ? `rgba(10, 11, 10, ${alpha / 100})`
              : isOppose
                ? `rgba(127, 127, 127, ${alpha / 100})`
                : "transparent",
          borderBottom: isSupport
            ? "2px solid #0a0b0a"
            : isOppose
              ? "2px dashed #595b5e"
              : "1px dotted #c5c7cb",
        }}
      >
        {answer.slice(attr.start, attr.end)}
      </button>
    );
    cursor = Math.max(cursor, attr.end);
  }

  if (cursor < answer.length) {
    nodes.push(<span key="tail">{answer.slice(cursor)}</span>);
  }
  return nodes;
}

function ResultWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [report, setReport] = useState<FusedReport | null>(null);
  const [liveEngine1, setLiveEngine1] = useState<StylometricEngineResult | null>(null);
  const [partialEngine2, setPartialEngine2] = useState<PartialSemanticStream | null>(null);
  const [streamStage, setStreamStage] = useState<string>("");
  const [streamChars, setStreamChars] = useState<number>(0);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [emptyState, setEmptyState] = useState<boolean>(false);

  const [viewedMbti, setViewedMbti] = useState<MbtiCode>("INTP");
  const [activeQIdx, setActiveQIdx] = useState<number>(0);
  const [activeSentenceId, setActiveSentenceId] = useState<string | null>(null);
  const [showAll16, setShowAll16] = useState<boolean>(false);
  const [showDanmu, setShowDanmu] = useState<boolean>(true);
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);
  const [stormChars, setStormChars] = useState<string[]>([]);

  const posterRef = useRef<HTMLDivElement>(null);
  const inFlightRunKeyRef = useRef<string | null>(null);
  const currentReportRef = useRef<FusedReport | null>(null);
  const viewSeqRef = useRef<number>(0);

  // Load explicit demo, saved ID, live SSE dual-engine run, or user's latest real report.
  // NEVER silently fall back to built-in demo answers when a live run or saved ID is requested.
  useEffect(() => {
    const isDemo = searchParams.get("demo") === "1";
    const id = searchParams.get("id");
    const run = searchParams.get("run") === "1";
    const rid = searchParams.get("rid");

    if (isDemo) {
      inFlightRunKeyRef.current = null;
      viewSeqRef.current += 1;
      const demo = createDemoReport();
      currentReportRef.current = demo;
      setEmptyState(false);
      setIsStreaming(false);
      setLiveEngine1(null);
      setPartialEngine2(null);
      setStreamError(null);
      setReport(demo);
      setViewedMbti(demo.topMbti);
      setActiveQIdx(0);
      setActiveSentenceId(demo.engine1.perQuestion[0]?.attributions[0]?.id ?? null);
      return;
    }

    if (id) {
      inFlightRunKeyRef.current = null;
      // Preserve freshly completed in-memory report when replaceState updates ?id=<finalReport.id>
      if (currentReportRef.current?.id === id) {
        setEmptyState(false);
        setStreamError(null);
        return;
      }
      const mySeq = ++viewSeqRef.current;
      setEmptyState(false);
      setIsStreaming(false);
      setLiveEngine1(null);
      setPartialEngine2(null);
      setStreamError(null);
      getReportById(id).then((found) => {
        if (viewSeqRef.current !== mySeq) return;
        if (found) {
          currentReportRef.current = found;
          setReport(found);
          setViewedMbti(found.topMbti);
          setActiveQIdx(0);
          setActiveSentenceId(found.engine1.perQuestion[0]?.attributions[0]?.id ?? null);
        } else {
          currentReportRef.current = null;
          setReport(null);
          setStreamError("没有在本机记录中找到这份报告，可能已被删除或浏览器清理了本机缓存。");
        }
      });
      return;
    }

    if (run) {
      const runKey = rid || "__legacy__";
      // Critical guard: return early if this exact run is already in flight (StrictMode / searchParams re-emit)
      if (inFlightRunKeyRef.current === runKey) {
        return;
      }

      const payload = loadPendingRun(rid);
      if (!payload || payload.entries.length === 0) {
        inFlightRunKeyRef.current = null;
        viewSeqRef.current += 1;
        currentReportRef.current = null;
        setReport(null);
        setLiveEngine1(null);
        setPartialEngine2(null);
        setIsStreaming(false);
        setEmptyState(false);
        setStreamError(
          "未找到待分析的作答内容（可能页面刷新或浏览器清空了临时缓存）。你的作答草稿仍保存在本机，请返回测试页重新提交，或在历史记录中查看已保存报告。"
        );
        return;
      }

      inFlightRunKeyRef.current = runKey;
      const mySeq = ++viewSeqRef.current;

      // Clear any previous/demo report before streaming user's real answers
      currentReportRef.current = null;
      setReport(null);
      setLiveEngine1(null);
      setPartialEngine2(null);
      setEmptyState(false);
      setStreamError(null);
      setActiveQIdx(0);
      setActiveSentenceId(null);

      // Extract real user characters for the condensation storm animation
      const joined = payload.entries.map((e) => e.answer).join("");
      const chars = Array.from(joined.replace(/\s+/g, "")).slice(0, 48);
      setStormChars(chars);

      setIsStreaming(true);
      setStreamStage("正在细读你的文字与表达节奏…");

      const executeStream = async () => {
        try {
          const llm = loadLlmConfig();
          const res = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: payload.mode,
              qaLength: payload.qaLength,
              entries: payload.entries,
              llm,
            }),
          });

          if (!res.ok || !res.body) {
            const errBody = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(errBody.error || "生成报告时遇到网络波动，请稍后重试");
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buf = "";
          let currentEvent = "message";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (viewSeqRef.current !== mySeq) return;
            buf += decoder.decode(value, { stream: true });
            const blocks = buf.split("\n\n");
            buf = blocks.pop() ?? "";

            for (const block of blocks) {
              const lines = block.split("\n");
              let ev = currentEvent;
              let dataStr = "";
              for (const line of lines) {
                if (line.startsWith("event:")) ev = line.slice(6).trim();
                else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
              }
              if (!dataStr) continue;
              const parsed = JSON.parse(dataStr);

              if (viewSeqRef.current !== mySeq) return;

              if (ev === "stage") {
                setStreamStage(parsed.message ?? "");
              } else if (ev === "engine1") {
                const e1 = parsed as StylometricEngineResult;
                setLiveEngine1(e1);
                setViewedMbti(e1.top3[0].mbti);
                setActiveSentenceId(e1.perQuestion[0]?.attributions[0]?.id ?? null);
              } else if (ev === "delta") {
                setStreamChars(Number(parsed.chars ?? 0));
              } else if (ev === "partial") {
                setPartialEngine2(parsed as PartialSemanticStream);
              } else if (ev === "complete") {
                const finalReport = parsed as FusedReport;
                currentReportRef.current = finalReport;
                setPartialEngine2(null);
                setReport(finalReport);
                setViewedMbti(finalReport.topMbti);
                setActiveQIdx(0);
                setActiveSentenceId(
                  finalReport.engine1.perQuestion[0]?.attributions[0]?.id ?? null
                );
                await saveReport(finalReport);
                clearPendingRun(payload.runId);
                inFlightRunKeyRef.current = null;
                window.history.replaceState(
                  null,
                  "",
                  `/result?id=${encodeURIComponent(finalReport.id)}`
                );
              } else if (ev === "error") {
                throw new Error(parsed.message || "报告生成中断，请稍后重试");
              }
            }
          }
        } catch (err) {
          if (viewSeqRef.current !== mySeq) return;
          inFlightRunKeyRef.current = null;
          setStreamError(err instanceof Error ? err.message : "生成报告时出现异常，请稍后重试");
        } finally {
          if (viewSeqRef.current === mySeq) {
            setIsStreaming(false);
          }
        }
      };

      void executeStream();
      return;
    }

    // Bare /result (no demo, id, or run): load user's latest real saved report if available;
    // otherwise show an explicit empty prompt instead of silently injecting fake demo answers.
    inFlightRunKeyRef.current = null;
    const mySeq = ++viewSeqRef.current;
    setIsStreaming(false);
    setLiveEngine1(null);
    setPartialEngine2(null);
    setStreamError(null);
    listReports().then((all) => {
      if (viewSeqRef.current !== mySeq) return;
      const latestReal = all.find((r) => !r.isDemo);
      if (latestReal) {
        currentReportRef.current = latestReal;
        setEmptyState(false);
        setReport(latestReal);
        setViewedMbti(latestReal.topMbti);
        setActiveQIdx(0);
        setActiveSentenceId(latestReal.engine1.perQuestion[0]?.attributions[0]?.id ?? null);
        window.history.replaceState(
          null,
          "",
          `/result?id=${encodeURIComponent(latestReal.id)}`
        );
      } else {
        currentReportRef.current = null;
        setReport(null);
        setEmptyState(true);
      }
    });
  }, [searchParams]);

  const activeEngine1 = report?.engine1 ?? liveEngine1;
  const activeSnapshot = activeEngine1?.perQuestion[activeQIdx] ?? null;

  const activeSentence = useMemo(() => {
    if (!activeSnapshot) return null;
    return (
      activeSnapshot.attributions.find((a) => a.id === activeSentenceId) ??
      activeSnapshot.attributions[0] ??
      null
    );
  }, [activeSnapshot, activeSentenceId]);

  const activeProfile = MBTI_PROFILES[viewedMbti];

  const viewedProbTarget =
    (((report?.fusedProbabilities ?? activeEngine1?.probabilities)?.find(
      (p) => p.mbti === viewedMbti
    )?.probability ?? 0) * 100);
  const animViewedProb = useAnimatedNumber(viewedProbTarget, 440);
  const animConsensus = useAnimatedNumber(report?.consensusScore ?? 0, 560);

  const handleReEdit = async () => {
    if (!report) return;
    if (report.isDemo) {
      router.push("/qa");
      return;
    }
    await seedDraftFromReport(report);
    router.push(report.mode === "style" ? "/style" : "/qa");
  };

  const handleExportPng = async () => {
    if (!posterRef.current || !report || exportingPng) return;
    setExportingPng(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2,
        backgroundColor: "#f7f7f7",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `lexiprism-${report.topMbti}-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lexiprism-${report.topMbti}-${report.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyShareLink = async () => {
    if (!report || typeof window === "undefined") return;
    const token = encodeSharePayload(report);
    const shareUrl = `${window.location.origin}/share#${token}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2200);
    } catch {
      window.prompt("复制下方无状态分享链接（可发给朋友合盘）：", shareUrl);
    }
  };

  const primaryReportMbti = report?.topMbti ?? activeEngine1?.top3[0]?.mbti;
  const isComparingOtherType = Boolean(primaryReportMbti && viewedMbti !== primaryReportMbti);
  const diffAxesBetweenViewedAndPrimary = useMemo(() => {
    if (!primaryReportMbti || viewedMbti === primaryReportMbti) return [];
    const labels = ["I/E", "S/N", "F/T", "P/J"];
    const diffs: string[] = [];
    for (let i = 0; i < 4; i++) {
      if (viewedMbti[i] !== primaryReportMbti[i]) {
        diffs.push(`${labels[i]}（${primaryReportMbti[i]} ↔ ${viewedMbti[i]}）`);
      }
    }
    return diffs;
  }, [viewedMbti, primaryReportMbti]);

  const effectiveHeadline =
    report?.engine2.headline || partialEngine2?.headline || activeProfile.oneLiner;
  const effectiveDeepNarrative =
    report?.engine2.deepNarrative || partialEngine2?.deepNarrative || activeProfile.summary;
  const effectiveBlindSpot =
    report?.engine2.blindSpotReflection || partialEngine2?.blindSpotReflection;
  const effectiveEvidence =
    report?.engine2.evidence && report.engine2.evidence.length > 0
      ? report.engine2.evidence
      : partialEngine2?.evidence && partialEngine2.evidence.length > 0
        ? partialEngine2.evidence
        : undefined;
  const effectiveAxisReasoning =
    report?.engine2.axisReasoning ?? partialEngine2?.axisReasoning;
  const effectiveE2Axis = report?.engine2.axisScores ?? partialEngine2?.axisScores;

  const consciousStack = activeProfile.stack;
  const shadowMap: Record<CognitiveFunction, CognitiveFunction> = {
    Ti: "Te",
    Te: "Ti",
    Fi: "Fe",
    Fe: "Fi",
    Ni: "Ne",
    Ne: "Ni",
    Si: "Se",
    Se: "Si",
  };
  const shadowStack = consciousStack.map((fn) => shadowMap[fn]);

  return (
    <AppShell
      pageTitle={
        report?.isDemo
          ? "性格解析报告（示例）"
          : isStreaming
            ? "正在生成你的性格报告"
            : "你的性格解析报告"
      }
      pageSubtitle={
        report?.isDemo
          ? "这是一份完整互动示例，点击任意句子或类型即可体验各项功能，也可随时从导航开始属于你的测试。"
          : "结合你的字面表达与深层思路，从四维倾向、荣格八维与逐句细节为你勾勒性格底色。"
      }
      headerRight={
        report ? (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[#0a0b0a] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] transition-colors cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              继续追问 AI
            </button>
            {report.isDemo ? (
              <Link
                href="/qa"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#0a0b0a] bg-white/90 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#0a0b0a] hover:text-[#f7f7f7] transition-colors"
              >
                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                开始我的测试
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void handleReEdit()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#c5c7cb] bg-white/80 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-[#0a0b0a] hover:border-[#0a0b0a] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                修改重测
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#c5c7cb] bg-white/80 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-[#0a0b0a] hover:border-[#0a0b0a] cursor-pointer"
              title="复制无状态分享链接，朋友打开即可与你双人合盘"
            >
              {copiedShareLink ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  已复制合盘链接
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  分享 / 合盘
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleExportPng()}
              disabled={exportingPng}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#c5c7cb] bg-white/80 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-[#0a0b0a] hover:border-[#0a0b0a] disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              {exportingPng ? "生成中…" : "保存海报"}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              aria-label="导出完整数据文件"
              className="inline-flex items-center justify-center rounded border border-[#c5c7cb] bg-white/80 px-2 py-1.5 sm:px-2.5 sm:py-2 text-xs font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] cursor-pointer"
              title="导出完整数据文件"
            >
              <FileJson className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : undefined
      }
    >
      {/* Live status bar + Character Condensation */}
      {isStreaming && (
        <section className="mb-6 overflow-hidden rounded-md border border-[#0a0b0a] bg-white/85 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-[#0a0b0a]" />
              <span className="text-sm font-bold">{streamStage || "正在细读你的文字…"}</span>
            </div>
            <div className="text-xs font-semibold text-[#595b5e] tabular-nums">
              {liveEngine1 ? "文风分析已就绪" : "正在阅读你的作答"}
              {partialEngine2?.deepNarrative
                ? " · 深度解读实时生成中…"
                : partialEngine2?.evidence?.length
                  ? ` · 已核验 ${partialEngine2.evidence.length} 条原话线索…`
                  : streamChars > 0
                    ? ` · 正在推演（${streamChars} 字）…`
                    : ""}
            </div>
          </div>

          {stormChars.length > 0 && (
            <div className="mt-3 border-t border-[#e5e6e8] pt-2">
              <StormCondensationOverlay
                chars={stormChars}
                active={isStreaming}
                streamChars={streamChars}
                emergingMbti={
                  partialEngine2?.primaryMbti || liveEngine1?.top3[0]?.mbti
                }
              />
            </div>
          )}
        </section>
      )}

      {streamError && (
        <div className="mb-6 flex items-start gap-2.5 rounded-md border border-[#0a0b0a] bg-white p-4 text-xs text-[#0a0b0a]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <div className="font-bold">加载异常</div>
            <p className="mt-1 mb-0 text-[#404040]">{streamError}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/qa"
                className="rounded bg-[#0a0b0a] px-3 py-1.5 font-semibold text-[#f7f7f7] no-underline"
              >
                返回哲学简答
              </Link>
              <Link
                href="/style"
                className="rounded border border-[#c5c7cb] bg-white px-3 py-1.5 font-semibold text-[#0a0b0a] no-underline hover:border-[#0a0b0a]"
              >
                返回文字速测
              </Link>
              <Link
                href="/history"
                className="rounded border border-[#c5c7cb] bg-white px-3 py-1.5 font-semibold text-[#0a0b0a] no-underline hover:border-[#0a0b0a]"
              >
                查看历史记录
              </Link>
            </div>
          </div>
        </div>
      )}

      {emptyState && !activeEngine1 && !streamError && !isStreaming && (
        <section className="mb-6 rounded-md border border-[#d8dadd] bg-white/85 p-8 text-center">
          <div className="text-base font-extrabold text-[#0a0b0a]">还没有属于你的性格解析报告</div>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#595b5e]">
            回答几道情景思辨简答，或粘贴一段你平时写过的文字，即可生成完整的双引擎性格解析与逐句拆解。
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/qa"
              className="rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
            >
              开始哲学简答
            </Link>
            <Link
              href="/style"
              className="rounded border border-[#0a0b0a] bg-white px-4 py-2 text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#f7f7f7]"
            >
              粘贴文字速测
            </Link>
            <Link
              href="/result?demo=1"
              className="rounded border border-[#c5c7cb] bg-white px-4 py-2 text-xs font-semibold text-[#404040] no-underline hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
            >
              预览示例报告（非本人作答）
            </Link>
          </div>
        </section>
      )}

      {activeEngine1 && (
        <div className="space-y-7">
          {/* 1. Monumental Portrait Header + Centerpiece 3D Dual-Layer Cognitive Crystal + Top-3 Switcher */}
          <section className="relative overflow-hidden rounded-md border border-[#d8dadd] bg-white/80 p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span
                    className="inline-flex text-6xl font-bold leading-none tracking-tight text-[#0a0b0a] sm:text-7xl overflow-hidden"
                    style={{ fontFamily: "var(--font-condensed)" }}
                  >
                    {viewedMbti.split("").map((ch, idx) => (
                      <span
                        key={`${idx}-${ch}`}
                        className="glyph-slot-condense"
                        style={{ animationDelay: `${idx * 40}ms` }}
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                  <span
                    key={activeProfile.title}
                    className="sheet-slip-in text-3xl font-extrabold tracking-tight text-[#0a0b0a] sm:text-4xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {activeProfile.title}
                  </span>
                  <span className="text-lg font-bold tabular-nums text-[#595b5e]">
                    {animViewedProb.toFixed(1)}%
                  </span>
                </div>

                {/* Live Canvas2D horizontal-scanline optical water-ripple reflection */}
                <OpticalReflectionCanvas
                  code={viewedMbti}
                  title={activeProfile.title}
                  pulseKey={viewedMbti}
                  height={38}
                />

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-[#595b5e]">
                  <span>{activeProfile.nickname}</span>
                  <span>·</span>
                  <span>{activeProfile.enTitle}</span>
                  {(report?.sufficiency ?? activeEngine1.sufficiency) && (
                    <span
                      title={(report?.sufficiency ?? activeEngine1.sufficiency)?.note}
                      className="rounded-full border border-[#c5c7cb] bg-[#f7f7f7] px-2 py-0.5 text-[11px] font-semibold text-[#404040]"
                    >
                      {(report?.sufficiency ?? activeEngine1.sufficiency)?.label}
                    </span>
                  )}
                  {report?.isDemo && (
                    <span className="rounded-full border border-[#0a0b0a] px-2 py-0.5 text-[11px] font-semibold text-[#0a0b0a]">
                      示例预览
                    </span>
                  )}
                </div>

                {(report?.signalWeak ?? activeEngine1.signalWeak) ? (
                  <p className="mt-2.5 mb-0 rounded border border-[#d8dadd] bg-[#f7f7f7] px-3 py-2 text-[11px] leading-relaxed text-[#404040]">
                    当前文字在四维上的倾向整体较均衡，上方类型仅作温和初探；补充更具体的日常决策或精力恢复场景，轮廓会清晰得多。
                  </p>
                ) : (report?.borderlineAxes?.length ?? 0) >= 2 ? (
                  <p className="mt-2.5 mb-0 rounded border border-[#d8dadd] bg-[#f7f7f7] px-3 py-2 text-[11px] leading-relaxed text-[#404040]">
                    你的{" "}
                    <strong className="text-[#0a0b0a]">
                      {(report?.borderlineAxes ?? [])
                        .map((k) => ({ ie: "I/E", ns: "S/N", tf: "F/T", pj: "P/J" })[k])
                        .join("、")}
                    </strong>{" "}
                    维度落在近中轴弹性区（双面兼具或对应情景线索偏少），建议把右侧 Top-3 与下方近邻类型一并对照参考。
                  </p>
                ) : null}

                <p
                  key={effectiveHeadline}
                  className="sheet-slip-in mt-3 mb-0 border-l-2 border-[#0a0b0a] pl-3.5 text-sm font-bold leading-relaxed text-[#0a0b0a]"
                >
                  「{effectiveHeadline}」
                  {isStreaming && partialEngine2?.headline && !report && (
                    <span className="ml-1 inline-block h-3 w-1 animate-pulse bg-[#0a0b0a] align-middle" />
                  )}
                </p>

                {/* Explicit Top-2/Top-3 Preview Context Banner */}
                {isComparingOtherType && primaryReportMbti && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#0a0b0a] bg-[#f7f7f7] px-3 py-2 text-[11px] text-[#1c1d1e]">
                    <span>
                      正在预览近似候选 <strong className="text-[#0a0b0a]">{viewedMbti}</strong>
                      （与主结果 <strong>{primaryReportMbti}</strong> 相差{" "}
                      {diffAxesBetweenViewedAndPrimary.join("、")}）；下方深度解读与原话线索仍对应主结果{" "}
                      <strong>{primaryReportMbti}</strong>。
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewedMbti(primaryReportMbti)}
                      className="shrink-0 rounded bg-[#0a0b0a] px-2.5 py-1 text-[10px] font-semibold text-[#f7f7f7] hover:bg-[#242628] cursor-pointer"
                    >
                      返回主结果 {primaryReportMbti}
                    </button>
                  </div>
                )}
              </div>

              {/* Centerpiece Interactive 3D Dual-Layer Cognitive Ink Prism (Outer=Engine1 Mask, Inner=Engine2 Core) */}
              <div className="lg:col-span-3 flex flex-col items-center justify-center">
                <CognitivePrism3D
                  code={viewedMbti}
                  stack={activeProfile.stack}
                  engine1Axis={activeEngine1.axisScores}
                  engine2Axis={effectiveE2Axis ?? activeEngine1.axisScores}
                  jungianScores={report?.fusedJungian ?? activeEngine1.jungianScores}
                  consensusScore={report?.consensusScore ?? 85}
                  highlightFunction={activeSentence?.dominantFunction ?? null}
                  variant="report"
                />
              </div>

              {/* Top-3 Gradient Switcher */}
              <div className="lg:col-span-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#595b5e]">
                  <span>最贴近的三个类型（点击切换）</span>
                  <button
                    type="button"
                    onClick={() => setShowDanmu((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#595b5e] hover:text-[#0a0b0a] cursor-pointer"
                  >
                    {showDanmu ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {showDanmu ? "隐藏弹幕" : "显示弹幕"}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(report?.top3 ?? activeEngine1.top3).map((item, idx) => {
                    const active = viewedMbti === item.mbti;
                    return (
                      <button
                        key={item.mbti}
                        type="button"
                        onClick={() => setViewedMbti(item.mbti)}
                        className={`ink-press rounded border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                            : "border-[#d8dadd] bg-[#f7f7f7] text-[#0a0b0a] hover:border-[#0a0b0a]"
                        }`}
                      >
                        <div
                          className={`text-[10px] font-semibold ${
                            active ? "text-[#bcbcbf]" : "text-[#595b5e]"
                          }`}
                        >
                          TOP {idx + 1}
                        </div>
                        <div
                          className="mt-0.5 text-xl font-extrabold"
                          style={{ fontFamily: "var(--font-condensed)" }}
                        >
                          {item.mbti}
                        </div>
                        <div className="text-[11px] font-semibold tabular-nums">
                          {(item.probability * 100).toFixed(1)}%
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Playful ink-styled Danmaku Strip */}
            {showDanmu && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#e5e6e8] pt-4">
                {activeProfile.danmu.map((line, i) => (
                  <span
                    key={`${viewedMbti}-${i}`}
                    className="evidence-ink-in rounded-full border border-[#d8dadd] bg-[#f7f7f7] px-3 py-1 text-[11px] text-[#404040]"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    “{line}”
                  </span>
                ))}
              </div>
            )}

            {/* Consensus vs Divergence Bar */}
            {report && (
              <div className="mt-5 grid grid-cols-1 gap-4 rounded-md border border-[#d8dadd] bg-[#f7f7f7]/90 p-4 md:grid-cols-12 md:items-center">
                <div className="md:col-span-3 flex items-center gap-3">
                  <div className="text-3xl font-extrabold tabular-nums">
                    {Math.round(animConsensus)}%
                  </div>
                  <div className="text-[11px] leading-tight text-[#404040]">
                    <div className="font-bold text-[#0a0b0a]">
                      表里一致度
                      {report.engine2.blindEvaluated && (
                        <span className="ml-1.5 font-normal text-[#595b5e]">· 独立双盲</span>
                      )}
                    </div>
                    <div>
                      {report.engine1.vectorEnhanced ? "语义向量" : "文风"} {report.engine1.top3[0].mbti} ·{" "}
                      {report.engine2.primaryMbti ? `思路 ${report.engine2.primaryMbti}` : "仅前端分析"}
                    </div>
                    {report.fusionWeights && report.engine2.status === "ready" && (
                      <div
                        className="mt-0.5 text-[10px] text-[#595b5e] tabular-nums"
                        title={
                          report.axisFusionWeights
                            ? `分轴权重（引擎1）：I/E ${Math.round(
                                report.axisFusionWeights.ie.engine1 * 100
                              )}% · S/N ${Math.round(
                                report.axisFusionWeights.ns.engine1 * 100
                              )}% · F/T ${Math.round(
                                report.axisFusionWeights.tf.engine1 * 100
                              )}% · P/J ${Math.round(
                                report.axisFusionWeights.pj.engine1 * 100
                              )}%`
                            : undefined
                        }
                      >
                        分轴校准权重：{report.engine1.vectorEnhanced ? "向量" : "文风"}{" "}
                        {Math.round(report.fusionWeights.engine1 * 100)}% · 深度解读{" "}
                        {Math.round(report.fusionWeights.engine2 * 100)}%
                      </div>
                    )}
                  </div>
                </div>
                <div className="md:col-span-9 text-xs leading-relaxed text-[#404040] border-t border-[#d8dadd] pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-4">
                  <div className="font-semibold text-[#0a0b0a]">{report.divergenceNote}</div>
                  {report.engine2.surfaceVsCoreAnalysis && (
                    <p className="mt-1.5 mb-0 text-[#404040]">
                      {report.engine2.surfaceVsCoreAnalysis}
                    </p>
                  )}
                  {report.engine2.status !== "ready" && report.engine2.errorMessage && (
                    <p className="mt-1.5 mb-0 text-[#595b5e]">
                      注：{report.engine2.errorMessage}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 1.5 Adaptive Borderline-Axis Clarifier (CAT) */}
          {report && (
            <BorderlineClarifierCard
              report={report}
              onCalibrated={(updated) => {
                setReport(updated);
                setViewedMbti(updated.topMbti);
                setActiveQIdx(0);
                setActiveSentenceId(
                  updated.engine1.perQuestion[0]?.attributions[0]?.id ?? null
                );
              }}
            />
          )}

          {/* 2. 4-Axis Continuous Spectrum (Engine 1 vs Engine 2 vs Fused) + Deep Narrative */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 border border-[#d8dadd] bg-white/80 rounded-md p-6">
              <div className="flex items-center justify-between border-b border-[#e5e6e8] pb-3">
                <h2 className="m-0 text-sm font-extrabold">四维性格倾向</h2>
                <div className="flex items-center gap-2.5 text-[10px] text-[#595b5e]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full border border-[#0a0b0a] bg-white" />
                    {activeEngine1.vectorEnhanced ? "向量直觉" : "文风直觉"}
                  </span>
                  {effectiveE2Axis && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#0a0b0a]" />
                      深度解读
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-5">
                {(
                  [
                    { key: "ie", left: "I 内倾", right: "E 外倾" },
                    { key: "ns", left: "S 实感", right: "N 直觉" },
                    { key: "tf", left: "F 情感", right: "T 思考" },
                    { key: "pj", left: "P 感知", right: "J 判断" },
                  ] as const
                ).map((ax) => {
                  const fusedVal = (report?.fusedAxis ?? activeEngine1.axisScores)[ax.key];
                  const e1Val = activeEngine1.axisScores[ax.key];
                  const e2Val = effectiveE2Axis?.[ax.key];
                  const pct = Math.round(((fusedVal + 1) / 2) * 100);
                  const e1Pct = Math.round(((e1Val + 1) / 2) * 100);
                  const e2Pct = e2Val !== undefined ? Math.round(((e2Val + 1) / 2) * 100) : null;
                  const isBorderline = Math.abs(fusedVal) < 0.2;

                  return (
                    <div key={ax.key}>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-bold tabular-nums">
                        <span className={pct < 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                          {ax.left} {100 - pct}%
                        </span>
                        {isBorderline && (
                          <span className="rounded-full border border-[#d0d2d6] bg-[#f7f7f7] px-1.5 py-0.5 text-[10px] font-semibold text-[#595b5e]">
                            近中轴
                          </span>
                        )}
                        <span className={pct >= 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                          {pct}% {ax.right}
                        </span>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-[#e4e5e8]">
                        <div
                          className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                          style={{ left: "50%" }}
                        />
                        {/* Divergence tension bridge when Engine 1 and Engine 2 pull apart */}
                        {e2Pct !== null && Math.abs(e1Pct - e2Pct) >= 5 && (
                          <div
                            aria-hidden="true"
                            className="absolute top-1/2 -translate-y-1/2 border-t border-dashed border-[#595b5e]"
                            style={{
                              left: `${Math.min(e1Pct, e2Pct)}%`,
                              width: `${Math.abs(e1Pct - e2Pct)}%`,
                              transition:
                                "left 520ms cubic-bezier(0.16, 1, 0.3, 1), width 520ms cubic-bezier(0.16, 1, 0.3, 1)",
                            }}
                          />
                        )}
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-[#0a0b0a]"
                          style={{
                            left: pct >= 50 ? "50%" : `${pct}%`,
                            width: `${Math.abs(pct - 50)}%`,
                            transition:
                              "left 480ms cubic-bezier(0.16, 1, 0.3, 1), width 480ms cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                        />
                        {/* Stylometric marker */}
                        <div
                          title={`文风直觉：${e1Pct}%`}
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0a0b0a] bg-white"
                          style={{
                            left: `${e1Pct}%`,
                            transition: "left 520ms cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                        />
                        {/* Deep semantic marker */}
                        {e2Pct !== null && (
                          <div
                            title={`深度解读：${e2Pct}%`}
                            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0a0b0a] ring-2 ring-white"
                            style={{
                              left: `${e2Pct}%`,
                              transition: "left 520ms cubic-bezier(0.16, 1, 0.3, 1)",
                            }}
                          />
                        )}
                      </div>
                      {effectiveAxisReasoning?.[ax.key] && (
                        <p className="mt-1.5 mb-0 text-[11px] leading-relaxed text-[#595b5e]">
                          {effectiveAxisReasoning[ax.key]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Decoupled Emotional Sensitivity / Assertive-Turbulent Auxiliary Scale (P2) */}
              {(report?.emotionalSensitivity ?? activeEngine1.emotionalSensitivity) && (() => {
                const emo = (report?.emotionalSensitivity ?? activeEngine1.emotionalSensitivity)!;
                const emoPct = Math.round(((emo.score + 1) / 2) * 100);
                return (
                  <div className="mt-5 border-t border-[#e5e6e8] pt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0a0b0a]">情绪张力参考（独立于四轴）</span>
                      <span className="rounded-full border border-[#d0d2d6] bg-[#f7f7f7] px-2 py-0.5 text-[10px] font-bold text-[#404040]">
                        {emo.tag} · {emo.label}
                      </span>
                    </div>
                    <div className="mb-1 flex justify-between text-[11px] font-semibold tabular-nums text-[#595b5e]">
                      <span className={emoPct < 50 ? "text-[#0a0b0a]" : ""}>A 笃定稳态 {100 - emoPct}%</span>
                      <span className={emoPct >= 50 ? "text-[#0a0b0a]" : ""}>{emoPct}% T 敏感高觉察</span>
                    </div>
                    <div className="relative h-1.5 w-full rounded-full bg-[#e4e5e8]">
                      <div
                        className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                        style={{ left: "50%" }}
                      />
                      <div
                        className="absolute top-0 bottom-0 rounded-full bg-[#595b5e]"
                        style={{
                          left: emoPct >= 50 ? "50%" : `${emoPct}%`,
                          width: `${Math.abs(emoPct - 50)}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 mb-0 text-[11px] leading-relaxed text-[#595b5e]">
                      {emo.note}
                    </p>
                  </div>
                );
              })()}

              {/* Writing Style Habits */}
              <div className="mt-6 border-t border-[#e5e6e8] pt-4">
                <div className="mb-2.5 text-[11px] font-bold text-[#595b5e]">
                  你的表达习惯（共 {activeEngine1.totalChars} 字 · {activeEngine1.sentenceCount} 句）
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activeEngine1.fingerprints.slice(0, 6).map((fp) => (
                    <div
                      key={fp.key}
                      className="rounded border border-[#e5e6e8] bg-[#f7f7f7]/75 px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#0a0b0a] truncate">{fp.label}</span>
                        <span className="text-[10px] font-semibold text-[#595b5e]">{fp.axisHint}</span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between text-[10px] text-[#404040] tabular-nums">
                        <span>{fp.direction}</span>
                        <span className="font-semibold">{fp.rawDisplay}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Deep Semantic Portrait & Blindspot */}
            <div className="lg:col-span-7 border border-[#d8dadd] bg-white/80 rounded-md p-6 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#e5e6e8] pb-3">
                  <h2 className="m-0 flex items-center gap-1.5 text-sm font-extrabold">
                    <Sparkles className="h-4 w-4" />
                    性格解读与盲点提醒
                  </h2>
                  {isStreaming && partialEngine2 && !report && (
                    <span className="text-[11px] font-semibold text-[#595b5e]">
                      实时流式生成中…
                    </span>
                  )}
                </div>

                <p className="m-0 text-sm leading-7 text-[#1c1d1e]">
                  {effectiveDeepNarrative}
                  {isStreaming && partialEngine2?.deepNarrative && !report && (
                    <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-[#0a0b0a] align-middle" />
                  )}
                </p>

                <div className="rounded border border-[#d8dadd] bg-[#f7f7f7] p-4">
                  <div className="text-xs font-bold text-[#0a0b0a]">
                    表达气质 · {activeProfile.code}
                  </div>
                  <p className="mt-1.5 mb-0 text-xs leading-6 text-[#404040]">
                    {activeProfile.writingSignature}
                  </p>
                </div>

                {effectiveBlindSpot ? (
                  <div className="rounded border border-[#d8dadd] bg-[#f7f7f7]/80 px-4 py-3">
                    <div className="text-xs font-bold text-[#0a0b0a]">
                      容易忽略的盲点
                    </div>
                    <p className="mt-1 mb-0 text-xs leading-6 text-[#404040]">
                      {effectiveBlindSpot}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded border border-[#d8dadd] bg-[#f7f7f7]/70 p-3.5">
                      <div className="text-xs font-bold text-[#0a0b0a]">核心优势</div>
                      <ul className="mt-2 mb-0 list-disc pl-4 space-y-1 text-xs text-[#404040]">
                        {activeProfile.strengths.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded border border-[#d8dadd] bg-[#f7f7f7]/70 p-3.5">
                      <div className="text-xs font-bold text-[#0a0b0a]">常见盲点</div>
                      <ul className="mt-2 mb-0 list-disc pl-4 space-y-1 text-xs text-[#404040]">
                        {activeProfile.blindSpots.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Verbatim Quotes Evidence (streams progressively during SSE!) */}
              {effectiveEvidence && effectiveEvidence.length > 0 && (
                <div className="mt-6 border-t border-[#e5e6e8] pt-4">
                  <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold text-[#595b5e]">
                    <span>从你的原话中看到的线索</span>
                    <span className="font-normal">已核验原文 {effectiveEvidence.length} 条</span>
                  </div>
                  <div className="space-y-2">
                    {effectiveEvidence.map((ev, i) => (
                      <div
                        key={i}
                        className="evidence-ink-in rounded border border-[#e5e6e8] bg-[#fcfcfb] p-3 text-xs"
                        style={{ animationDelay: `${Math.min(280, i * 60)}ms` }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#0a0b0a] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f7f7f7]">
                            {ev.cognitiveFunction}
                          </span>
                          <span className="font-semibold text-[#0a0b0a]">
                            “{ev.quote}”
                          </span>
                        </div>
                        <p className="mt-1.5 mb-0 text-[11px] leading-relaxed text-[#404040]">
                          {ev.insight}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 3. Jungian 8-Function Cognitive Architecture */}
          <section className="border border-[#d8dadd] bg-white/80 rounded-md p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e6e8] pb-3">
              <div>
                <h2 className="m-0 text-sm font-extrabold">荣格八维认知功能</h2>
                <p className="mt-0.5 mb-0 text-[11px] text-[#595b5e]">
                  按当前展示类型 {viewedMbti} 的常用功能与潜藏功能依次排列
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {[
                {
                  title: "常用功能（日常最顺手的思考与感受方式）",
                  roles: ["主导", "辅助", "第三", "劣势"],
                  stack: consciousStack,
                },
                {
                  title: "潜藏功能（压力或防备时浮现的一面）",
                  roles: ["对抗", "批评", "盲点", "底线"],
                  stack: shadowStack,
                },
              ].map((group) => (
                <div key={group.title} className="space-y-3">
                  <div className="text-xs font-bold text-[#595b5e]">
                    {group.title}
                  </div>
                  {group.stack.map((fn, idx) => {
                    const score = (report?.fusedJungian ?? activeEngine1.jungianScores)[fn] ?? 50;
                    const meta = FUNCTION_META[fn];
                    return (
                      <div
                        key={fn}
                        className="rounded border border-[#e5e6e8] bg-[#f7f7f7]/70 p-3.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-base font-extrabold">{fn}</span>
                            <span className="text-xs font-bold text-[#0a0b0a]">{meta.cnName}</span>
                            <span className="text-[10px] text-[#595b5e]">{group.roles[idx]}</span>
                          </div>
                          <span className="text-sm font-extrabold tabular-nums">{score}%</span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-[#e2e3e6] overflow-hidden">
                          <div
                            className="hero-bar-fill-x origin-left h-full bg-[#0a0b0a]"
                            style={{
                              width: `${score}%`,
                              animationDelay: `${idx * 55}ms`,
                              transition: "width 520ms cubic-bezier(0.16, 1, 0.3, 1)",
                            }}
                          />
                        </div>
                        <p className="mt-2 mb-0 text-[11px] leading-relaxed text-[#404040]">
                          {meta.summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

          {/* 4. Sentence-Level Breakdown */}
          <section className="border border-[#d8dadd] bg-white/80 rounded-md p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e6e8] pb-4">
              <div>
                <h2 className="m-0 flex items-center gap-1.5 text-sm font-extrabold">
                  <Layers className="h-4 w-4" />
                  逐句拆解：每句话怎么影响结果
                </h2>
                <p className="mt-0.5 mb-0 text-[11px] text-[#595b5e]">
                  点击任意高亮句子，看看这句话分别把你推向了哪种性格倾向。
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-5 border-b-2 border-[#0a0b0a] bg-[#0a0b0a]/12" />
                  支持当前结果
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-5 border-b-2 border-dashed border-[#595b5e] bg-[#595b5e]/15" />
                  偏向其他类型
                </span>
              </div>
            </div>

            {report?.isDemo && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded border border-[#0a0b0a] bg-[#f7f7f7] px-3.5 py-2.5 text-xs text-[#1c1d1e]">
                <span>
                  <strong className="text-[#0a0b0a]">示例作答预览：</strong>
                  下方展示的是系统内置的示例回答，并非你的作答内容。
                </span>
                <Link
                  href="/qa"
                  className="shrink-0 rounded bg-[#0a0b0a] px-2.5 py-1 text-[11px] font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
                >
                  去测测我自己的文字 →
                </Link>
              </div>
            )}

            {/* Per-Question Selector (when multiple Q&A answers exist) */}
            {activeEngine1.perQuestion.length > 1 && (
              <div className="mt-4">
                <div className="mb-2 text-[11px] font-bold text-[#595b5e]">
                  每一题的性格倾向
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {activeEngine1.perQuestion.map((qSnap, idx) => {
                    const active = idx === activeQIdx;
                    return (
                      <button
                        key={`${qSnap.questionId}-${idx}`}
                        type="button"
                        onClick={() => {
                          setActiveQIdx(idx);
                          setActiveSentenceId(qSnap.attributions[0]?.id ?? null);
                        }}
                        className={`shrink-0 rounded border px-3 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                            : "border-[#d8dadd] bg-[#f7f7f7] text-[#0a0b0a] hover:border-[#0a0b0a]"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
                          <span>Q{idx + 1}</span>
                          <span>{qSnap.topMbti}</span>
                          <span className={active ? "text-[#bcbcbf]" : "text-[#595b5e]"}>
                            占比 {(qSnap.weightInFusion * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div
                          className={`mt-0.5 max-w-[150px] truncate text-[10px] ${
                            active ? "text-[#d0d2d6]" : "text-[#595b5e]"
                          }`}
                        >
                          {qSnap.questionText}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Highlighted Text + Diverging Inspector */}
            {activeSnapshot && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded border border-[#e5e6e8] bg-[#fcfcfb] p-5">
                  <div className="mb-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs">
                    <span className="font-bold text-[#0a0b0a] leading-snug">{activeSnapshot.questionText}</span>
                    <span className="shrink-0 sm:ml-2 whitespace-nowrap font-mono text-[11px] text-[#595b5e] tabular-nums">
                      单题倾向 {activeSnapshot.topMbti} · {activeSnapshot.charCount} 字
                    </span>
                  </div>
                  <div className="text-[14.5px] leading-8 text-[#1c1d1e]">
                    {renderHighlightedText(
                      activeSnapshot.answer,
                      activeSnapshot.attributions,
                      activeSentence?.id ?? null,
                      (attr) => setActiveSentenceId(attr.id)
                    )}
                  </div>
                </div>

                {/* Diverging Bar Chart Inspector (100% legible external labels) */}
                <div className="lg:col-span-5 rounded border border-[#d8dadd] bg-[#f7f7f7]/80 p-5">
                  {activeSentence ? (
                    <div className="space-y-4">
                      <div
                        key={activeSentence.id}
                        className="sheet-slip-in border-b border-[#d8dadd] pb-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="rounded bg-[#0a0b0a] px-2 py-0.5 font-mono text-[11px] font-bold text-[#f7f7f7]">
                            {activeSentence.polarityTowardTop1 === "neutral" &&
                            activeSentence.rationaleTag.includes("中性")
                              ? activeSentence.rationaleTag
                              : `${activeSentence.dominantFunction} · ${activeSentence.rationaleTag}`}
                          </span>
                          <span className="whitespace-nowrap text-[11px] font-semibold text-[#404040]">
                            {activeSentence.polarityTowardTop1 === "neutral" &&
                            activeSentence.rationaleTag.includes("中性")
                              ? "对四轴影响极微"
                              : `推向 ${activeSentence.dominantMbti}`}
                          </span>
                        </div>
                        <p className="mt-2 mb-0 text-xs leading-relaxed text-[#1c1d1e]">
                          “{activeSentence.sentence}”
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] font-semibold text-[#595b5e]">
                          <span>← 拉向相反方向</span>
                          <span>推动该类型 →</span>
                        </div>
                        {activeSentence.mbtiWeights.map((row) => {
                          const maxAbs = Math.max(
                            0.015,
                            ...activeSentence.mbtiWeights.map((x) => Math.abs(x.weight))
                          );
                          const widthPct = Math.min(48, (Math.abs(row.weight) / maxAbs) * 48);
                          const isPos = row.weight >= 0;
                          return (
                            <div
                              key={row.mbti}
                              className="grid grid-cols-12 items-center gap-2 text-xs tabular-nums"
                            >
                              <span className="col-span-2 font-mono font-bold text-[#0a0b0a]">
                                {row.mbti}
                              </span>
                              <div className="col-span-7 relative h-3 rounded-sm bg-[#e7e8ea]">
                                <div
                                  className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                                  style={{ left: "50%" }}
                                />
                                <div
                                  className="absolute top-0.5 bottom-0.5 rounded-[1px]"
                                  style={{
                                    left: isPos ? "50%" : `${50 - widthPct}%`,
                                    width: `${widthPct}%`,
                                    backgroundColor: isPos ? "#0a0b0a" : "#8e949b",
                                    transition:
                                      "left 380ms cubic-bezier(0.16, 1, 0.3, 1), width 380ms cubic-bezier(0.16, 1, 0.3, 1), background-color 220ms ease",
                                  }}
                                />
                              </div>
                              <span
                                className={`col-span-3 text-right font-mono text-[11px] font-semibold ${
                                  isPos ? "text-[#0a0b0a]" : "text-[#595b5e]"
                                }`}
                              >
                                {isPos ? "+" : ""}
                                {(row.weight * 100).toFixed(2)}%
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="py-10 text-center text-xs text-[#595b5e]">
                      点击任意一句，查看它对不同性格类型的影响
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 5. Expandable 16-Type Full Probability Panorama */}
          <section className="border border-[#d8dadd] bg-white/80 rounded-md p-5">
            <button
              type="button"
              onClick={() => setShowAll16((v) => !v)}
              aria-expanded={showAll16}
              className="flex w-full items-center justify-between text-left cursor-pointer"
            >
              <div>
                <h2 className="m-0 text-sm font-extrabold">查看全部 16 种性格匹配度</h2>
                <p className="mt-0.5 mb-0 text-[11px] text-[#595b5e]">
                  展开浏览你在 16 个类型上的完整占比，点选即可切换查看
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#404040] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  showAll16 ? "rotate-180" : ""
                }`}
              />
            </button>

            <div className="ink-accordion" data-open={showAll16 ? "true" : "false"}>
              <div>
                <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#e5e6e8] pt-4 sm:grid-cols-4">
                  {(report?.fusedProbabilities ?? activeEngine1.probabilities).map((row) => {
                    const p = MBTI_PROFILES[row.mbti];
                    const isTop = row.mbti === (report?.topMbti ?? activeEngine1.top3[0].mbti);
                    const isViewed = row.mbti === viewedMbti;
                    return (
                      <button
                        key={row.mbti}
                        type="button"
                        onClick={() => setViewedMbti(row.mbti)}
                        tabIndex={showAll16 ? 0 : -1}
                        className={`ink-press rounded border p-3 text-left transition-colors cursor-pointer ${
                          isViewed
                            ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                            : isTop
                              ? "border-[#0a0b0a] bg-white text-[#0a0b0a]"
                              : "border-[#e5e6e8] bg-[#f7f7f7]/80 text-[#0a0b0a] hover:border-[#0a0b0a]"
                        }`}
                      >
                        <div className="flex items-baseline justify-between tabular-nums">
                          <span
                            className="text-base font-extrabold"
                            style={{ fontFamily: "var(--font-condensed)" }}
                          >
                            {row.mbti}
                          </span>
                          <span className="text-xs font-bold">
                            {(row.probability * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div
                          className={`mt-0.5 text-[11px] ${
                            isViewed ? "text-[#c5c7cb]" : "text-[#595b5e]"
                          }`}
                        >
                          {p.title}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 6. Self-Report Tri-Way Calibration Mirror */}
          {report && (
            <SelfReportCalibrationCard
              report={report}
              onUpdate={(updated) => setReport(updated)}
            />
          )}

          {/* Honest Anti-Barnum Framing */}
          <div className="flex items-start gap-2.5 rounded border border-[#d8dadd] bg-[#f7f7f7] px-4 py-3 text-[11px] leading-relaxed text-[#595b5e]">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0a0b0a]" />
            <span>
              温馨提示：文字表达会受到当下心情与书写场景影响，MBTI 更像一面观察自己的镜子，而非固定标签。这份报告已自动保存在本机「历史记录」中，方便你随时回看或对比不同时期的变化。
            </span>
          </div>
        </div>
      )}

      {/* Offscreen High-Res Editorial Poster Target */}
      {report && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            left: -9999,
            top: 0,
            pointerEvents: "none",
          }}
        >
          <ResultPosterCard ref={posterRef} report={report} />
        </div>
      )}

      {/* Contextual Streaming Follow-up Drawer */}
      {report && (
        <FollowUpChatDrawer
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          report={report}
        />
      )}
    </AppShell>
  );
}

export default function ResultPage() {
  return (
    <Suspense
      fallback={
        <AppShell pageTitle="你的性格解析报告" pageSubtitle="正在读取报告…">
          <div className="py-16 text-center text-xs text-[#595b5e]">加载中…</div>
        </AppShell>
      }
    >
      <ResultWorkspaceInner />
    </Suspense>
  );
}
