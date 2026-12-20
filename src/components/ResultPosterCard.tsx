"use client";

import { forwardRef } from "react";
import { FUNCTION_META, MBTI_PROFILES } from "@/data/mbtiProfiles";
import type { CognitiveFunction, FusedReport } from "@/types/aimbti";

interface ResultPosterCardProps {
  report: FusedReport;
}

export const ResultPosterCard = forwardRef<HTMLDivElement, ResultPosterCardProps>(
  function ResultPosterCard({ report }, ref) {
    const profile = MBTI_PROFILES[report.topMbti];
    const topProb = report.top3[0]?.probability ?? 0;
    const topFunctions = (Object.entries(report.fusedJungian) as Array<[CognitiveFunction, number]>)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const dateStr = new Date(report.createdAt).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    const bestQuote =
      report.engine2.evidence?.[0]?.quote ||
      report.engine1.perQuestion[0]?.attributions
        ?.slice()
        .sort((a, b) => b.strength - a.strength)[0]?.sentence ||
      profile.oneLiner;

    return (
      <div
        ref={ref}
        style={{
          width: 720,
          padding: 48,
          backgroundColor: "#f7f7f7",
          color: "#0a0b0a",
          fontFamily: "var(--font-body)",
          border: "1px solid #d8dadd",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top editorial bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid #0a0b0a",
            paddingBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.02em" }}>
              言棱 LP
            </span>
            <span style={{ fontSize: 12, color: "#595b5e", letterSpacing: "0.06em" }}>
              性格画像卡
            </span>
          </div>
          <span style={{ fontSize: 12, color: "#595b5e", fontVariantNumeric: "tabular-nums" }}>
            {dateStr} · {report.isDemo ? "示例报告" : report.mode === "qa" ? "哲学简答" : "文字速测"}
          </span>
        </div>

        {/* Monumental MBTI Display */}
        <div style={{ marginTop: 32, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span
                style={{
                  fontSize: 82,
                  fontWeight: 700,
                  lineHeight: 0.95,
                  letterSpacing: "-0.03em",
                  fontFamily: "var(--font-condensed)",
                }}
              >
                {report.topMbti}
              </span>
              <span style={{ fontSize: 36, fontWeight: 900, lineHeight: 1 }}>
                {profile.title}
              </span>
            </div>
            <div style={{ fontSize: 12, color: "#595b5e", fontWeight: 600, marginTop: 8 }}>
              {profile.nickname} · {profile.enTitle}
            </div>
          </div>

          <div style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
            <div style={{ fontSize: 30, fontWeight: 900 }}>{(topProb * 100).toFixed(1)}%</div>
            <div style={{ fontSize: 11, color: "#595b5e" }}>
              表里一致度 {report.consensusScore}%
            </div>
          </div>
        </div>

        {/* Headline */}
        <div
          style={{
            marginTop: 22,
            padding: "14px 18px",
            borderLeft: "3px solid #0a0b0a",
            backgroundColor: "#efefed",
            fontSize: 15,
            fontWeight: 700,
            lineHeight: 1.55,
          }}
        >
          「{report.engine2.headline || profile.oneLiner}」
        </div>

        {/* 4-Axis Spectrum */}
        <div
          style={{
            marginTop: 26,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
            borderTop: "1px solid #d8dadd",
            borderBottom: "1px solid #d8dadd",
            padding: "20px 0",
          }}
        >
          {(
            [
              { left: "I 内倾", right: "E 外倾", val: report.fusedAxis.ie },
              { left: "S 实感", right: "N 直觉", val: report.fusedAxis.ns },
              { left: "F 情感", right: "T 思考", val: report.fusedAxis.tf },
              { left: "P 感知", right: "J 判断", val: report.fusedAxis.pj },
            ] as const
          ).map((ax) => {
            const pct = Math.round(((ax.val + 1) / 2) * 100);
            return (
              <div key={ax.left}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: 700,
                    marginBottom: 6,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  <span style={{ color: pct < 50 ? "#0a0b0a" : "#595b5e" }}>
                    {ax.left} {100 - pct}%
                  </span>
                  <span style={{ color: pct >= 50 ? "#0a0b0a" : "#595b5e" }}>
                    {pct}% {ax.right}
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    backgroundColor: "#dfdfe2",
                    borderRadius: 99,
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: pct >= 50 ? "50%" : `${pct}%`,
                      width: `${Math.abs(pct - 50)}%`,
                      backgroundColor: "#0a0b0a",
                      borderRadius: 99,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Top 4 Jungian Functions */}
        <div style={{ marginTop: 22 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#595b5e" }}>
            核心认知功能 TOP 4
          </div>
          <div
            style={{
              marginTop: 10,
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 12,
            }}
          >
            {topFunctions.map(([fn, score]) => (
              <div
                key={fn}
                style={{
                  border: "1px solid #d8dadd",
                  backgroundColor: "#ffffff",
                  padding: "10px 12px",
                  borderRadius: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 18, fontWeight: 900 }}>{fn}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                    {score}%
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "#595b5e", marginTop: 2 }}>
                  {FUNCTION_META[fn].cnName}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* High-signal Quote */}
        <div style={{ marginTop: 24, borderTop: "1px solid #d8dadd", paddingTop: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#595b5e" }}>最能代表你的原句</div>
          <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.7, color: "#2b2c2e" }}>
            “{bestQuote.slice(0, 110)}”
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: 28,
            paddingTop: 14,
            borderTop: "1px solid #0a0b0a",
            display: "flex",
            justifyContent: "space-between",
            fontSize: 11,
            color: "#595b5e",
          }}
        >
          <span>字句即人格 · 言棱 LexiPrism</span>
          <span>从真实文字读懂你的性格</span>
        </div>
      </div>
    );
  }
);
