"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  Trash2,
  GitCompareArrows,
  Download,
  Upload,
  ArrowUpRight,
  Clock,
  BookOpen,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { deleteReport, listReports, saveReport } from "@/lib/storage";
import { ALL_FUNCTIONS, MBTI_PROFILES } from "@/data/mbtiProfiles";
import type { FusedReport } from "@/types/aimbti";

export default function HistoryPage() {
  const [reports, setReports] = useState<FusedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<"all" | "qa" | "style">("all");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    const list = await listReports();
    setReports(list);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const filtered = reports.filter((r) =>
    filterMode === "all" ? true : r.mode === filterMode
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleDelete = async (id: string) => {
    await deleteReport(id);
    setCompareIds((prev) => prev.filter((x) => x !== id));
    await refresh();
  };

  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(reports, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lexiprism-archives-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as FusedReport | FusedReport[];
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && item.id && item.topMbti && item.engine1) {
          await saveReport(item);
        }
      }
      await refresh();
    } catch {
      // ignore invalid json
    } finally {
      e.target.value = "";
    }
  };

  const comparePair =
    compareIds.length === 2
      ? [
          reports.find((r) => r.id === compareIds[0]),
          reports.find((r) => r.id === compareIds[1]),
        ].filter((x): x is FusedReport => Boolean(x))
      : [];

  return (
    <AppShell
      pageTitle="历史记录与变化对比"
      pageSubtitle="所有测试结果都只保存在你当前的浏览器中，不会上传到云端。勾选任意两份报告，即可对比不同阶段的性格变化。"
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            disabled={reports.length === 0}
            className="inline-flex items-center gap-1.5 rounded border border-[#c5c7cb] px-3 py-1.5 text-xs font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            导出备份
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded border border-[#c5c7cb] px-3 py-1.5 text-xs font-semibold text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            导入记录
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => void handleImport(e)}
          />
        </div>
      }
    >
      {/* Drift comparison panel when 2 reports selected */}
      {comparePair.length === 2 && (
        <section className="mb-8 border border-[#0a0b0a] bg-white/85 rounded-md p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d8dadd] pb-4">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[#0a0b0a]" />
              <h2 className="m-0 text-base font-extrabold">两次测试变化对比</h2>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-[#595b5e] hover:text-[#0a0b0a] cursor-pointer"
            >
              取消对比
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            {comparePair.map((rep, idx) => (
              <div key={rep.id} className="rounded border border-[#d8dadd] bg-[#f7f7f7]/75 p-4">
                <div className="text-[11px] font-bold text-[#595b5e]">
                  第 {idx + 1} 份 · {new Date(rep.createdAt).toLocaleString("zh-CN")}
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <div>
                    <span
                      className="text-2xl font-bold"
                      style={{ fontFamily: "var(--font-condensed)" }}
                    >
                      {rep.topMbti}
                    </span>
                    <span className="ml-2 text-sm font-bold">
                      {MBTI_PROFILES[rep.topMbti].title}
                    </span>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#404040]">
                    匹配 {(rep.top3[0].probability * 100).toFixed(1)}% · 一致度 {rep.consensusScore}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* 4-Axis Delta Table */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                { key: "ie", label: "内倾 I ↔ 外倾 E" },
                { key: "ns", label: "实感 S ↔ 直觉 N" },
                { key: "tf", label: "情感 F ↔ 思考 T" },
                { key: "pj", label: "感知 P ↔ 判断 J" },
              ] as const
            ).map((ax) => {
              const aPct = Math.round(((comparePair[0].fusedAxis[ax.key] + 1) / 2) * 100);
              const bPct = Math.round(((comparePair[1].fusedAxis[ax.key] + 1) / 2) * 100);
              const delta = bPct - aPct;
              return (
                <div
                  key={ax.key}
                  className="rounded border border-[#d8dadd] bg-white p-3 tabular-nums"
                >
                  <div className="text-[11px] font-semibold text-[#595b5e]">{ax.label}</div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-xs text-[#404040]">
                      A: {aPct}% → B: {bPct}%
                    </span>
                    <span className="text-sm font-extrabold text-[#0a0b0a]">
                      {delta > 0 ? `+${delta}%` : `${delta}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Jungian 8-Function Delta */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs tabular-nums">
            {ALL_FUNCTIONS.map((fn) => {
              const d =
                (comparePair[1].fusedJungian[fn] ?? 50) -
                (comparePair[0].fusedJungian[fn] ?? 50);
              return (
                <span
                  key={fn}
                  className="rounded border border-[#d8dadd] bg-[#f7f7f7] px-2.5 py-1"
                >
                  <strong>{fn}</strong>{" "}
                  <span className="text-[#404040]">
                    {d > 0 ? `+${d}` : d}
                  </span>
                </span>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded border border-[#c5c7cb] bg-white/75 p-0.5 text-xs">
          {(
            [
              { id: "all", label: `全部 (${reports.length})` },
              {
                id: "qa",
                label: `哲学简答 (${reports.filter((r) => r.mode === "qa").length})`,
              },
              {
                id: "style",
                label: `文字速测 (${reports.filter((r) => r.mode === "style").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`rounded px-3 py-1.5 font-semibold cursor-pointer ${
                filterMode === tab.id
                  ? "bg-[#0a0b0a] text-[#f7f7f7]"
                  : "text-[#404040] hover:text-[#0a0b0a]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-[#595b5e]">
          {compareIds.length === 0
            ? "点击任意两份记录的「加入对比」，即可查看两次结果的变化"
            : `已选 ${compareIds.length} / 2 份用于对比`}
        </div>
      </div>

      {/* Report List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-[#595b5e]">正在读取历史记录…</div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#d8dadd] bg-white/70 rounded-md p-10 text-center">
          <div className="text-base font-extrabold text-[#0a0b0a]">
            这里还没有保存过测试报告
          </div>
          <p className="mt-2 text-xs text-[#595b5e]">
            完成一次哲学简答或文字速测后，报告会自动保存在这里；你也可以先看看示例报告。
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
              className="rounded border border-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#0a0b0a] hover:text-[#f7f7f7]"
            >
              粘贴文字速测
            </Link>
            <Link
              href="/result?demo=1"
              className="inline-flex items-center gap-1 rounded border border-[#c5c7cb] px-4 py-2 text-xs font-semibold text-[#404040] no-underline hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              查看示例报告
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((rep) => {
            const profile = MBTI_PROFILES[rep.topMbti];
            const selected = compareIds.includes(rep.id);
            return (
              <div
                key={rep.id}
                className={`border rounded-md bg-white/80 p-5 flex flex-col justify-between transition-colors ${
                  selected ? "border-[#0a0b0a] ring-1 ring-[#0a0b0a]" : "border-[#d8dadd]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#595b5e]">
                      <span className="rounded-full border border-[#d0d2d6] px-2 py-0.5 font-semibold text-[#404040]">
                        {rep.mode === "qa"
                          ? `哲学简答 (${rep.engine1.perQuestion.length} 题)`
                          : "文字速测"}
                      </span>
                      {rep.calibration && (
                        <span className="rounded-full border border-[#0a0b0a] px-2 py-0.5 text-[10px] font-bold text-[#0a0b0a]">
                          已校准
                        </span>
                      )}
                      {rep.selfReportMbti && (
                        <span className="rounded-full border border-[#c5c7cb] bg-[#f7f7f7] px-2 py-0.5 text-[10px] font-semibold text-[#404040]">
                          自评 {rep.selfReportMbti}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {new Date(rep.createdAt).toLocaleString("zh-CN")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDelete(rep.id)}
                      aria-label="删除这条记录"
                      className="text-[#9fa3a9] hover:text-[#0a0b0a] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-3xl font-bold tracking-tight"
                        style={{ fontFamily: "var(--font-condensed)" }}
                      >
                        {rep.topMbti}
                      </span>
                      <span className="text-base font-extrabold">{profile.title}</span>
                    </div>
                    <div className="text-right text-xs tabular-nums">
                      <span className="font-bold">
                        {(rep.top3[0].probability * 100).toFixed(1)}%
                      </span>
                      <span className="ml-2 text-[#595b5e]">
                        一致度 {rep.consensusScore}%
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 mb-0 line-clamp-2 text-xs leading-relaxed text-[#404040]">
                    {rep.engine2.headline || rep.divergenceNote}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#e5e6e8] pt-3.5">
                  <button
                    type="button"
                    onClick={() => toggleCompare(rep.id)}
                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      selected
                        ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                        : "border-[#c5c7cb] text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
                    }`}
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    {selected ? "已选对比" : "加入对比"}
                  </button>
                  <Link
                    href={`/result?id=${encodeURIComponent(rep.id)}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0a0b0a] no-underline hover:underline"
                  >
                    查看完整报告
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
