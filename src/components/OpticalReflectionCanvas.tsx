"use client";

import { useEffect, useRef } from "react";

interface OpticalReflectionCanvasProps {
  code: string;
  title: string;
  /** Increment to trigger an optical water-surface shockwave (e.g., when switching MBTI type) */
  pulseKey?: string | number;
  height?: number;
}

/**
 * Real-time Canvas2D Horizontal-Scanline Optical Water Refraction Reflection.
 * Renders the active MBTI code & Chinese archetype flipped into matte paper water
 * with multi-octave traveling ripples, pointer-disturbed wake, and transition shockwaves.
 */
export function OpticalReflectionCanvas({
  code,
  title,
  pulseKey,
  height = 40,
}: OpticalReflectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseStrengthRef = useRef(0);

  useEffect(() => {
    pulseStrengthRef.current = 1;
  }, [pulseKey, code, title]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return;

    let width = 1;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let isHidden = document.hidden;
    let pointerX = -1;

    const renderSourceText = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(120, Math.round(rect.width));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      offCtx.clearRect(0, 0, width, height);

      // Draw flipped typography tightly aligned beneath the real header text
      offCtx.save();
      offCtx.translate(0, 2);
      offCtx.scale(1, -0.58);

      const isSmall = width < 400;
      const codeSize = isSmall ? 54 : 68;
      const titleSize = isSmall ? 28 : 34;

      offCtx.fillStyle = "#595b5e";
      offCtx.textBaseline = "alphabetic";
      offCtx.font = `700 ${codeSize}px "Barlow Condensed", "Noto Sans SC", sans-serif`;
      offCtx.fillText(code, 0, 0);
      const codeMetrics = offCtx.measureText(code);

      offCtx.fillStyle = "#404040";
      offCtx.font = `800 ${titleSize}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;
      offCtx.fillText(title, codeMetrics.width + 12, -2);
      offCtx.restore();
    };

    const drawRefraction = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const shock = pulseStrengthRef.current;

      const sliceStep = 1.5;
      for (let y = 0; y < height; y += sliceStep) {
        const ny = y / height; // 0 at waterline, 1 at bottom fade
        const depthFactor = 0.25 + ny * 1.15;

        const baseWave =
          Math.sin(ny * 15 - t * 2.15) * (1.2 + ny * 2.1) +
          Math.sin(ny * 29 + t * 1.35) * (0.55 + ny * 0.9);
        const shockWave =
          shock > 0.01
            ? Math.sin(ny * 22 - t * 8.5) * shock * (4.2 * depthFactor)
            : 0;
        const dx = baseWave + shockWave - ny * 4.5;

        const alpha = Math.max(0, 0.34 * Math.pow(1 - ny, 1.45) * (1 - shock * 0.18));
        if (alpha < 0.008) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          offscreen,
          0,
          y * dpr,
          width * dpr,
          sliceStep * dpr,
          dx,
          y,
          width,
          sliceStep + 0.35
        );
        ctx.restore();
      }

      // Subtle hairline water caustics + shockwave ripple lines
      ctx.save();
      const lineCount = 4;
      for (let i = 0; i < lineCount; i++) {
        const ly = 5 + i * (height * 0.22);
        const phase = t * 1.3 + i * 1.7;
        const cx =
          pointerX >= 0
            ? pointerX
            : 40 + ((i * 68 + Math.sin(phase) * 18) % Math.max(80, width * 0.62));
        const halfLen = 18 + i * 10 + shock * 28;
        ctx.strokeStyle = "#8a8f98";
        ctx.globalAlpha = Math.max(0, (0.14 - i * 0.025) + shock * 0.18);
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(Math.max(0, cx - halfLen), ly);
        ctx.lineTo(Math.min(width, cx + halfLen), ly);
        ctx.stroke();
      }
      ctx.restore();

      pulseStrengthRef.current *= 0.93;
      if (pulseStrengthRef.current < 0.005) pulseStrengthRef.current = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pulseStrengthRef.current = Math.max(pulseStrengthRef.current, 0.28);
    };
    const onPointerLeave = () => {
      pointerX = -1;
    };

    renderSourceText();
    // Re-render once fonts settle
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        renderSourceText();
        if (prefersReduced) drawRefraction(0.4);
      });
    }

    if (prefersReduced) {
      pulseStrengthRef.current = 0;
      drawRefraction(0.4);
      const roStatic = new ResizeObserver(() => {
        renderSourceText();
        drawRefraction(0.4);
      });
      roStatic.observe(canvas);
      return () => roStatic.disconnect();
    }

    const ro = new ResizeObserver(renderSourceText);
    ro.observe(canvas);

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
      if (!isVisible || isHidden) return;
      drawRefraction((now - start) * 0.001);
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
  }, [code, title, height]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block w-full select-none -mt-0.5"
      style={{ height }}
    />
  );
}
