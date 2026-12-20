"use client";

import { useEffect, useRef } from "react";

interface TrailPoint {
  x: number;
  y: number;
}

interface GlyphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  size: number;
  angle: number;
  vAngle: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  tone: string;
  layer: number;
  isDust?: boolean;
  seedPhase: number;
  trail: TrailPoint[];
  energy: number;
}

interface WaterRipple {
  x: number;
  y: number;
  rx: number;
  ry: number;
  maxRx: number;
  alpha: number;
  secondary?: boolean;
}

interface ShockwaveRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface SplashDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
}

interface WakeMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  r: number;
  char?: string;
}

interface StaticSpeck {
  nx: number;
  ny: number;
  r: number;
  color: string;
  alpha: number;
  char?: string;
  rot?: number;
  phase: number;
}

const STORM_GLYPHS = [
  "字", "句", "言", "思", "辨", "觉", "析", "象", "脉", "界",
  "序", "意", "律", "影", "棱", "熵", "理", "心", "构", "观",
  "知", "行", "感", "问", "真", "空", "声", "静", "微", "镜",
  "「", "」", "?", "!", "·", ";", "—", "I", "N", "T", "P", "F", "E", "S", "J",
];

const INK_TONES = ["#0a0b0a", "#1c1d1e", "#2b2c2e", "#404040", "#595b5e", "#767b84", "#969ba4"];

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

function buildLowerBurstField(): StaticSpeck[] {
  const rand = mulberry32(20261221);
  const specks: StaticSpeck[] = [];

  // Dense lower-left disintegration plume erupting straight off the eroded right stroke of 「格」
  for (let i = 0; i < 250; i++) {
    const dist = Math.pow(rand(), 1.5);
    const nx = 0.482 + dist * 0.14;
    const ny = 0.342 + rand() * 0.228 + (rand() - 0.5) * dist * 0.065;
    const isGlyph = i % 4 === 0 && dist > 0.15;
    specks.push({
      nx,
      ny,
      r: 0.9 + rand() * 2.1,
      color: dist < 0.42 ? "#0a0b0a" : dist < 0.72 ? "#404040" : "#6d727c",
      alpha: Math.max(0.16, 0.9 - dist * 0.72),
      char: isGlyph ? STORM_GLYPHS[Math.floor(rand() * STORM_GLYPHS.length)] : undefined,
      rot: (rand() - 0.5) * 0.7,
      phase: rand() * Math.PI * 2,
    });
  }

  return specks;
}

const LOWER_BURST = buildLowerBurstField();

interface AlphabetStormCanvasProps {
  enabled: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  reflectionPulse?: number;
}

