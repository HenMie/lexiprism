"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const StormCondensation3D = dynamic(
  () => import("./StormCondensation3D").then((m) => m.StormCondensation3D),
  { ssr: false }
);

interface StormCondensationOverlayProps {
  chars: string[];
  active: boolean;
  /** Optional streaming token count; increments trigger subtle concentric prism sonar pulses */
  streamChars?: number;
  /** Emerging or top MBTI letters to subtly lock onto the 4 cardinal compass ticks */
  emergingMbti?: string;
}

interface VortexGlyph {
  ch: string;
  angle: number;
  radius: number;
  baseRadius: number;
  targetRadius: number;
  speed: number;
  tilt: number;
  size: number;
  phase: number;
  trail: Array<{ x: number; y: number }>;
}

interface CondensationPulse {
  r: number;
  maxR: number;
  alpha: number;
}

/**
 * Gravitational Typographic Vortex & Cognitive Prism Condensation Canvas.
 * Pulls real characters from the user's own prose along curved gravitational streamlines
 * into a rotating 4-axis architectural prism while Engine 2 streams semantic reasoning.
 */
export function StormCondensationOverlay({
  chars,
  active,
  streamChars = 0,
  emergingMbti,
}: StormCondensationOverlayProps) {
  const [use2DFallback, setUse2DFallback] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseQueueRef = useRef(0);
  const lastStreamRef = useRef(streamChars);
  const mbtiRef = useRef(emergingMbti);
  mbtiRef.current = emergingMbti;

  useEffect(() => {
    if (streamChars > lastStreamRef.current + 18) {
      lastStreamRef.current = streamChars;
      pulseQueueRef.current = Math.min(3, pulseQueueRef.current + 1);
    }
  }, [streamChars]);

  useEffect(() => {
    if (!use2DFallback) return;
    const canvas = canvasRef.current;
    if (!canvas || !active || chars.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 1;
    let h = 1;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let isHidden = document.hidden;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(120, rect.width);
      h = Math.max(120, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const pool = chars.slice(0, 56);
    const maxOrbit = Math.min(w * 0.44, h * 1.15);
    const orbiters: VortexGlyph[] = pool.map((ch, idx) => {
      const ratio = idx / Math.max(1, pool.length);
      const startR = maxOrbit * (0.42 + ratio * 0.58);
      return {
        ch,
        angle: ratio * Math.PI * 2 * 2.618,
        radius: startR,
        baseRadius: startR,
        targetRadius: 24 + (idx % 7) * 8.5,
        speed: 0.018 + (1 - ratio) * 0.022,
        tilt: 0.34 + (idx % 3) * 0.09,
        size: 10.5 + (idx % 4) * 2.1,
        phase: idx * 0.7,
        trail: [],
      };
    });

    const pulses: CondensationPulse[] = [];

    const drawArchitecturalCore = (t: number, cx: number, cy: number) => {
      const outerR = Math.min(w * 0.2, h * 0.41);
      const innerR = outerR * 0.56;

      ctx.save();
      // Subtle horizontal & vertical calibration crosshairs
      ctx.strokeStyle = "rgba(159, 163, 169, 0.28)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.42, cy);
      ctx.lineTo(cx + w * 0.42, cy);
      ctx.moveTo(cx, cy - h * 0.44);
      ctx.lineTo(cx, cy + h * 0.44);
      ctx.stroke();

      // Outer dashed calibration meridian ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.14);
      ctx.strokeStyle = "rgba(109, 114, 124, 0.42)";
      ctx.lineWidth = 0.85;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner counter-rotating prism diamond (4 cognitive poles)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-t * 0.32);
      ctx.strokeStyle = "#0a0b0a";
      ctx.fillStyle = "rgba(10, 11, 10, 0.04)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -innerR);
      ctx.lineTo(innerR, 0);
      ctx.lineTo(0, innerR);
      ctx.lineTo(-innerR, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vertex calibration dots
      ctx.fillStyle = "#0a0b0a";
      for (const [vx, vy] of [
        [0, -innerR],
        [innerR, 0],
        [0, innerR],
        [-innerR, 0],
      ]) {
        ctx.beginPath();
        ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Cardinal axis ticks (shows emerging MBTI letters or default I/E · S/N · F/T · P/J)
      const labels = mbtiRef.current && mbtiRef.current.length === 4
        ? mbtiRef.current.split("")
        : ["I/E", "S/N", "F/T", "P/J"];
      const tickPos: Array<[number, number]> = [
        [cx, cy - outerR - 11],
        [cx + outerR + 14, cy],
        [cx, cy + outerR + 11],
        [cx - outerR - 14, cy],
      ];
      ctx.font = `700 10.5px "Barlow Condensed", "Noto Sans SC", sans-serif`;
      ctx.fillStyle = "#404040";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 4; i++) {
        ctx.fillText(labels[i], tickPos[i][0], tickPos[i][1]);
      }

      // Center core ink anchor
      ctx.fillStyle = "#0a0b0a";
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawStaticReduced = () => {
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      drawArchitecturalCore(0, cx, cy);
      for (let i = 0; i < Math.min(28, orbiters.length); i++) {
        const item = orbiters[i];
        const r = item.targetRadius + (i % 4) * 26;
        const x = cx + Math.cos(item.angle) * r * 1.65;
        const y = cy + Math.sin(item.angle) * r * 0.48;
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = i % 3 === 0 ? "#0a0b0a" : "#595b5e";
        ctx.font = `700 ${item.size.toFixed(1)}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.ch, x, y);
        ctx.restore();
      }
    };

    if (prefersReduced) {
      drawStaticReduced();
      const roStatic = new ResizeObserver(() => {
        resize();
        drawStaticReduced();
      });
      roStatic.observe(canvas);
      return () => roStatic.disconnect();
    }

    const ro = new ResizeObserver(resize);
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
    document.addEventListener("visibilitychange", onVis);

    let tick = 0;
    const start = performance.now();
    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (!isVisible || isHidden) return;

      tick += 1;
      const t = (now - start) * 0.001;
      const cx = w * 0.5;
      const cy = h * 0.5;

      ctx.clearRect(0, 0, w, h);
      drawArchitecturalCore(t, cx, cy);

      // Emit sonar ring on new stream tokens or steady heartbeat
      if (pulseQueueRef.current > 0 || tick % 72 === 0) {
        if (pulseQueueRef.current > 0) pulseQueueRef.current -= 1;
        if (pulses.length < 6) {
          pulses.push({
            r: 14,
            maxR: Math.min(w * 0.36, h * 0.68),
            alpha: 0.42,
          });
        }
      }

      // Render sonar condensation rings
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.r += (p.maxR - p.r) * 0.055 + 0.65;
        p.alpha *= 0.962;
        if (p.alpha < 0.015 || p.r >= p.maxR) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.strokeStyle = "#0a0b0a";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(cx, cy, p.r * 1.42, p.r * 0.54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Render spiraling user characters with depth scale & ink vapor streamlines
      for (const item of orbiters) {
        // Gravitational acceleration as radius tightens
        const radiusNorm = Math.min(1, item.radius / Math.max(1, maxOrbit));
        item.angle += item.speed * (1.85 - radiusNorm * 0.95);
        item.radius += (item.targetRadius - item.radius) * 0.014;

        // Once condensed tightly near the prism core, gently recycle to outer sky
        if (item.radius < item.targetRadius + 3) {
          item.radius = item.baseRadius * (0.85 + Math.random() * 0.25);
          item.trail.length = 0;
        }

        const x = cx + Math.cos(item.angle) * item.radius * 1.62;
        const y =
          cy +
          Math.sin(item.angle) * item.radius * item.tilt +
          Math.sin(t * 1.6 + item.phase) * 3.5;

        const depth = Math.sin(item.angle); // -1 back .. +1 front
        const scale = 0.78 + (depth + 1) * 0.22;

        item.trail.push({ x, y });
        if (item.trail.length > 7) item.trail.shift();

        // Tapering ink streamline behind spiraling characters
        if (item.trail.length >= 3) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(item.trail[0].x, item.trail[0].y);
          for (let k = 1; k < item.trail.length; k++) {
            ctx.lineTo(item.trail[k].x, item.trail[k].y);
          }
          ctx.strokeStyle = radiusNorm < 0.45 ? "#0a0b0a" : "#6d727c";
          ctx.globalAlpha = Math.max(0.04, (0.16 - radiusNorm * 0.09) * ((depth + 1.4) * 0.5));
          ctx.lineWidth = 0.75;
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.cos(item.angle) * 0.16);
        ctx.globalAlpha = Math.min(0.92, (0.24 + (1 - radiusNorm) * 0.62) * (0.65 + (depth + 1) * 0.2));
        ctx.fillStyle = radiusNorm < 0.38 ? "#0a0b0a" : radiusNorm < 0.7 ? "#404040" : "#6d727c";
        ctx.font = `${depth > 0.15 ? 700 : 500} ${(item.size * scale).toFixed(1)}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.ch, 0, 0);
        ctx.restore();
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [chars, active, use2DFallback]);

  if (!active || chars.length === 0) return null;

  if (!use2DFallback) {
    return (
      <StormCondensation3D
        chars={chars}
        active={active}
        streamChars={streamChars}
        onFallback={() => setUse2DFallback(true)}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-44 sm:h-48 w-full pointer-events-none block"
    />
  );
}
