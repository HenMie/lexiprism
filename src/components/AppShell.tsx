"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, SquareFunction, Volume2, VolumeX } from "lucide-react";
import { ApiSettingsDrawer } from "./ApiSettingsDrawer";
import { QUESTION_BANK } from "@/data/questions";
import {
  isInkAudioEnabled,
  subscribeInkAudio,
  toggleInkAudio,
} from "@/lib/inkAudio";
import { loadLlmConfig, listReports } from "@/lib/storage";
import type { LlmClientConfig } from "@/types/aimbti";

const NAV_ITEMS = [
  { href: "/", label: "首页" },
  { href: "/qa", label: "哲学简答" },
  { href: "/style", label: "文字速测" },
  { href: "/history", label: "历史记录" },
  { href: "/bank", label: `精选 ${QUESTION_BANK.length} 题` },
];

interface AppShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  pageSubtitle?: string;
  headerRight?: React.ReactNode;
}

export function AppShell({
  children,
  pageTitle,
  pageSubtitle,
  headerRight,
}: AppShellProps) {
  const pathname = usePathname();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [llmConfig, setLlmConfig] = useState<LlmClientConfig | null>(null);
  const [archiveCount, setArchiveCount] = useState<number>(0);

  useEffect(() => {
    setAudioEnabled(isInkAudioEnabled());
    return subscribeInkAudio(setAudioEnabled);
  }, []);

  useEffect(() => {
    setLlmConfig(loadLlmConfig());
    listReports()
      .then((list) => setArchiveCount(list.length))
      .catch(() => {});
  }, [pathname]);

  const engine2Label = !llmConfig
    ? "默认开启"
    : !llmConfig.enabled
      ? "仅文风"
      : llmConfig.useCustomKey && llmConfig.apiKey
        ? "自备密钥"
        : "默认开启";

  return (
    <div className="min-h-screen flex flex-col min-[1120px]:flex-row text-[#0a0b0a]">
      {/* Desktop Left Architectural Index Rail (pixel-identical width & rhythm to Homepage HeroStage) */}
      <aside
        className="hidden min-[1120px]:flex shrink-0 flex-col justify-between border-r border-[#d8dadd] sticky top-0 h-screen bg-[#f7f7f7]/75 box-border"
        style={{
          width: "var(--rail-w)",
          paddingLeft: "var(--rail-px)",
          paddingRight: "var(--rail-px)",
          paddingBottom: "28px",
        }}
      >
        <div
          style={{
            paddingTop: "var(--rail-pt)",
          }}
        >
          <Link
            href="/"
            className="flex items-baseline text-[#0a0b0a] no-underline"
            style={{ lineHeight: 1.05, gap: "var(--rail-brand-gap)" }}
          >
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: "var(--rail-brand-cn)",
                letterSpacing: "-0.02em",
              }}
            >
              言棱
            </span>
            <span
              style={{
                fontFamily: "var(--font-condensed)",
                fontWeight: 700,
                fontSize: "var(--rail-brand-en)",
                letterSpacing: "0.01em",
              }}
            >
              LP
            </span>
          </Link>
          <div
            style={{
              marginTop: "var(--rail-rule-mt)",
              height: "2px",
              width: "100%",
              backgroundColor: "#0a0b0a",
            }}
          />

          <nav
            aria-label="主导航"
            style={{
              position: "absolute",
              left: "var(--rail-px)",
              right: "var(--rail-px)",
              top: "var(--rail-nav-top)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--rail-nav-gap)",
            }}
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between whitespace-nowrap no-underline transition-colors ${
                    active
                      ? "font-bold text-[#0a0b0a]"
                      : "rail-nav-link font-medium text-[#404040] hover:text-[#0a0b0a]"
                  }`}
                  style={{
                    fontSize: "var(--rail-nav-fs)",
                    lineHeight: 1.25,
                    letterSpacing: "-0.02em",
                  }}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className="ink-beacon-dot"
                      style={{
                        width: "5px",
                        height: "5px",
                        borderRadius: "9999px",
                        backgroundColor: "#0a0b0a",
                        flexShrink: 0,
                      }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Lower Status & Controls */}
        <div className="space-y-4">
          <div className="h-[1px] w-full bg-[#d8dadd]" />
          <div className="space-y-1.5" style={{ fontSize: "clamp(10.5px, 0.78vw, 12px)" }}>
            <div className="font-bold text-[#0a0b0a]">我的记录</div>
            <div className="flex items-center justify-between text-[#595b5e] tabular-nums">
              <span>已存报告</span>
              <span className="font-semibold text-[#404040]">{archiveCount} 份</span>
            </div>
            <div className="flex items-center justify-between text-[#595b5e]">
              <span>深度解读</span>
              <span className="font-semibold text-[#404040]">{engine2Label}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pt-1">
            <Link
              href="/result?demo=1"
              title="查看示例报告"
              aria-label="查看示例报告"
              className="ink-press flex items-center justify-center rounded border border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors"
              style={{ width: "clamp(25px, 1.82vw, 28px)", height: "clamp(25px, 1.82vw, 28px)" }}
            >
              <Activity className="h-3.5 w-3.5" strokeWidth={1.8} />
            </Link>
            <button
              type="button"
              onClick={() => toggleInkAudio()}
              title={audioEnabled ? "关闭纸墨微声效" : "开启纸墨微声效（默认静音）"}
              aria-label={audioEnabled ? "关闭纸墨微声效" : "开启纸墨微声效"}
              aria-pressed={audioEnabled}
              className={`ink-press flex items-center justify-center rounded border transition-colors cursor-pointer ${
                audioEnabled
                  ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7] hover:bg-[#242628]"
                  : "border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
              }`}
              style={{ width: "clamp(25px, 1.82vw, 28px)", height: "clamp(25px, 1.82vw, 28px)" }}
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.85} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.85} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="AI 深度解读设置"
              aria-label="AI 深度解读设置"
              className="ink-press flex items-center justify-center rounded border border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer"
              style={{ width: "clamp(25px, 1.82vw, 28px)", height: "clamp(25px, 1.82vw, 28px)" }}
            >
              <SquareFunction className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Unified 2-Row Hairline Header (< 1120px, matches HeroStage architecture) */}
      <header className="sticky top-0 z-40 border-b border-[#d8dadd] bg-[#f7f7f7]/95 backdrop-blur min-[1120px]:hidden">
        <div className="flex items-center justify-between px-5 sm:px-9 pt-4 pb-3">
          <Link
            href="/"
            className="flex items-baseline gap-1 text-[#0a0b0a] no-underline"
            style={{ lineHeight: 1.05 }}
          >
            <span
              className="text-[22px] font-extrabold tracking-[-0.02em]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              言棱
            </span>
            <span
              className="text-[24px] font-bold tracking-[0.01em]"
              style={{ fontFamily: "var(--font-condensed)" }}
            >
              LP
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/result?demo=1"
              title="查看示例报告"
              aria-label="查看示例报告"
              className="inline-flex h-8 items-center gap-1 rounded-[5px] border border-[#c5c7cb] px-2 text-[11px] font-semibold text-[#2b2c2e] no-underline hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors"
            >
              <Activity className="h-[13px] w-[13px]" strokeWidth={1.8} />
              <span>示例</span>
            </Link>
            <button
              type="button"
              onClick={() => toggleInkAudio()}
              title={audioEnabled ? "关闭纸墨微声效" : "开启纸墨微声效"}
              aria-label={audioEnabled ? "关闭纸墨微声效" : "开启纸墨微声效"}
              aria-pressed={audioEnabled}
              className={`flex h-8 w-8 items-center justify-center rounded-[5px] border transition-colors cursor-pointer ${
                audioEnabled
                  ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                  : "border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-[15px] w-[15px]" strokeWidth={1.85} />
              ) : (
                <VolumeX className="h-[15px] w-[15px]" strokeWidth={1.85} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title={`AI 深度解读设置（${engine2Label}）`}
              aria-label="AI 深度解读设置"
              className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer"
            >
              <SquareFunction className="h-[15px] w-[15px]" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        <nav
          aria-label="主导航"
          className="flex flex-wrap items-center gap-x-3.5 gap-y-2 sm:gap-x-6 border-t border-[#d8dadd] px-5 sm:px-9 py-2.5"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] leading-[1.25] no-underline transition-colors ${
                  active
                    ? "font-bold text-[#0a0b0a]"
                    : "font-medium text-[#404040] hover:text-[#0a0b0a]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="h-[5px] w-[5px] shrink-0 rounded-full bg-[#0a0b0a]"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {(pageTitle || headerRight) && (
          <div className="border-b border-[#d8dadd] px-5 py-5 sm:px-9 lg:px-10">
            <div className="mx-auto flex max-w-[1160px] flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                {pageTitle && (
                  <h1
                    className="m-0 text-2xl font-extrabold tracking-tight text-[#0a0b0a] sm:text-3xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {pageTitle}
                  </h1>
                )}
                {pageSubtitle && (
                  <p className="mt-1.5 mb-0 text-xs sm:text-sm text-[#404040] leading-relaxed">
                    {pageSubtitle}
                  </p>
                )}
              </div>
              {headerRight && <div className="shrink-0">{headerRight}</div>}
            </div>
          </div>
        )}

        <main className="flex-1 px-5 py-6 sm:px-9 lg:px-10">
          <div className="mx-auto max-w-[1160px]">{children}</div>
        </main>
      </div>

      <ApiSettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onConfigChange={(next) => setLlmConfig(next)}
      />
    </div>
  );
}
