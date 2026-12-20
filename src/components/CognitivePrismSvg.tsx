"use client";

import { useEffect, useRef, useState } from "react";
import type { CognitiveFunction, MbtiCode } from "@/types/aimbti";

interface CognitivePrismSvgProps {
  code: MbtiCode;
  stack: [CognitiveFunction, CognitiveFunction, CognitiveFunction, CognitiveFunction];
}

const CX = 76;
const CY = 76;
const MAX_R = 52;

const SPOKE_LABELS = [
  { label: "N", x: 76, y: 12 },
  { label: "T", x: 123, y: 31 },
  { label: "E", x: 141, y: 79 },
  { label: "J", x: 123, y: 127 },
  { label: "S", x: 76, y: 146 },
  { label: "F", x: 29, y: 127 },
  { label: "I", x: 11, y: 79 },
  { label: "P", x: 29, y: 31 },
];

function computeTargetRadii(code: MbtiCode, stack: CognitiveFunction[]): number[] {
  const isE = code[0] === "E";
  const isN = code[1] === "N";
  const isT = code[2] === "T";
  const isJ = code[3] === "J";
  const dom = stack[0];
  const aux = stack[1];

  const tStrength = dom.startsWith("T") ? 0.92 : aux.startsWith("T") ? 0.72 : 0.34;
  const fStrength = dom.startsWith("F") ? 0.92 : aux.startsWith("F") ? 0.72 : 0.34;

  return [
    isN ? 0.88 : 0.28,
    isT ? tStrength : 0.34,
    isE ? 0.88 : 0.28,
    isJ ? 0.84 : 0.32,
    isN ? 0.28 : 0.88,
    isT ? 0.34 : fStrength,
    isE ? 0.28 : 0.88,
    isJ ? 0.32 : 0.84,
  ];
}

/**
 * Pure geometric architectural SVG prism that fluidly morphs across all 16 MBTI types.
 * Uses cross-browser RAF exponential ease-out interpolation (zero Chromium-only SVG `d` dependency).
 */
export function CognitivePrismSvg({ code, stack }: CognitivePrismSvgProps) {
  const [radii, setRadii] = useState<number[]>(() => computeTargetRadii(code, stack));
  const currentRef = useRef<number[]>(radii);
  const stackKey = stack.join("-");

  useEffect(() => {
    const target = computeTargetRadii(code, stack);
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      currentRef.current = target;
      setRadii(target);
      return;
    }

    const from = [...currentRef.current];
    let start: number | null = null;
    const duration = 440;
    let rafId = 0;

    const tick = (now: number) => {
      if (start === null) start = now;
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const next = target.map((v, i) => from[i] + (v - from[i]) * eased);
      currentRef.current = next;
      setRadii(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, stackKey]);

  const pts = radii.map((r, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    return {
      x: Number((CX + Math.cos(angle) * r * MAX_R).toFixed(1)),
      y: Number((CY + Math.sin(angle) * r * MAX_R).toFixed(1)),
    };
  });

  const pathD =
    pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") + " Z";
  const innerPathD =
    pts
      .map((p, i) => {
        const ix = (CX + (p.x - CX) * 0.5).toFixed(1);
        const iy = (CY + (p.y - CY) * 0.5).toFixed(1);
        return `${i === 0 ? "M" : "L"} ${ix} ${iy}`;
      })
      .join(" ") + " Z";

  const activeLetters = new Set(code.split(""));

  return (
    <svg
      viewBox="0 0 152 152"
      className="h-[116px] w-[116px] sm:h-[128px] sm:w-[128px] shrink-0 overflow-visible select-none"
      aria-label={`${code} 四维认知几何棱镜`}
      role="img"
    >
      <circle cx={CX} cy={CY} r={MAX_R} fill="none" stroke="#d8dadd" strokeWidth="0.85" />
      <circle
        cx={CX}
        cy={CY}
        r={34}
        fill="none"
        stroke="#e5e6e8"
        strokeWidth="0.75"
        strokeDasharray="2 3"
      />
      <circle cx={CX} cy={CY} r={16} fill="none" stroke="#e5e6e8" strokeWidth="0.75" />

      {[0, 1, 2, 3].map((i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1={CX + Math.cos(a) * MAX_R}
            y1={CY + Math.sin(a) * MAX_R}
            x2={CX - Math.cos(a) * MAX_R}
            y2={CY - Math.sin(a) * MAX_R}
            stroke="#e5e6e8"
            strokeWidth="0.75"
          />
        );
      })}

      <path
        d={pathD}
        fill="rgba(10, 11, 10, 0.085)"
        stroke="#0a0b0a"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d={innerPathD}
        fill="rgba(10, 11, 10, 0.045)"
        stroke="#6d727c"
        strokeWidth="0.9"
        strokeDasharray="2 2"
        strokeLinejoin="round"
      />

      {pts.map((p, idx) => {
        const isMajor = activeLetters.has(SPOKE_LABELS[idx].label);
        return (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r={isMajor ? 3.2 : 1.7}
            fill={isMajor ? "#0a0b0a" : "#9fa3a9"}
            stroke="#f7f7f7"
            strokeWidth={isMajor ? 1.2 : 0}
          />
        );
      })}

      <circle cx={CX} cy={CY} r="2" fill="#0a0b0a" />

      {SPOKE_LABELS.map((item) => {
        const isActive = activeLetters.has(item.label);
        return (
          <text
            key={item.label}
            x={item.x}
            y={item.y}
            textAnchor="middle"
            dominantBaseline="central"
            style={{
              fontFamily: "var(--font-condensed)",
              fontSize: isActive ? "12px" : "10px",
              fontWeight: isActive ? 700 : 500,
              fill: isActive ? "#0a0b0a" : "#8e949b",
              transition: "fill 260ms ease",
            }}
          >
            {item.label}
          </text>
        );
      })}
    </svg>
  );
}
