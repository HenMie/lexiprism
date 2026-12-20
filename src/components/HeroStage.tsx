"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Activity, SquareFunction } from "lucide-react";
import { AlphabetStormCanvas } from "./AlphabetStormCanvas";
import { ApiSettingsDrawer } from "./ApiSettingsDrawer";

const SAMPLE_ATTRIBUTION_BARS = [
  { h: 52, tone: "#595b5e" },
  { h: 28, tone: "#0a0b0a" },
  { h: 18, tone: "#b8babf" },
  { h: 46, tone: "#9fa3a9" },
  { h: 24, tone: "#595b5e" },
  { h: 80, tone: "#0a0b0a" },
  { h: 64, tone: "#b8babf" },
  { h: 36, tone: "#595b5e" },
  { h: 54, tone: "#9fa3a9" },
  { h: 32, tone: "#404040" },
  { h: 20, tone: "#b8babf" },
  { h: 40, tone: "#595b5e" },
  { h: 26, tone: "#0a0b0a" },
  { h: 16, tone: "#b8babf" },
  { h: 48, tone: "#595b5e" },
  { h: 30, tone: "#0a0b0a" },
  { h: 22, tone: "#b8babf" },
  { h: 44, tone: "#595b5e" },
  { h: 24, tone: "#0a0b0a" },
  { h: 18, tone: "#b8babf" },
  { h: 30, tone: "#595b5e" },
  { h: 20, tone: "#0a0b0a" },
  { h: 26, tone: "#9fa3a9" },
  { h: 16, tone: "#595b5e" },
  { h: 34, tone: "#595b5e" },
  { h: 20, tone: "#0a0b0a" },
  { h: 28, tone: "#9fa3a9" },
  { h: 14, tone: "#404040" },
  { h: 24, tone: "#595b5e" },
  { h: 16, tone: "#0a0b0a" },
  { h: 28, tone: "#9fa3a9" },
  { h: 18, tone: "#404040" },
];

const SAMPLE_JUNGIAN_METRICS: Array<{
  code: "Ti" | "Ne" | "Ni" | "Te";
  pct: number;
  swatch: string;
}> = [
  { code: "Ti", pct: 89, swatch: "/assets/swatches/swatch-ti.png" },
  { code: "Ne", pct: 82, swatch: "/assets/swatches/swatch-ne.png" },
  { code: "Ni", pct: 64, swatch: "/assets/swatches/swatch-ni.png" },
  { code: "Te", pct: 58, swatch: "/assets/swatches/swatch-te.png" },
];

// Confined to the CTA's own right boundary and upward drift so particles never collide with adjacent button
const CTA_EDGE_SPECKS = [
  { ch: "言", right: "2px", top: "-2px", dx: "2px", dy: "-11px", delay: "0ms" },
  { ch: "棱", right: "10px", top: "-3px", dx: "4px", dy: "-14px", delay: "50ms" },
  { ch: "·", right: "4px", top: "4px", dx: "5px", dy: "-8px", delay: "95ms" },
  { ch: "思", right: "18px", top: "-2px", dx: "3px", dy: "-12px", delay: "130ms" },
];

