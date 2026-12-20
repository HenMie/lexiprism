"use client";

import { useEffect, useRef } from "react";

interface HeroWaveCanvasProps {
  enabled: boolean;
  highlightEngine: "both" | "e1" | "e2";
}

interface WaveDot {
  u: number;
  spread: number;
  r: number;
  stream: 0 | 1;
  phase: number;
  shade: number;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildWaveDots(): WaveDot[] {
  const rand = mulberry32(862026);
  const dots: WaveDot[] = [];
  for (let i = 0; i < 290; i++) {
    const u = rand();
    // Tapered horizontal envelope matching archival ink spray
    const stream: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const spread = (rand() - 0.5) * (rand() < 0.72 ? 1.0 : 2.1);
    dots.push({
      u,
      spread,
      r: 0.65 + rand() * 1.15,
      stream,
      phase: rand() * Math.PI * 2,
      shade: rand(),
    });
  }
  return dots;
}

const WAVE_DOTS = buildWaveDots();

/**
 * Dual-engine ink-particle harmonic interference wave for Hero Col 2:
 * Visualizes Engine 1 (文风直觉) & Engine 2 (深度解读) oscillating in 86% consensus lock.
 */
export function HeroWaveCanvas({ enabled, highlightEngine }: HeroWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const highlightRef = useRef(highlightEngine);
  highlightRef.current = highlightEngine;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 1;
    let height = 1;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let isHidden = document.hidden;
    let hoverU = -1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);
      const midY = height * 0.52;
      const amp = height * 0.25;
      const mode = highlightRef.current;

      // Subtle architectural baseline hairline
      ctx.save();
      ctx.strokeStyle = "rgba(159, 163, 169, 0.28)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(4, midY);
      ctx.lineTo(width - 4, midY);
      ctx.stroke();

      // Primary and secondary harmonic filaments (Engine 1 solid ink vs Engine 2 silver-slate)
      const drawFilament = (
        stream: 0 | 1,
        stroke: string,
        alpha: number,
        lineWidth: number
      ) => {
        ctx.beginPath();
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * width;
          const env = Math.sin(u * Math.PI);
          const wave =
            stream === 0
              ? Math.sin(u * Math.PI * 2.45 - timeSec * 1.45) * amp * env
              : Math.sin(u * Math.PI * 2.45 - timeSec * 1.45 + 0.42) * amp * 0.88 * env +
                Math.sin(u * Math.PI * 5.2 + timeSec * 0.9) * amp * 0.14 * env;
          let y = midY + wave;
          if (hoverU >= 0) {
            const dist = Math.abs(u - hoverU);
            if (dist < 0.22) {
              const lift = Math.cos((dist / 0.22) * (Math.PI * 0.5));
              y += (stream === 0 ? -1 : 1) * lift * height * 0.08;
            }
          }
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = stroke;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      const e1Emphasis = mode === "e1" ? 1 : mode === "e2" ? 0.24 : 0.78;
      const e2Emphasis = mode === "e2" ? 1 : mode === "e1" ? 0.24 : 0.68;

      drawFilament(1, "#6d727c", e2Emphasis * 0.55, 1.0);
      drawFilament(0, "#0a0b0a", e1Emphasis * 0.65, 1.15);

      // Ink particle spray hugging both phase-locked harmonic waves
      for (let i = 0; i < WAVE_DOTS.length; i++) {
        const d = WAVE_DOTS[i];
        const env = Math.sin(d.u * Math.PI);
        if (env < 0.04) continue;

        const x = d.u * width;
        const baseWave =
          d.stream === 0
            ? Math.sin(d.u * Math.PI * 2.45 - timeSec * 1.45) * amp * env
            : Math.sin(d.u * Math.PI * 2.45 - timeSec * 1.45 + 0.42) * amp * 0.88 * env;

        const breath =
          Math.sin(timeSec * 1.8 + d.phase) * (1.4 + Math.abs(d.spread) * 1.1);
        let y = midY + baseWave + d.spread * (height * 0.14 * env + 1.8) + breath;

        if (hoverU >= 0) {
          const dist = Math.abs(d.u - hoverU);
          if (dist < 0.2) {
            const pull = Math.cos((dist / 0.2) * (Math.PI * 0.5));
            y += (d.stream === 0 ? -1 : 1) * pull * height * 0.1;
          }
        }

        const emphasis = d.stream === 0 ? e1Emphasis : e2Emphasis;
        const alpha =
          Math.max(0.08, (0.28 + env * 0.62 - Math.abs(d.spread) * 0.22) * emphasis);
        ctx.globalAlpha = Math.min(0.95, alpha);
        ctx.fillStyle =
          d.stream === 0
            ? d.shade < 0.55
              ? "#0a0b0a"
              : "#404040"
            : d.shade < 0.55
              ? "#595b5e"
              : "#8a8f98";

        const sz = d.r * Math.max(0.75, Math.min(1.25, width / 280));
        ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
      }
      ctx.restore();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      hoverU = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    };
    const onPointerLeave = () => {
      hoverU = -1;
    };

    resize();
    drawFrame(0.6);

    const ro = new ResizeObserver(() => {
      resize();
      if (!enabled || prefersReduced) drawFrame(0.6);
    });
    ro.observe(canvas);

    if (!enabled || prefersReduced) {
      return () => ro.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const onVis = () => {
      isHidden = document.hidden;
    };

    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVis);

    const start = performance.now();
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!isVisible || isHidden || width < 20) return;
      drawFrame((now - start) * 0.001 + 0.6);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block cursor-crosshair"
    />
  );
}
