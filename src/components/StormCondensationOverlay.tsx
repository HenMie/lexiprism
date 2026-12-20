"use client";

import { useEffect, useRef } from "react";

interface StormCondensationOverlayProps {
  chars: string[];
  active: boolean;
}

export function StormCondensationOverlay({
  chars,
  active,
}: StormCondensationOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || chars.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const orbiters = chars.slice(0, 40).map((ch, idx) => ({
      ch,
      angle: (idx / Math.min(40, chars.length)) * Math.PI * 2 + Math.random() * 0.4,
      radius: Math.max(w, h) * (0.28 + Math.random() * 0.25),
      targetRadius: 16 + Math.random() * 34,
      speed: 0.032 + Math.random() * 0.025,
      size: 11 + Math.random() * 6,
    }));

    let rafId = 0;
    const frame = () => {
      rafId = window.requestAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);

      for (const item of orbiters) {
        item.angle += item.speed;
        item.radius += (item.targetRadius - item.radius) * 0.032;
        const x = cx + Math.cos(item.angle) * item.radius * 1.65;
        const y = cy + Math.sin(item.angle) * item.radius * 0.55;
        const distNorm = Math.min(1, item.radius / (Math.max(w, h) * 0.45));

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(item.angle * 0.25);
        ctx.globalAlpha = 0.25 + (1 - distNorm) * 0.6;
        ctx.fillStyle = distNorm < 0.3 ? "#0a0b0a" : "#595b5e";
        ctx.font = `700 ${item.size.toFixed(1)}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.ch, 0, 0);
        ctx.restore();
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [chars, active]);

  if (!active || chars.length === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-24 w-full pointer-events-none"
    />
  );
}