export function HeroStage() {
  const frameRef = useRef<HTMLElement>(null);
  const [stormEnabled, setStormEnabled] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <main
        ref={frameRef}
        className="hero-comp-frame"
        aria-label="言棱 · LexiPrism 首屏"
      >
        {/* Interactive Canvas2D physical character storm, right-edge ink-dust erosion & water ripples */}
        <AlphabetStormCanvas enabled={stormEnabled} containerRef={frameRef} />

        {/* Matte fiber paper texture sample anchor */}
        <div
          data-region="paper-texture"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "var(--r-paper-texture-x)",
            top: "var(--r-paper-texture-y)",
            width: "var(--r-paper-texture-w)",
            height: "var(--r-paper-texture-h)",
            backgroundImage: "url('/assets/plates/paper-texture.png')",
            backgroundRepeat: "repeat",
            backgroundSize: "31.25cqw 35.714cqw",
          }}
        />

        {/* Left architectural index rail (unified width with AppShell) */}
        <aside
          data-region="left-rail"
          aria-label="站点导航与概览"
          style={{
            position: "absolute",
            left: "var(--r-left-rail-x)",
            top: "var(--r-left-rail-y)",
            width: "var(--rail-w)",
            height: "var(--r-left-rail-h)",
            borderRight: "1px solid #d8dadd",
            zIndex: 20,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "var(--rail-px)",
              right: "var(--rail-px)",
              top: "61.6%",
              height: "1px",
              backgroundColor: "#d8dadd",
            }}
          />
        </aside>

        {/* Brand mark: 言棱 LP (unified geometry with AppShell) */}
        <div
          data-region="brand-mark"
          style={{
            position: "absolute",
            left: "var(--rail-px)",
            top: "var(--rail-pt)",
            width: "calc(var(--rail-w) - var(--rail-px) * 2)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-start",
            zIndex: 21,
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
            aria-hidden="true"
            style={{
              marginTop: "var(--rail-rule-mt)",
              width: "100%",
              height: "2px",
              backgroundColor: "#0a0b0a",
            }}
          />
        </div>

        {/* Primary vertical navigation (unified items, width & spacing with AppShell) */}
        <nav
          data-region="nav-links"
          aria-label="主导航"
          style={{
            position: "absolute",
            left: "var(--rail-px)",
            top: "var(--rail-nav-top)",
            width: "calc(var(--rail-w) - var(--rail-px) * 2)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--rail-nav-gap)",
            zIndex: 21,
          }}
        >
          <Link
            href="/"
            className="flex items-center justify-between gap-1.5 text-[#0a0b0a] no-underline"
            style={{
              fontSize: "var(--rail-nav-fs)",
              fontWeight: 700,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
            }}
          >
            <span>首页</span>
            <span
              aria-hidden="true"
              style={{
                width: "5px",
                height: "5px",
                borderRadius: "9999px",
                backgroundColor: "#0a0b0a",
                flexShrink: 0,
              }}
            />
          </Link>
          <Link
            href="/qa"
            className="text-[#404040] hover:text-[#0a0b0a] no-underline transition-colors"
            style={{
              fontSize: "var(--rail-nav-fs)",
              fontWeight: 500,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
            }}
          >
            哲学简答
          </Link>
          <Link
            href="/style"
            className="text-[#404040] hover:text-[#0a0b0a] no-underline transition-colors"
            style={{
              fontSize: "var(--rail-nav-fs)",
              fontWeight: 500,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
            }}
          >
            文字速测
          </Link>
          <Link
            href="/history"
            className="text-[#404040] hover:text-[#0a0b0a] no-underline transition-colors"
            style={{
              fontSize: "var(--rail-nav-fs)",
              fontWeight: 500,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
            }}
          >
            历史记录
          </Link>
          <Link
            href="/bank"
            className="text-[#404040] hover:text-[#0a0b0a] whitespace-nowrap no-underline transition-colors"
            style={{
              fontSize: "var(--rail-nav-fs)",
              fontWeight: 500,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
            }}
          >
            精选 102 题
          </Link>
        </nav>

        {/* Question bank count overview */}
        <div
          data-region="rail-latency"
          style={{
            position: "absolute",
            left: "var(--rail-px)",
            top: "var(--r-rail-latency-y)",
            width: "calc(var(--rail-w) - var(--rail-px) * 2)",
            height: "var(--r-rail-latency-h)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "4px",
            zIndex: 21,
          }}
        >
          <span
            style={{
              fontSize: "clamp(10.5px, 0.78vw, 12px)",
              fontWeight: 500,
              color: "#595b5e",
              lineHeight: 1.2,
            }}
          >
            精选哲学题
          </span>
          <span
            className="tabular-nums"
            style={{
              fontSize: "clamp(17px, 1.34vw, 21px)",
              fontWeight: 800,
              color: "#0a0b0a",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            102 题
          </span>
        </div>

        {/* Multi-dimensional reading summary */}
        <div
          data-region="rail-attribution"
          style={{
            position: "absolute",
            left: "var(--rail-px)",
            top: "var(--r-rail-attribution-y)",
            width: "calc(var(--rail-w) - var(--rail-px) * 2)",
            height: "var(--r-rail-attribution-h)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "4px",
            zIndex: 21,
          }}
        >
          <div
            style={{
              fontSize: "clamp(12px, 0.96vw, 14px)",
              fontWeight: 700,
              color: "#0a0b0a",
              lineHeight: 1.2,
            }}
          >
            多维解读
          </div>
          <div
            className="flex items-center justify-between tabular-nums"
            style={{ fontSize: "clamp(10.5px, 0.78vw, 12px)", color: "#595b5e", lineHeight: 1.25 }}
          >
            <span>性格型</span>
            <span style={{ color: "#2b2c2e", fontWeight: 600 }}>16 型</span>
          </div>
          <div
            className="flex items-center justify-between tabular-nums"
            style={{ fontSize: "clamp(10.5px, 0.78vw, 12px)", color: "#595b5e", lineHeight: 1.25 }}
          >
            <span>荣格维</span>
            <span style={{ color: "#2b2c2e", fontWeight: 600 }}>8 功能</span>
          </div>
        </div>

        {/* Utility icon controls: toggle live storm + open AI Settings */}
        <div
          data-region="rail-utility-icons"
          style={{
            position: "absolute",
            left: "var(--rail-px)",
            top: "var(--r-rail-utility-icons-y)",
            width: "calc(var(--rail-w) - var(--rail-px) * 2)",
            height: "var(--r-rail-utility-icons-h)",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            zIndex: 22,
          }}
        >
          <button
            type="button"
            onClick={() => setStormEnabled((v) => !v)}
            title={stormEnabled ? "暂停背景文字动效" : "开启背景文字动效"}
            aria-label={stormEnabled ? "暂停背景文字动效" : "开启背景文字动效"}
            aria-pressed={stormEnabled}
            className="flex items-center justify-center rounded border border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer bg-transparent p-0"
            style={{ width: "clamp(26px, 1.88vw, 28px)", height: "clamp(26px, 1.82vw, 28px)" }}
          >
            <Activity style={{ width: "14px", height: "14px" }} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="AI 深度解读设置"
            aria-label="AI 深度解读设置"
            className="flex items-center justify-center rounded border border-[#c5c7cb] text-[#2b2c2e] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer bg-transparent p-0"
            style={{ width: "clamp(26px, 1.88vw, 28px)", height: "clamp(26px, 1.82vw, 28px)" }}
          >
            <SquareFunction
              style={{ width: "14px", height: "14px" }}
              strokeWidth={1.85}
            />
          </button>
        </div>

        {/* Storm dispersion raster plate (multiply blended directly on figure) */}
        <figure
          data-region="storm-particles-plate"
          className="m-0 pointer-events-none"
          style={{
            position: "absolute",
            left: "var(--r-storm-particles-plate-x)",
            top: "var(--r-storm-particles-plate-y)",
            width: "var(--r-storm-particles-plate-w)",
            height: "var(--r-storm-particles-plate-h)",
            zIndex: 5,
            mixBlendMode: "multiply",
          }}
        >
          <img
            src="/assets/plates/storm-particles-plate.png"
            alt=""
            className="h-full w-full object-cover"
            style={{
              filter: "brightness(1.045) contrast(1.09)",
            }}
          />
        </figure>

        {/* Monumental display headline: 字句 / 即人格 */}
        <h1
          className="m-0 font-normal"
          style={{
            position: "absolute",
            left: "var(--r-hero-display-top-x)",
            top: "var(--r-hero-display-top-y)",
            width: "var(--r-hero-display-bottom-w)",
            height: "53.2%",
            zIndex: 15,
          }}
        >
          <span
            data-region="hero-display-top"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "67.35%",
              height: "50.7%",
              display: "flex",
              alignItems: "flex-start",
              paddingTop: "0.25cqw",
              fontFamily: "var(--font-display)",
              fontWeight: 900,
              fontSize: "13.3cqw",
              lineHeight: 0.94,
              letterSpacing: "-0.04em",
              color: "#0a0b0a",
              whiteSpace: "nowrap",
              transform: "scaleY(1.06)",
              transformOrigin: "left top",
              maskImage: "url('/assets/swatches/erode-top.png')",
              WebkitMaskImage: "url('/assets/swatches/erode-top.png')",
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
              userSelect: "none",
            }}
          >
            字句
          </span>
          <span
            data-region="hero-display-bottom"
            style={{
              position: "absolute",
              left: 0,
              top: "50.5%",
              width: "100%",
              height: "49.5%",
              display: "flex",
              alignItems: "center",
              fontFamily: "var(--font-display)",
              fontWeight: 900,
              fontSize: "13.15cqw",
              lineHeight: 0.94,
              letterSpacing: "-0.025em",
              color: "#0a0b0a",
              whiteSpace: "nowrap",
              transform: "scaleY(1.06)",
              transformOrigin: "left center",
              maskImage: "url('/assets/swatches/erode-bottom.png')",
              WebkitMaskImage: "url('/assets/swatches/erode-bottom.png')",
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
              userSelect: "none",
            }}
          >
            即人格
          </span>
        </h1>

        {/* Hero value proposition subtitle */}
        <p
          data-region="hero-subtitle"
          className="m-0"
          style={{
            position: "absolute",
            left: "var(--r-hero-subtitle-x)",
            top: "var(--r-hero-subtitle-y)",
            width: "var(--r-hero-subtitle-w)",
            height: "var(--r-hero-subtitle-h)",
            fontFamily: "var(--font-body)",
            fontWeight: 500,
            fontSize: "1.12cqw",
            lineHeight: 1.55,
            color: "#1c1d1e",
            zIndex: 15,
          }}
        >
          从字里行间读懂你的性格：文风直觉 ×
          <br />
          荣格八维深度解读，免登录即测
        </p>

        {/* Primary solid storm-black CTA with confined right-edge erosion dissolution */}
        <div
          data-region="cta-qa"
          style={{
            position: "absolute",
            left: "var(--r-cta-qa-x)",
            top: "var(--r-cta-qa-y)",
            width: "var(--r-cta-qa-w)",
            height: "var(--r-cta-qa-h)",
            padding: "0.24cqw 0.22cqw 0.18cqw 0.22cqw",
            zIndex: 20,
          }}
        >
          <Link
            href="/qa"
            className="cta-dissolve-btn group relative flex h-full w-full items-center justify-center no-underline"
            style={{
              backgroundColor: "#0a0b0a",
              color: "#f7f7f7",
              borderRadius: "0.46cqw",
              fontSize: "1.06cqw",
              fontWeight: 600,
              letterSpacing: "0.015em",
            }}
          >
            <span>开始 10 题哲学简答</span>
            <span aria-hidden="true" className="cta-edge-dissolve-mask" />
            {CTA_EDGE_SPECKS.map((g, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="cta-particle-glyph"
                style={
                  {
                    right: g.right,
                    top: g.top,
                    "--dx": g.dx,
                    "--dy": g.dy,
                    transitionDelay: g.delay,
                  } as React.CSSProperties
                }
              >
                {g.ch}
              </span>
            ))}
          </Link>
        </div>

        {/* Secondary outlined CTA */}
        <div
          data-region="cta-style"
          style={{
            position: "absolute",
            left: "var(--r-cta-style-x)",
            top: "var(--r-cta-style-y)",
            width: "var(--r-cta-style-w)",
            height: "var(--r-cta-style-h)",
            padding: "0.24cqw 0.22cqw 0.18cqw 0.22cqw",
            zIndex: 20,
          }}
        >
          <Link
            href="/style"
            className="cta-dissolve-btn group relative flex h-full w-full items-center justify-center no-underline transition-colors hover:bg-[#0a0b0a] hover:text-[#f7f7f7]"
            style={{
              backgroundColor: "transparent",
              color: "#0a0b0a",
              border: "1.25px solid #404040",
              borderRadius: "0.46cqw",
              fontSize: "1.06cqw",
              fontWeight: 600,
              letterSpacing: "0.015em",
            }}
          >
            <span>粘贴文字速测</span>
          </Link>
        </div>

        {/* Condensed metallic-silver & jet-black reflection sample result aligned 1:1 over water reflection */}
        <Link
          href="/result?demo=1"
          title="查看完整的 INTP 示例性格报告"
          data-region="result-reflection-title"
          className="no-underline hover:opacity-85 transition-opacity"
          style={{
            position: "absolute",
            left: "var(--r-result-reflection-title-x)",
            top: "var(--r-result-reflection-title-y)",
            width: "var(--r-result-reflection-title-w)",
            height: "var(--r-result-reflection-title-h)",
            display: "flex",
            alignItems: "baseline",
            whiteSpace: "nowrap",
            zIndex: 20,
          }}
        >
          <span
            style={{
              display: "inline-block",
              fontFamily: "var(--font-condensed)",
              fontWeight: 700,
              fontSize: "4.15cqw",
              lineHeight: 0.96,
              letterSpacing: "0.09em",
              color: "#6d727c",
              textShadow:
                "0 -1px 0 rgba(255,255,255,0.9), 0 1px 1px rgba(10,11,10,0.14)",
            }}
          >
            INTP
          </span>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "3.2cqw",
              lineHeight: 1.0,
              color: "#6d727c",
              margin: "0 0.72cqw",
            }}
          >
            ·
          </span>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "3.55cqw",
              lineHeight: 1.0,
              letterSpacing: "0.015em",
              color: "#0a0b0a",
            }}
          >
            逻辑学家
          </span>
          <span
            className="tabular-nums"
            style={{
              marginLeft: "0.75cqw",
              fontFamily: "var(--font-body)",
              fontWeight: 500,
              fontSize: "1.08cqw",
              color: "#595b5e",
            }}
          >
            (示例 41.8%)
          </span>
        </Link>

        {/* Mirrored water-ripple reflection plate aligned 1:1 directly beneath INTP · 逻辑学家 */}
        <figure
          data-region="water-ripple-plate"
          className="m-0 pointer-events-none"
          style={{
            position: "absolute",
            left: "57.6%",
            top: "var(--r-water-ripple-plate-y)",
            width: "32.4%",
            height: "var(--r-water-ripple-plate-h)",
            zIndex: 8,
            mixBlendMode: "multiply",
          }}
        >
          <img
            src="/assets/plates/water-ripple-plate.png"
            alt=""
            className="h-full w-full object-fill"
            style={{
              filter: "brightness(1.045) contrast(1.09)",
            }}
          />
        </figure>

        {/* Bottom 4-column architectural hairline strip */}
        <section
          data-region="bottom-strip-bar"
          aria-label="示例报告维度概览"
          style={{
            position: "absolute",
            left: "var(--r-bottom-strip-bar-x)",
            top: "var(--r-bottom-strip-bar-y)",
            width: "var(--r-bottom-strip-bar-w)",
            height: "var(--r-bottom-strip-bar-h)",
            borderTop: "1px solid #d8dadd",
            zIndex: 18,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "25%",
              top: 0,
              bottom: 0,
              width: "1px",
              backgroundColor: "#d8dadd",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: "1px",
              backgroundColor: "#d8dadd",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "75%",
              top: 0,
              bottom: 0,
              width: "1px",
              backgroundColor: "#d8dadd",
            }}
          />
        </section>

        {/* Column 1: Sample sentence-level attribution */}
        <h2
          data-region="col1-title"
          className="m-0"
          style={{
            position: "absolute",
            left: "var(--r-col1-title-x)",
            top: "var(--r-col1-title-y)",
            width: "var(--r-col1-title-w)",
            height: "var(--r-col1-title-h)",
            fontSize: "1.14cqw",
            fontWeight: 700,
            color: "#0a0b0a",
            lineHeight: 1.25,
            whiteSpace: "nowrap",
            zIndex: 19,
          }}
        >
          示例逐句解读
        </h2>
        <div
          data-region="col1-chart"
          aria-label="示例逐句影响分布"
          style={{
            position: "absolute",
            left: "var(--r-col1-chart-x)",
            top: "var(--r-col1-chart-y)",
            width: "var(--r-col1-chart-w)",
            height: "var(--r-col1-chart-h)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            zIndex: 19,
          }}
        >
          <div
            className="flex items-end justify-between"
            style={{ height: "74%", paddingLeft: "0.25cqw", paddingRight: "0.25cqw" }}
          >
            {SAMPLE_ATTRIBUTION_BARS.map((bar, idx) => (
              <span
                key={idx}
                className="origin-bottom transition-transform duration-200 hover:scale-y-125"
                style={{
                  width: "2.1%",
                  height: `${bar.h}%`,
                  backgroundColor: bar.tone,
                  borderRadius: "1px 1px 0 0",
                }}
              />
            ))}
          </div>
          <div
            className="flex items-center justify-between border-t border-[#e2e3e5] pt-[0.35cqw] pb-[0.35cqw]"
            style={{
              fontSize: "0.62cqw",
              color: "#595b5e",
              lineHeight: 1.1,
              paddingLeft: "0.2cqw",
              paddingRight: "0.2cqw",
            }}
          >
            <span>措辞</span>
            <span>节奏</span>
            <span>标点</span>
            <span>情绪</span>
            <span>八维</span>
          </div>
        </div>

        {/* Column 2: Stylometry vs deep reading consensus (marked as sample) */}
        <h2
          data-region="col2-title"
          className="m-0 tabular-nums"
          style={{
            position: "absolute",
            left: "var(--r-col2-title-x)",
            top: "var(--r-col2-title-y)",
            width: "var(--r-col2-title-w)",
            height: "var(--r-col2-title-h)",
            fontSize: "1.12cqw",
            fontWeight: 700,
            color: "#0a0b0a",
            lineHeight: 1.25,
            whiteSpace: "nowrap",
            zIndex: 19,
          }}
        >
          文风与语义 · 示例一致 86%
        </h2>
        <figure
          data-region="col2-wave-plate"
          className="m-0 pointer-events-none"
          style={{
            position: "absolute",
            left: "var(--r-col2-wave-plate-x)",
            top: "var(--r-col2-wave-plate-y)",
            width: "var(--r-col2-wave-plate-w)",
            height: "var(--r-col2-wave-plate-h)",
            zIndex: 19,
            mixBlendMode: "multiply",
          }}
        >
          <img
            src="/assets/plates/col2-wave-plate.png"
            alt=""
            className="h-full w-full object-cover"
            style={{
              filter: "brightness(1.045) contrast(1.09)",
            }}
          />
        </figure>
        <div
          data-region="col2-pills"
          style={{
            position: "absolute",
            left: "var(--r-col2-pills-x)",
            top: "var(--r-col2-pills-y)",
            width: "var(--r-col2-pills-w)",
            height: "var(--r-col2-pills-h)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 19,
          }}
        >
          <span
            className="inline-flex items-center rounded-full border border-[#d0d2d6]"
            style={{
              padding: "0.14cqw 0.72cqw",
              fontSize: "0.94cqw",
              fontWeight: 500,
              color: "#404040",
              lineHeight: 1.2,
              letterSpacing: "-0.04em",
            }}
          >
            文风直觉
          </span>
          <span
            className="inline-flex items-center rounded-full border border-[#d0d2d6]"
            style={{
              padding: "0.14cqw 0.72cqw",
              fontSize: "0.94cqw",
              fontWeight: 500,
              color: "#404040",
              lineHeight: 1.2,
              letterSpacing: "-0.04em",
            }}
          >
            深度解读
          </span>
        </div>

        {/* Column 3: Jungian 8-function sample signals with 4 distinct procedural ink swatches */}
        <h2
          data-region="col3-title"
          className="m-0"
          style={{
            position: "absolute",
            left: "var(--r-col3-title-x)",
            top: "var(--r-col3-title-y)",
            width: "var(--r-col3-title-w)",
            height: "var(--r-col3-title-h)",
            fontSize: "1.14cqw",
            fontWeight: 700,
            color: "#0a0b0a",
            lineHeight: 1.25,
            whiteSpace: "nowrap",
            zIndex: 19,
          }}
        >
          荣格八维示例 Ti · Ne
        </h2>
        <div
          data-region="col3-metrics"
          style={{
            position: "absolute",
            left: "var(--r-col3-metrics-x)",
            top: "var(--r-col3-metrics-y)",
            width: "var(--r-col3-metrics-w)",
            height: "var(--r-col3-metrics-h)",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gridTemplateRows: "1fr 1fr",
            columnGap: "0.85cqw",
            rowGap: "0.55cqw",
            alignItems: "center",
            paddingRight: "0.2cqw",
            zIndex: 19,
          }}
        >
          {SAMPLE_JUNGIAN_METRICS.map((item) => (
            <div
              key={item.code}
              className="flex items-center justify-between gap-[0.45cqw] min-w-0"
            >
              <div className="flex-1 min-w-0">
                <div
                  className="flex items-baseline justify-between tabular-nums"
                  style={{ marginBottom: "0.35cqw", lineHeight: 1.1 }}
                >
                  <span
                    style={{
                      fontSize: "1.02cqw",
                      fontWeight: 600,
                      color: "#0a0b0a",
                    }}
                  >
                    {item.code}
                  </span>
                  <span
                    style={{
                      fontSize: "1.02cqw",
                      fontWeight: 500,
                      color: "#0a0b0a",
                    }}
                  >
                    {item.pct}%
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "0.22cqw",
                    backgroundColor: "#dfdfe2",
                    borderRadius: "9999px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${item.pct}%`,
                      height: "100%",
                      backgroundColor: "#0a0b0a",
                    }}
                  />
                </div>
              </div>
              <img
                src={item.swatch}
                alt=""
                aria-hidden="true"
                style={{
                  width: "1.95cqw",
                  height: "1.95cqw",
                  flexShrink: 0,
                  objectFit: "cover",
                  borderRadius: "0.32cqw",
                  border: "1px solid #d0d2d6",
                }}
              />
            </div>
          ))}
        </div>

        {/* Column 4: Dual-engine methodology */}
        <h2
          data-region="col4-title"
          className="m-0"
          style={{
            position: "absolute",
            left: "var(--r-col4-title-x)",
            top: "var(--r-col4-title-y)",
            width: "var(--r-col4-title-w)",
            height: "var(--r-col4-title-h)",
            fontSize: "1.14cqw",
            fontWeight: 700,
            color: "#0a0b0a",
            lineHeight: 1.25,
            whiteSpace: "nowrap",
            zIndex: 19,
          }}
        >
          表里对照解读
        </h2>
        <div
          data-region="col4-body"
          style={{
            position: "absolute",
            left: "var(--r-col4-body-x)",
            top: "var(--r-col4-body-y)",
            width: "var(--r-col4-body-w)",
            height: "var(--r-col4-body-h)",
            fontSize: "0.94cqw",
            fontWeight: 400,
            lineHeight: 1.55,
            color: "#404040",
            zIndex: 19,
          }}
        >
          <div>字面语气与观点互证</div>
          <div>逐句拆解表达习惯</div>
          <div>荣格八维性格解析</div>
        </div>
        <figure
          data-region="col4-grain-plate"
          className="m-0 pointer-events-none flex items-center justify-center"
          style={{
            position: "absolute",
            left: "var(--r-col4-grain-plate-x)",
            top: "var(--r-col4-grain-plate-y)",
            width: "var(--r-col4-grain-plate-w)",
            height: "var(--r-col4-grain-plate-h)",
            padding: "0.35cqw 0.48cqw 0.58cqw 0.45cqw",
            zIndex: 19,
          }}
        >
          <img
            src="/assets/plates/col4-grain-plate.png"
            alt=""
            className="h-full w-full object-contain rounded-[0.45cqw] border border-[#d5d7da]"
          />
        </figure>
      </main>

      <ApiSettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}