export function AlphabetStormCanvas({
  enabled,
  containerRef,
  reflectionPulse = 0,
}: AlphabetStormCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const externalPulseRef = useRef(reflectionPulse);
  const triggerPoolWaveRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (reflectionPulse !== externalPulseRef.current) {
      externalPulseRef.current = reflectionPulse;
      triggerPoolWaveRef.current?.();
    }
  }, [reflectionPulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let isHiddenTab = document.hidden;
    let isMobile = false;

    interface MobileAnchors {
      topEdgeX: number;
      topY1: number;
      topY2: number;
      botEdgeX: number;
      botY1: number;
      botY2: number;
      bandTop: number;
      bandBottom: number;
      rippleLeft: number;
      rippleRight: number;
      rippleY: number;
      hasRipple: boolean;
    }

    const mobileAnchors: MobileAnchors = {
      topEdgeX: 165,
      topY1: 120,
      topY2: 195,
      botEdgeX: 235,
      botY1: 198,
      botY2: 275,
      bandTop: 105,
      bandBottom: 295,
      rippleLeft: 20,
      rippleRight: 230,
      rippleY: 500,
      hasRipple: false,
    };

    const pointer = {
      x: -999,
      y: -999,
      vx: 0,
      vy: 0,
      speed: 0,
      active: false,
    };

    const particles: GlyphParticle[] = [];
    const ripples: WaterRipple[] = [];
    const shockwaves: ShockwaveRing[] = [];
    const droplets: SplashDroplet[] = [];
    const wakeMotes: WakeMote[] = [];

    // Per-speck spring displacement for living lower burst on desktop
    const burstDispX = new Float32Array(LOWER_BURST.length);
    const burstDispY = new Float32Array(LOWER_BURST.length);

    const spawnWaterRipple = (rx: number, ry: number, maxRx: number, alpha: number, withSplash = false) => {
      if (ripples.length >= 24) return;
      ripples.push({ x: rx, y: ry, rx: 4, ry: 1.1, maxRx, alpha });
      ripples.push({
        x: rx,
        y: ry,
        rx: 1.5,
        ry: 0.4,
        maxRx: maxRx * 0.68,
        alpha: alpha * 0.65,
        secondary: true,
      });
      if (withSplash && droplets.length < 30) {
        for (let d = 0; d < 2; d++) {
          droplets.push({
            x: rx + (Math.random() - 0.5) * 6,
            y: ry,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -(0.9 + Math.random() * 1.2),
            alpha: 0.42,
            size: 1.1 + Math.random() * 0.9,
          });
        }
      }
    };

    triggerPoolWaveRef.current = () => {
      if (!enabled || prefersReduced || width < 40) return;
      if (isMobile) {
        if (mobileAnchors.hasRipple) {
          const cx = (mobileAnchors.rippleLeft + mobileAnchors.rippleRight) * 0.5;
          spawnWaterRipple(cx, mobileAnchors.rippleY, 44, 0.36, true);
        }
        return;
      }
      const waterY = height * 0.708;
      spawnWaterRipple(width * 0.66, waterY, 68, 0.42, true);
      spawnWaterRipple(width * 0.78, waterY + height * 0.015, 58, 0.34, false);
    };

    const measureMobileAnchors = () => {
      const hostRect = host.getBoundingClientRect();
      const topEl = host.querySelector('[data-region="hero-display-top"]') as HTMLElement | null;
      const botEl = host.querySelector('[data-region="hero-display-bottom"]') as HTMLElement | null;
      const rippleEl = host.querySelector('[data-region="water-ripple-plate"]') as HTMLElement | null;

      if (topEl && botEl) {
        const tRect = topEl.getBoundingClientRect();
        const bRect = botEl.getBoundingClientRect();
        const tFont = parseFloat(window.getComputedStyle(topEl).fontSize) || 74;
        const bFont = parseFloat(window.getComputedStyle(botEl).fontSize) || 74;
        const topRight = tRect.right - hostRect.left;
        const botRight = bRect.right - hostRect.left;
        const topY1 = tRect.top - hostRect.top;
        const topY2 = tRect.bottom - hostRect.top;
        const botY1 = bRect.top - hostRect.top;
        const botY2 = bRect.bottom - hostRect.top;

        mobileAnchors.topEdgeX = Math.min(width * 0.66, topRight - tFont * 0.14);
        mobileAnchors.topY1 = topY1 + (topY2 - topY1) * 0.12;
        mobileAnchors.topY2 = topY2 - (topY2 - topY1) * 0.14;
        mobileAnchors.botEdgeX = Math.min(width * 0.82, botRight - bFont * 0.14);
        mobileAnchors.botY1 = botY1 + (botY2 - botY1) * 0.12;
        mobileAnchors.botY2 = botY2 - (botY2 - botY1) * 0.14;
        mobileAnchors.bandTop = Math.max(0, topY1 - 12);
        mobileAnchors.bandBottom = Math.min(height, botY2 + 16);
      }

      if (rippleEl) {
        const rRect = rippleEl.getBoundingClientRect();
        const ry = rRect.top - hostRect.top + rRect.height * 0.55;
        if (ry > 0 && ry < height - 10) {
          mobileAnchors.rippleLeft = Math.max(12, rRect.left - hostRect.left + 12);
          mobileAnchors.rippleRight = Math.min(width - 12, rRect.right - hostRect.left - 12);
          mobileAnchors.rippleY = ry;
          mobileAnchors.hasRipple = mobileAnchors.rippleRight > mobileAnchors.rippleLeft + 30;
        } else {
          mobileAnchors.hasRipple = false;
        }
      }
    };

    const drawLowerBurst = (t: number) => {
      if (isMobile) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, mobileAnchors.bandTop, width, mobileAnchors.bandBottom - mobileAnchors.bandTop);
        ctx.clip();
        const spanX = Math.min(220, Math.max(46, width - mobileAnchors.botEdgeX));
        const spanY = Math.max(42, mobileAnchors.botY2 - mobileAnchors.botY1);
        for (let i = 0; i < 105; i++) {
          const s = LOWER_BURST[i];
          const normX = (s.nx - 0.482) / 0.14;
          const normY = (s.ny - 0.342) / 0.228;
          const sway =
            enabled && !prefersReduced
              ? Math.sin(t * 0.032 + s.phase) * (1.2 + normX * 4.2)
              : 0;
          const driftY =
            enabled && !prefersReduced
              ? Math.cos(t * 0.025 + s.phase) * (0.9 + normX * 2.4)
              : 0;
          const px = mobileAnchors.botEdgeX - 8 + normX * spanX * 0.78 + sway;
          const py = mobileAnchors.botY1 + normY * spanY + driftY;
          if (px > width - 4) continue;
          ctx.globalAlpha = s.alpha * 0.75;
          ctx.fillStyle = s.color;
          if (s.char) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate((s.rot ?? 0) + sway * 0.04);
            ctx.font = `700 ${(7.2 + s.r * 1.45).toFixed(1)}px "Noto Sans SC", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(s.char, 0, 0);
            ctx.restore();
          } else {
            ctx.fillRect(px, py, s.r * 0.92, s.r * 0.92);
          }
        }
        ctx.restore();
        return;
      }

      if (width < 1100) return;
      const scale = width / 1344;
      const isAnimated = enabled && !prefersReduced && t > 0;
      const gustEnvelope = isAnimated ? 0.65 + 0.35 * Math.sin(t * 0.022) : 0;

      ctx.save();
      for (let i = 0; i < LOWER_BURST.length; i++) {
        const s = LOWER_BURST[i];
        const normX = (s.nx - 0.482) / 0.14;
        let px = s.nx * width;
        let py = s.ny * height;

        if (isAnimated) {
          // Subtle atmospheric breathing stronger further from the solid 「格」 edge
          const breatheX = Math.sin(t * 0.028 + s.phase) * (0.6 + normX * 4.4) * scale * gustEnvelope;
          const breatheY = Math.cos(t * 0.021 + s.phase * 1.3) * (0.4 + normX * 2.5) * scale;

          // Spring-damped cursor wind parting on the lower burst
          if (pointer.active) {
            const dx = px + burstDispX[i] - pointer.x;
            const dy = py + burstDispY[i] - pointer.y;
            const dist = Math.hypot(dx, dy);
            const r = 115 * scale;
            if (dist > 1 && dist < r) {
              const force = (1 - dist / r) * (0.4 + normX * 0.9);
              burstDispX[i] += (dx / dist) * force * 2.4 + pointer.vx * force * 0.14;
              burstDispY[i] += (dy / dist) * force * 2.2 + pointer.vy * force * 0.14;
            }
          }
          burstDispX[i] *= 0.89;
          burstDispY[i] *= 0.89;

          px += breatheX + burstDispX[i];
          py += breatheY + burstDispY[i];
        }

        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        if (s.char) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((s.rot ?? 0) + (isAnimated ? burstDispX[i] * 0.015 : 0));
          ctx.font = `700 ${(8.5 * scale + s.r * 2.0 * scale).toFixed(1)}px "Noto Sans SC", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(s.char, 0, 0);
          ctx.restore();
        } else {
          ctx.fillRect(px, py, s.r * scale, s.r * scale);
        }
      }
      ctx.restore();
    };

    const spawnParticle = (burstX?: number, burstY?: number): GlyphParticle => {
      const isBurst = burstX !== undefined && burstY !== undefined;

      if (isMobile) {
        const fromTop = Math.random() < 0.6;
        const isDust = !isBurst && Math.random() < 0.36;
        const startX = isBurst
          ? burstX
          : fromTop
            ? mobileAnchors.topEdgeX - 10 + Math.random() * 18
            : mobileAnchors.botEdgeX - 12 + Math.random() * 16;
        const startY = isBurst
          ? burstY
          : fromTop
            ? mobileAnchors.topY1 + Math.random() * Math.max(24, mobileAnchors.topY2 - mobileAnchors.topY1)
            : mobileAnchors.botY1 + Math.random() * Math.max(24, mobileAnchors.botY2 - mobileAnchors.botY1);

        const layer = Math.random() < 0.32 ? 2 : Math.random() < 0.72 ? 1 : 0;
        const angleDir = isBurst ? Math.random() * Math.PI * 2 : -0.34 + Math.random() * 0.78;
        const widthBoost = Math.min(1.55, Math.max(1, width / 420));
        const speed = isBurst
          ? (1.7 + Math.random() * 2.4) * widthBoost
          : (0.62 + Math.random() * 0.88 + layer * 0.18) * widthBoost;

        return {
          x: startX,
          y: startY,
          vx: Math.cos(angleDir) * speed,
          vy: isBurst ? Math.sin(angleDir) * speed : Math.sin(angleDir) * speed * 0.55 + (fromTop ? 0.04 : 0.12),
          char: STORM_GLYPHS[Math.floor(Math.random() * STORM_GLYPHS.length)],
          size: isDust
            ? 1.5 + Math.random() * 1.8
            : layer === 2
              ? 10.5 + Math.random() * 3.8
              : layer === 1
                ? 8.5 + Math.random() * 2.8
                : 7 + Math.random() * 2.2,
          angle: (Math.random() - 0.5) * 0.65,
          vAngle: (Math.random() - 0.5) * 0.028,
          alpha: 0,
          maxAlpha: isDust ? 0.68 : layer === 2 ? 0.78 : layer === 1 ? 0.56 : 0.36,
          life: 0,
          maxLife: (115 + Math.random() * 130) * Math.min(1.45, Math.max(1, width / 460)),
          tone: INK_TONES[Math.floor(Math.random() * INK_TONES.length)],
          layer,
          isDust,
          seedPhase: Math.random() * Math.PI * 2,
          trail: [],
          energy: isBurst ? 1 : 0,
        };
      }

      const fromTop = Math.random() < 0.55;
      const isDust = !isBurst && Math.random() < 0.36;
      const startX = isBurst
        ? burstX
        : fromTop
          ? width * (0.355 + Math.random() * 0.065)
          : width * (0.478 + Math.random() * 0.072);
      const startY = isBurst
        ? burstY
        : fromTop
          ? height * (0.095 + Math.random() * 0.21)
          : height * (0.345 + Math.random() * 0.21);

      const layer = Math.random() < 0.28 ? 2 : Math.random() < 0.68 ? 1 : 0;
      const scale = width / 1344;
      const baseSpeed = (0.42 + Math.random() * 0.95) * scale;
      const angleDir = isBurst
        ? Math.random() * Math.PI * 2
        : fromTop
          ? -0.22 + Math.random() * 0.68
          : -0.14 + Math.random() * 0.85;

      return {
        x: startX,
        y: startY,
        vx: isBurst
          ? Math.cos(angleDir) * (2.3 + Math.random() * 3.1) * scale
          : Math.cos(angleDir) * baseSpeed * (1.08 + layer * 0.28),
        vy: isBurst
          ? Math.sin(angleDir) * (1.8 + Math.random() * 2.5) * scale + 0.32
          : Math.sin(angleDir) * baseSpeed * 0.66 + (0.14 + Math.random() * 0.26) * scale,
        char: STORM_GLYPHS[Math.floor(Math.random() * STORM_GLYPHS.length)],
        size: isDust
          ? (1.2 + Math.random() * 1.9) * Math.max(0.75, scale)
          : (layer === 2 ? 11.5 + Math.random() * 6.5 : layer === 1 ? 8.5 + Math.random() * 4.8 : 6.8 + Math.random() * 3.6) *
            Math.max(0.68, scale),
        angle: (Math.random() - 0.5) * 0.72,
        vAngle: (Math.random() - 0.5) * 0.02,
        alpha: 0,
        maxAlpha: isDust ? 0.52 : layer === 2 ? 0.64 : layer === 1 ? 0.42 : 0.24,
        life: 0,
        maxLife: 190 + Math.random() * 230,
        tone: INK_TONES[Math.floor(Math.random() * INK_TONES.length)],
        layer,
        isDust,
        seedPhase: Math.random() * Math.PI * 2,
        trail: [],
        energy: isBurst ? 1 : 0,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const prevMobile = isMobile;
      isMobile = window.innerWidth < 1120;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (isMobile) {
        measureMobileAnchors();
      }
      if (prevMobile !== isMobile && particles.length > 0) {
        particles.length = 0;
        ripples.length = 0;
        shockwaves.length = 0;
        droplets.length = 0;
        wakeMotes.length = 0;
        const count = isMobile ? 74 : 112;
        for (let i = 0; i < count; i++) {
          const p = spawnParticle();
          const advance = Math.random() * (isMobile ? 85 : 155);
          p.x += p.vx * advance;
          p.y += p.vy * advance;
          p.life = Math.random() * p.maxLife * 0.68;
          particles.push(p);
        }
      }
      if (!enabled || prefersReduced) {
        ctx.clearRect(0, 0, width, height);
        drawLowerBurst(0);
      }
    };

    resize();

    if (!enabled || prefersReduced) {
      const roStatic = new ResizeObserver(resize);
      roStatic.observe(host);
      return () => roStatic.disconnect();
    }

    const TARGET_COUNT = isMobile ? 74 : 112;
    for (let i = 0; i < TARGET_COUNT; i++) {
      const p = spawnParticle();
      const advance = Math.random() * (isMobile ? 95 : 155);
      p.x += p.vx * advance * (isMobile ? 1.15 : 1.32);
      p.y += p.vy * advance * (isMobile ? 0.9 : 1.05);
      p.life = Math.random() * p.maxLife * 0.72;
      particles.push(p);
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (pointer.active) {
        pointer.vx = Math.max(-24, Math.min(24, nx - pointer.x));
        pointer.vy = Math.max(-24, Math.min(24, ny - pointer.y));
        pointer.speed = Math.hypot(pointer.vx, pointer.vy);
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;

      // Shed gossamer ink-wind motes along rapid cursor sweeps over open weather sky
      if (
        !isMobile &&
        nx > width * 0.11 &&
        ny < height * 0.77 &&
        pointer.speed > 5 &&
        wakeMotes.length < 36
      ) {
        const isGlyph = Math.random() < 0.35;
        wakeMotes.push({
          x: nx + (Math.random() - 0.5) * 10,
          y: ny + (Math.random() - 0.5) * 10,
          vx: pointer.vx * 0.16 + (Math.random() - 0.5) * 0.8,
          vy: pointer.vy * 0.16 + (Math.random() - 0.5) * 0.8,
          alpha: isGlyph ? 0.42 : 0.52,
          r: isGlyph ? 9.5 : 1.5 + Math.random() * 1.4,
          char: isGlyph ? STORM_GLYPHS[Math.floor(Math.random() * STORM_GLYPHS.length)] : undefined,
        });
      }

      if (
        nx > width * 0.57 &&
        nx < width * 0.96 &&
        ny > height * 0.66 &&
        ny < height * 0.78 &&
        pointer.speed > 2.8
      ) {
        spawnWaterRipple(
          nx,
          Math.max(height * 0.68, Math.min(height * 0.75, ny)),
          46 + Math.random() * 44,
          0.36,
          pointer.speed > 9
        );
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.speed = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button, input, textarea")) return;
      const rect = host.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      if (isMobile) {
        if (cy >= mobileAnchors.bandTop - 16 && cy <= mobileAnchors.bandBottom + 16) {
          shockwaves.push({ x: cx, y: cy, r: 8, maxR: 110, alpha: 0.42 });
          for (let i = 0; i < 16; i++) {
            if (particles.length < 115) {
              particles.push(spawnParticle(cx, cy));
            }
          }
        }
        return;
      }

      if (cx > width * 0.11 && cy < height * 0.785) {
        // Architectural concentric ink shockwave ring
        const scale = width / 1344;
        shockwaves.push({
          x: cx,
          y: cy,
          r: 10 * scale,
          maxR: 155 * scale,
          alpha: 0.46,
        });

        // Radially blast nearby existing particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = p.x - cx;
          const dy = p.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 210 * scale) {
            const kick = (1 - dist / (210 * scale)) * 4.8 * scale;
            p.vx += (dx / dist) * kick;
            p.vy += (dy / dist) * kick;
            p.vAngle += (Math.random() - 0.5) * 0.08;
            p.energy = Math.min(1, p.energy + 0.85);
          }
        }

        // Spawn crisp typographic burst shards
        for (let i = 0; i < 20; i++) {
          if (particles.length < 165) {
            particles.push(spawnParticle(cx, cy));
          }
        }

        if (cx > width * 0.52 && cy > height * 0.62) {
          spawnWaterRipple(
            cx,
            Math.min(height * 0.745, Math.max(height * 0.68, cy)),
            96,
            0.48,
            true
          );
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    const onVisChange = () => {
      isHiddenTab = document.hidden;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    host.addEventListener("pointermove", onPointerMove, { passive: true });
    host.addEventListener("pointerleave", onPointerLeave);
    host.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisChange);

    let tick = 0;
    const render = () => {
      rafId = window.requestAnimationFrame(render);
      if (!isVisible || isHiddenTab || width < 40) return;
      tick += 1;

      ctx.clearRect(0, 0, width, height);
      drawLowerBurst(tick);

      if (isMobile) {
        if (tick % 90 === 0) measureMobileAnchors();

        const gustX = 0.015 + Math.max(0, Math.sin(tick * 0.025)) * 0.02;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, mobileAnchors.bandTop, width, mobileAnchors.bandBottom - mobileAnchors.bandTop);
        ctx.clip();

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += 1;
          p.energy *= 0.96;

          const swirlY = Math.sin(p.x * 0.025 + tick * 0.032 + p.seedPhase) * 0.032;
          p.vx += gustX;
          p.vy += swirlY + 0.004;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 105) {
              const influence = (1 - dist / 105) * 0.28;
              p.vx += pointer.vx * influence * 0.28 + (-dy / dist) * influence * 0.78;
              p.vy += pointer.vy * influence * 0.28 + (dx / dist) * influence * 0.6;
              p.energy = Math.min(1, p.energy + 0.12);
            }
          }

          p.vx *= 0.985;
          p.vy *= 0.982;
          p.x += p.vx;
          p.y += p.vy;
          p.angle += p.vAngle;

          const fadeIn = Math.min(1, p.life / 16);
          const edgeFade = Math.max(0, Math.min(1, (width - p.x) / 34));
          const lifeFade = Math.max(0, 1 - Math.max(0, p.life - (p.maxLife - 32)) / 32);
          p.alpha = p.maxAlpha * fadeIn * lifeFade * edgeFade;

          if (
            p.life >= p.maxLife ||
            p.x > width - 2 ||
            p.y > mobileAnchors.bandBottom + 8 ||
            p.y < mobileAnchors.bandTop - 10
          ) {
            if (particles.length > TARGET_COUNT) {
              particles.splice(i, 1);
            } else {
              particles[i] = spawnParticle();
            }
            continue;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.tone;
          if (p.isDust) {
            ctx.fillRect(p.x, p.y, p.size, p.size);
          } else {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.font = `${p.layer === 2 ? 700 : 500} ${p.size.toFixed(1)}px "Noto Sans SC", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(p.char, 0, 0);
          }
          ctx.restore();
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.r += (sw.maxR - sw.r) * 0.14 + 1.5;
          sw.alpha *= 0.91;
          if (sw.alpha < 0.015 || sw.r >= sw.maxR) {
            shockwaves.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = sw.alpha;
          ctx.strokeStyle = "#0a0b0a";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        if (mobileAnchors.hasRipple && tick % 48 === 0 && ripples.length < 10) {
          const rxPos =
            mobileAnchors.rippleLeft +
            Math.random() * (mobileAnchors.rippleRight - mobileAnchors.rippleLeft);
          spawnWaterRipple(
            rxPos,
            mobileAnchors.rippleY + (Math.random() - 0.5) * 8,
            28 + Math.random() * 26,
            0.3
          );
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          r.rx += r.secondary ? 0.45 : 0.62;
          r.ry = r.rx * 0.13;
          r.alpha *= 0.962;
          if (r.rx >= r.maxRx || r.alpha < 0.015) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = r.alpha;
          ctx.strokeStyle = r.secondary ? "#9fa3a9" : "#6d727c";
          ctx.lineWidth = r.secondary ? 0.75 : 1;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        pointer.vx *= 0.85;
        pointer.vy *= 0.85;
        return;
      }

      const scale = width / 1344;
      const floorY = height * 0.785;
      const waterY = height * 0.688;

      // Protected clear zone for result-reflection-title (INTP · 逻辑学家)
      const clearLeft = width * 0.575;
      const clearTop = height * 0.562;
      const clearBottom = height * 0.682;

      // Time-varying global atmospheric gust
      const gustPulse = Math.max(0, Math.sin(tick * 0.014)) * 0.014 * scale;

      ctx.save();
      ctx.beginPath();
      ctx.rect(width * 0.1, 0, width * 0.9, floorY);
      ctx.clip();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.energy *= 0.965;

        // 2D smooth curl-like atmospheric wind stream curving down toward reflection pool
        const nx = p.x / width;
        const ny = p.y / height;
        const progressX = Math.max(0, (nx - 0.35) / 0.6);
        const curlAngle =
          Math.sin(nx * 5.2 + tick * 0.012) * 0.55 +
          Math.cos(ny * 6.4 - tick * 0.01 + p.seedPhase * 0.25) * 0.35;

        const windX = (0.0085 + Math.cos(curlAngle) * 0.0045) * scale + gustPulse;
        const windY =
          (Math.sin(curlAngle) * 0.014 + (progressX > 0.3 ? 0.022 * progressX : 0.004)) * scale;

        p.vx += windX;
        p.vy += windY;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = Math.max(125, width * 0.135);
          if (dist > 1 && dist < radius) {
            const influence = (1 - dist / radius);
            const quad = influence * influence;
            // Aerodynamic slipstream + swirling vortex curl
            p.vx += pointer.vx * quad * 0.13 + (-dy / dist) * influence * 0.36 * scale;
            p.vy += pointer.vy * quad * 0.13 + (dx / dist) * influence * 0.32 * scale;
            p.vAngle += ((pointer.vx >= 0 ? 1 : -1) * 0.0045) * influence;
            p.energy = Math.min(1, p.energy + influence * 0.18);
          }
        }

        p.vx *= 0.986;
        p.vy *= 0.986;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.vAngle;

        // Record short vapor trail for fast or energized foreground glyphs
        const spd = Math.hypot(p.vx, p.vy);
        if (!p.isDust && (p.layer === 2 || p.energy > 0.25) && spd > 1.15 * scale) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 6) p.trail.shift();
        } else if (p.trail.length > 0) {
          p.trail.shift();
        }

        const fadeIn = Math.min(1, p.life / 24);
        const fadeOut = Math.max(0, 1 - Math.max(0, p.life - (p.maxLife - 45)) / 45);
        p.alpha = p.maxAlpha * fadeIn * fadeOut;

        // Rain-to-water impact: spawn multi-ring ripple + micro ink splash
        if (
          p.y >= clearBottom - 4 &&
          p.x >= clearLeft &&
          p.x <= width * 0.94 &&
          Math.random() < 0.085
        ) {
          spawnWaterRipple(
            p.x,
            waterY + Math.random() * (height * 0.058),
            30 + Math.random() * 38,
            0.32,
            p.layer === 2
          );
        }

        if (
          p.life >= p.maxLife ||
          p.x > width * 0.99 ||
          p.y > floorY - 6 ||
          p.y < -20
        ) {
          if (particles.length > TARGET_COUNT) {
            particles.splice(i, 1);
          } else {
            particles[i] = spawnParticle();
          }
          continue;
        }

        // Never draw live glyph over the INTP · 逻辑学家 headline box
        if (p.x >= clearLeft && p.y >= clearTop && p.y <= clearBottom) {
          continue;
        }

        // Draw delicate calligraphic ink-vapor streamline behind energetic glyphs
        if (p.trail.length >= 3) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let k = 1; k < p.trail.length; k++) {
            ctx.lineTo(p.trail[k].x, p.trail[k].y);
          }
          ctx.strokeStyle = p.tone;
          ctx.globalAlpha = Math.min(0.15, p.alpha * (0.16 + p.energy * 0.2));
          ctx.lineWidth = Math.max(0.6, p.size * 0.06);
          ctx.lineCap = "round";
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.tone;
        if (p.isDust) {
          ctx.fillRect(p.x, p.y, p.size, p.size);
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.font = `${p.layer === 2 ? 700 : 500} ${p.size.toFixed(1)}px "Noto Sans SC", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.char, 0, 0);
        }
        ctx.restore();
      }

      // Render cursor slipstream motes
      for (let i = wakeMotes.length - 1; i >= 0; i--) {
        const m = wakeMotes[i];
        m.x += m.vx;
        m.y += m.vy;
        m.vx *= 0.94;
        m.vy *= 0.94;
        m.alpha *= 0.92;
        if (m.alpha < 0.02) {
          wakeMotes.splice(i, 1);
          continue;
        }
        if (m.x >= clearLeft && m.y >= clearTop && m.y <= clearBottom) continue;
        ctx.save();
        ctx.globalAlpha = m.alpha;
        ctx.fillStyle = "#404040";
        if (m.char) {
          ctx.font = `600 ${m.r.toFixed(1)}px "Noto Sans SC", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(m.char, m.x, m.y);
        } else {
          ctx.fillRect(m.x, m.y, m.r, m.r);
        }
        ctx.restore();
      }

      // Render architectural concentric click shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.13 + 1.4 * scale;
        sw.alpha *= 0.915;
        if (sw.alpha < 0.012 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = "#0a0b0a";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = sw.alpha * 0.55;
        ctx.strokeStyle = "#6d727c";
        ctx.lineWidth = 0.75;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Autonomous quiet ambient ripple on reflection pool so the water stays serene yet alive
      if (tick % 64 === 0 && ripples.length < 18) {
        spawnWaterRipple(
          width * (0.61 + Math.random() * 0.28),
          waterY + Math.random() * (height * 0.055),
          32 + Math.random() * 34,
          0.26,
          false
        );
      }

      // Render concentric water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.rx += r.secondary ? 0.56 : 0.76;
        r.ry = r.rx * 0.115;
        r.alpha *= 0.964;
        if (r.rx >= r.maxRx || r.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = r.secondary ? "#9fa3a9" : "#6d727c";
        ctx.lineWidth = r.secondary ? 0.75 : 1.05;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Render micro ink-splash droplets off waterline
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.085;
        d.alpha *= 0.93;
        if (d.alpha < 0.02) {
          droplets.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = "#595b5e";
        ctx.fillRect(d.x, d.y, d.size, d.size);
        ctx.restore();
      }

      pointer.vx *= 0.84;
      pointer.vy *= 0.84;
      pointer.speed *= 0.84;
      ctx.restore();
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      triggerPoolWaveRef.current = null;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, [enabled, containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: 17 }}
    />
  );
}
