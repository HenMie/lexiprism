"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, GitCompareArrows, Sparkles, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { FUNCTION_META, MBTI_PROFILES } from "@/data/mbtiProfiles";
import { listReports } from "@/lib/storage";
import {
  computeDyadChemistry,
  decodeSharePayload,
  reportToSharePayload,
  sharePayloadToJungian,
  type ShareablePortraitPayload,
} from "@/lib/shareCodec";
import type { CognitiveFunction, FusedReport } from "@/types/aimbti";

export default function SharePage() {
  const [guest, setGuest] = useState<ShareablePortraitPayload | null>(null);
  const [decodeFailed, setDecodeFailed] = useState(false);
  const [myReports, setMyReports] = useState<FusedReport[]>([]);
  const [selectedMyId, setSelectedMyId] = useState<string>("");

  useEffect(() => {
    const parseHash = () => {
      const hash = window.location.hash;
      const decoded = decodeSharePayload(hash);
      if (decoded) {
        setGuest(decoded);
        setDecodeFailed(false);
      } else {
        setGuest(null);
        setDecodeFailed(true);
      }
    };
    parseHash();
    window.addEventListener("hashchange", parseHash);

    listReports().then((list) => {
      const realReports = list.filter((r) => !r.isDemo);
      setMyReports(realReports);
      if (realReports.length > 0) {
        setSelectedMyId(realReports[0].id);
      }
    });

    return () => window.removeEventListener("hashchange", parseHash);
  }, []);

  const selectedMyReport = useMemo(
    () => myReports.find((r) => r.id === selectedMyId) ?? null,
    [myReports, selectedMyId]
  );

  const dyad = useMemo(() => {
    if (!guest || !selectedMyReport) return null;
    return computeDyadChemistry(guest, reportToSharePayload(selectedMyReport));
  }, [guest, selectedMyReport]);

  if (decodeFailed || !guest) {
    return (
      <AppShell
        pageTitle="言棱画像卡 · 分享与合盘"
        pageSubtitle="通过无状态分享链接查看朋友的性格画像，并与你本机保存的报告进行双人认知合盘。"
      >
        <div className="rounded-md border border-[#d8dadd] bg-white/80 p-10 text-center space-y-4">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#0a0b0a]">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="text-base font-extrabold text-[#0a0b0a]">
            {decodeFailed ? "未检测到有效的分享画像链接" : "正在解析画像卡…"}
          </div>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#595b5e]">
            你可以在任意一份性格报告右上角点击「复制分享链接」，发给朋友即可免登录查看精简画像，并与对方进行双人「言棱合盘」。
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Link
              href="/qa"
              className="rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
            >
              开始我的文字测试
            </Link>
            <Link
              href="/result?demo=1"
              className="rounded border border-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#0a0b0a] hover:text-[#f7f7f7]"
            >
              查看示例报告
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const profile = MBTI_PROFILES[guest.m];
  const jungianMap = sharePayloadToJungian(guest);
  const topFunctions = (Object.entries(jungianMap) as Array<[CognitiveFunction, number]>)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const dateStr = new Date(guest.d).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return (
    <AppShell
      pageTitle="言棱画像卡 · 无状态分享"
      pageSubtitle="对方通过加密编码链接分享了精简性格画像（不包含作答全文）；如果你在本机测过，下方可直接开启双人「言棱合盘」。"
      headerRight={
        <Link
          href="/qa"
          className="inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
        >
          我也要测一次
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="space-y-7">
        {/* Shared Portrait Card */}
        <section className="rounded-md border border-[#d8dadd] bg-white/85 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e6e8] pb-5">
            <div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span
                  className="text-6xl font-bold leading-none tracking-tight text-[#0a0b0a]"
                  style={{ fontFamily: "var(--font-condensed)" }}
                >
                  {guest.m}
                </span>
                <span
                  className="text-3xl font-extrabold tracking-tight text-[#0a0b0a]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {profile.title}
                </span>
                <span className="text-lg font-bold tabular-nums text-[#595b5e]">
                  {((guest.t3[0]?.[1] ?? 500) / 10).toFixed(1)}%
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#595b5e]">
                <span>{profile.nickname}</span>
                <span>·</span>
                <span>{dateStr}</span>
                <span>·</span>
                <span>{guest.md === "qa" ? "情景思辨简答" : "原创文字速测"}</span>
              </div>
            </div>

            <div className="text-right tabular-nums">
              <div className="text-2xl font-extrabold text-[#0a0b0a]">{guest.c}%</div>
              <div className="text-[11px] text-[#595b5e]">表里一致度</div>
            </div>
          </div>

          <p className="mt-4 mb-0 border-l-2 border-[#0a0b0a] pl-3.5 text-sm font-bold leading-relaxed text-[#0a0b0a]">
            「{guest.h}」
          </p>

          {/* 4-Axis Spectrum */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 border-y border-[#e5e6e8] py-5">
            {(
              [
                { left: "I 内倾", right: "E 外倾", val: guest.a[0] },
                { left: "S 实感", right: "N 直觉", val: guest.a[1] },
                { left: "F 情感", right: "T 思考", val: guest.a[2] },
                { left: "P 感知", right: "J 判断", val: guest.a[3] },
              ] as const
            ).map((ax) => {
              const pct = Math.round(((ax.val / 100 + 1) / 2) * 100);
              return (
                <div key={ax.left}>
                  <div className="mb-1.5 flex justify-between text-xs font-bold tabular-nums">
                    <span className={pct < 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                      {ax.left} {100 - pct}%
                    </span>
                    <span className={pct >= 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                      {pct}% {ax.right}
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-[#e4e5e8]">
                    <div
                      className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                      style={{ left: "50%" }}
                    />
                    <div
                      className="absolute top-0 bottom-0 rounded-full bg-[#0a0b0a]"
                      style={{
                        left: pct >= 50 ? "50%" : `${pct}%`,
                        width: `${Math.abs(pct - 50)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Top-4 Jungian + Quote */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 grid grid-cols-4 gap-2">
              {topFunctions.map(([fn, score]) => (
                <div
                  key={fn}
                  className="rounded border border-[#e5e6e8] bg-[#f7f7f7] p-3 tabular-nums"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-extrabold">{fn}</span>
                    <span className="text-xs font-bold">{score}%</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#595b5e]">
                    {FUNCTION_META[fn].cnName}
                  </div>
                </div>
              ))}
            </div>
            {guest.q && (
              <div className="lg:col-span-5 rounded border border-[#e5e6e8] bg-[#fcfcfb] p-3.5 text-xs leading-relaxed text-[#1c1d1e]">
                <div className="text-[10px] font-bold text-[#595b5e] mb-1">代表原句</div>
                “{guest.q}”
              </div>
            )}
          </div>
        </section>

        {/* Dual-Person Chemistry 合盘 Section */}
        <section className="rounded-md border border-[#0a0b0a] bg-white/85 p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e6e8] pb-4">
            <div>
              <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
                <GitCompareArrows className="h-4 w-4" />
                双人言棱合盘 · 认知共振与互补
              </h2>
              <p className="mt-1 mb-0 text-xs text-[#595b5e]">
                全程在浏览器本地比对，双方文本都不会上传服务器。
              </p>
            </div>

            {myReports.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="my-report-select" className="text-[#595b5e] font-semibold">
                  选择我的报告：
                </label>
                <select
                  id="my-report-select"
                  value={selectedMyId}
                  onChange={(e) => setSelectedMyId(e.target.value)}
                  className="rounded border border-[#c5c7cb] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
                >
                  {myReports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.topMbti} · {new Date(r.createdAt).toLocaleDateString("zh-CN")}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {dyad && selectedMyReport ? (
            <div className="mt-5 space-y-6">
              <div className="grid grid-cols-1 gap-4 rounded border border-[#d8dadd] bg-[#f7f7f7] p-4 md:grid-cols-12 md:items-center">
                <div className="md:col-span-4 flex items-center gap-4">
                  <div className="text-4xl font-extrabold tabular-nums">
                    {dyad.overallResonance}%
                  </div>
                  <div className="text-xs leading-snug">
                    <div className="font-extrabold text-[#0a0b0a]">{dyad.archetypeLabel}</div>
                    <div className="mt-0.5 text-[#595b5e]">
                      TA ({guest.m}) × 我 ({selectedMyReport.topMbti})
                    </div>
                  </div>
                </div>
                <p className="m-0 md:col-span-8 text-xs leading-6 text-[#1c1d1e] border-t border-[#d8dadd] pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-4">
                  {dyad.summary}
                </p>
              </div>

              {/* Dual-marker 4-axis spectrum */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-[11px] text-[#595b5e]">
                  <span className="font-bold text-[#0a0b0a]">四维坐标同轴对照</span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0a0b0a] bg-white" />
                      TA ({guest.m})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#0a0b0a]" />
                      我 ({selectedMyReport.topMbti})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {dyad.axes.map((ax) => (
                    <div
                      key={ax.key}
                      className="rounded border border-[#e5e6e8] bg-[#fcfcfb] p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0a0b0a]">{ax.label}</span>
                        <span className="rounded-full border border-[#d0d2d6] px-2 py-0.5 text-[10px] font-bold text-[#404040] tabular-nums">
                          {ax.relation} · 差 {ax.gap}%
                        </span>
                      </div>
                      <div className="mt-2 mb-1 flex justify-between text-[11px] text-[#595b5e] tabular-nums">
                        <span>{ax.left}</span>
                        <span>{ax.right}</span>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-[#e4e5e8]">
                        <div
                          className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                          style={{ left: "50%" }}
                        />
                        <div
                          className="absolute top-0 bottom-0 bg-[#0a0b0a]/25"
                          style={{
                            left: `${Math.min(ax.aPct, ax.bPct)}%`,
                            width: `${Math.abs(ax.aPct - ax.bPct)}%`,
                          }}
                        />
                        <div
                          title={`TA: ${ax.aPct}%`}
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0a0b0a] bg-white"
                          style={{ left: `${ax.aPct}%` }}
                        />
                        <div
                          title={`我: ${ax.bPct}%`}
                          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0a0b0a] ring-2 ring-white"
                          style={{ left: `${ax.bPct}%` }}
                        />
                      </div>
                      <p className="mt-2 mb-0 text-[11px] leading-relaxed text-[#404040]">
                        {ax.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Synergies & Communication Blindspots */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded border border-[#d8dadd] bg-[#f7f7f7]/80 p-4">
                  <div className="text-xs font-bold text-[#0a0b0a]">容易擦出火花的默契点</div>
                  <ul className="mt-2 mb-0 list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-[#404040]">
                    {dyad.synergies.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded border border-[#d8dadd] bg-[#f7f7f7]/80 p-4">
                  <div className="text-xs font-bold text-[#0a0b0a]">可能错频的沟通信道</div>
                  <ul className="mt-2 mb-0 list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-[#404040]">
                    {dyad.frictions.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded border border-[#d8dadd] bg-[#f7f7f7]/80 p-6 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0a0b0a]">
                <Sparkles className="h-4 w-4" />
                你本机还没有保存过测试报告
              </div>
              <p className="mx-auto max-w-md m-0 text-xs leading-relaxed text-[#595b5e]">
                花 2 分钟完成 5 题极速版或粘贴一段你写过的文字，测完回到这个链接即可自动与 TA（{guest.m}）生成双人言棱合盘。
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <Link
                  href="/qa?len=5"
                  className="rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
                >
                  5 题快速测并合盘
                </Link>
                <Link
                  href="/style"
                  className="rounded border border-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#0a0b0a] hover:text-[#f7f7f7]"
                >
                  粘贴文字速测
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
