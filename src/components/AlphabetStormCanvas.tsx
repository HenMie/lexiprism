"use client";

import { useEffect, useRef } from "react";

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
  seedPhase?: number;
}

interface WaterRipple {
  x: number;
  y: number;
  rx: number;
  ry: number;
  maxRx: number;
  alpha: number;
}

interface StaticSpeck {
  nx: number;
  ny: number;
  r: number;
  color: string;
  alpha: number;
  char?: string;
  rot?: number;
}

const STORM_GLYPHS = [
  "字", "句", "言", "思", "辨", "觉", "析", "象", "脉", "界",
  "序", "意", "律", "影", "棱", "熵", "理", "心", "构", "观",
  "知", "行", "感", "问", "真", "空", "声", "静", "「", "」",
  "?", "!", "·", ";", "—", "I", "N", "T", "P", "F", "E", "S", "J",
];

const INK_TONES = ["#0a0b0a", "#26282a", "#404040", "#595b5e", "#767b84", "#9ea3ac"];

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
  for (let i = 0; i < 240; i++) {
    const dist = Math.pow(rand(), 1.5);
    const nx = 0.482 + dist * 0.135;
    const ny = 0.345 + rand() * 0.225 + (rand() - 0.5) * dist * 0.06;
    const isGlyph = i % 4 === 0 && dist > 0.16;
    specks.push({
      nx,
      ny,
      r: 0.9 + rand() * 2.1,
      color: dist < 0.42 ? "#0a0b0a" : dist < 0.72 ? "#404040" : "#6d727c",
      alpha: Math.max(0.16, 0.9 - dist * 0.72),
      char: isGlyph ? STORM_GLYPHS[Math.floor(rand() * STORM_GLYPHS.length)] : undefined,
      rot: (rand() - 0.5) * 0.7,
    });
  }

  return specks;
}

const LOWER_BURST = buildLowerBurstField();

interface AlphabetStormCanvasProps {
  enabled: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
}

export function AlphabetStormCanvas({
  enabled,
  containerRef,
}: AlphabetStormCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    let mobileAnchors: MobileAnchors = {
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
      active: false,
    };

    const particles: GlyphParticle[] = [];
    const ripples: WaterRipple[] = [];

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

        // Anchor directly onto the eroded right contour of 「句」 and 「格」 (fit-content spans)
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
        // Subtle living ink-dust fringe breathing off the eroded right edge of 「格」 on mobile
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, mobileAnchors.bandTop, width, mobileAnchors.bandBottom - mobileAnchors.bandTop);
        ctx.clip();
        const spanX = Math.min(220, Math.max(46, width - mobileAnchors.botEdgeX));
        const spanY = Math.max(42, mobileAnchors.botY2 - mobileAnchors.botY1);
        for (let i = 0; i < 95; i++) {
          const s = LOWER_BURST[i];
          const normX = (s.nx - 0.482) / 0.135;
          const normY = (s.ny - 0.345) / 0.225;
          const sway = enabled && !prefersReduced ? Math.sin(t * 0.032 + i * 0.7) * (1.2 + normX * 3.8) : 0;
          const driftY = enabled && !prefersReduced ? Math.cos(t * 0.024 + i * 0.5) * (0.8 + normX * 2.2) : 0;
          const px = mobileAnchors.botEdgeX - 8 + normX * spanX * 0.78 + sway;
          const py = mobileAnchors.botY1 + normY * spanY + driftY;
          if (px > width - 4) continue;
          ctx.globalAlpha = s.alpha * 0.72;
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
      ctx.save();
      for (const s of LOWER_BURST) {
        const px = s.nx * width;
        const py = s.ny * height;
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        if (s.char) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(s.rot ?? 0);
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
        const count = isMobile ? 54 : 58;
        for (let i = 0; i < count; i++) {
          const p = spawnParticle();
          const advance = Math.random() * (isMobile ? 80 : 140);
          p.x += p.vx * advance;
          p.y += p.vy * advance;
          p.life = Math.random() * p.maxLife * 0.65;
          particles.push(p);
        }
      }
      if (!enabled || prefersReduced) {
        ctx.clearRect(0, 0, width, height);
        drawLowerBurst(0);
      }
    };

    const spawnParticle = (burstX?: number, burstY?: number): GlyphParticle => {
      const isBurst = burstX !== undefined && burstY !== undefined;

      if (isMobile) {
        const fromTop = Math.random() < 0.62;
        const isDust = !isBurst && Math.random() < 0.34;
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

        const layer = Math.random() < 0.3 ? 2 : Math.random() < 0.7 ? 1 : 0;
        const angleDir = isBurst
          ? Math.random() * Math.PI * 2
          : -0.34 + Math.random() * 0.78;
        const widthBoost = Math.min(1.55, Math.max(1, width / 420));
        const speed = isBurst
          ? (1.4 + Math.random() * 1.9) * widthBoost
          : (0.58 + Math.random() * 0.82 + layer * 0.16) * widthBoost;

        return {
          x: startX,
          y: startY,
          vx: Math.cos(angleDir) * speed,
          vy: isBurst ? Math.sin(angleDir) * speed : Math.sin(angleDir) * speed * 0.55 + (fromTop ? 0.04 : 0.12),
          char: STORM_GLYPHS[Math.floor(Math.random() * STORM_GLYPHS.length)],
          size: isDust
            ? 1.6 + Math.random() * 1.7
            : layer === 2
              ? 10.5 + Math.random() * 3.5
              : layer === 1
                ? 8.5 + Math.random() * 2.8
                : 7 + Math.random() * 2.2,
          angle: (Math.random() - 0.5) * 0.65,
          vAngle: (Math.random() - 0.5) * 0.028,
          alpha: 0,
          maxAlpha: isDust ? 0.65 : layer === 2 ? 0.76 : layer === 1 ? 0.54 : 0.36,
          life: 0,
          maxLife: (115 + Math.random() * 125) * Math.min(1.45, Math.max(1, width / 460)),
          tone: INK_TONES[Math.floor(Math.random() * INK_TONES.length)],
          layer,
          isDust,
          seedPhase: Math.random() * Math.PI * 2,
        };
      }

      const fromTop = Math.random() < 0.56;
      const startX = isBurst
        ? burstX
        : fromTop
          ? width * (0.36 + Math.random() * 0.06)
          : width * (0.48 + Math.random() * 0.07);
      const startY = isBurst
        ? burstY
        : fromTop
          ? height * (0.11 + Math.random() * 0.2)
          : height * (0.35 + Math.random() * 0.2);

      const layer = Math.random() < 0.25 ? 2 : Math.random() < 0.65 ? 1 : 0;
      const baseSpeed = (0.35 + Math.random() * 0.85) * (width / 1344);
      const angleDir = isBurst
        ? Math.random() * Math.PI * 2
        : -0.25 + Math.random() * 0.92;

      return {
        x: startX,
        y: startY,
        vx: isBurst
          ? Math.cos(angleDir) * (1.8 + Math.random() * 2.4)
          : Math.cos(angleDir) * baseSpeed * (1.05 + layer * 0.25),
        vy: isBurst
          ? Math.sin(angleDir) * (1.4 + Math.random() * 2.0) + 0.35
          : Math.sin(angleDir) * baseSpeed * 0.72 + (0.14 + Math.random() * 0.25),
        char: STORM_GLYPHS[Math.floor(Math.random() * STORM_GLYPHS.length)],
        size:
          (layer === 2 ? 11 + Math.random() * 6 : layer === 1 ? 8.5 + Math.random() * 5 : 7 + Math.random() * 4) *
          Math.max(0.65, width / 1344),
        angle: (Math.random() - 0.5) * 0.7,
        vAngle: (Math.random() - 0.5) * 0.018,
        alpha: 0,
        maxAlpha: layer === 2 ? 0.55 : layer === 1 ? 0.36 : 0.22,
        life: 0,
        maxLife: 180 + Math.random() * 220,
        tone: INK_TONES[Math.floor(Math.random() * INK_TONES.length)],
        layer,
      };
    };

    resize();

    if (!enabled || prefersReduced) {
      const roStatic = new ResizeObserver(resize);
      roStatic.observe(host);
      return () => roStatic.disconnect();
    }

    const TARGET_COUNT = isMobile ? 54 : 58;
    for (let i = 0; i < TARGET_COUNT; i++) {
      const p = spawnParticle();
      const advance = Math.random() * (isMobile ? 95 : 140);
      p.x += p.vx * advance * (isMobile ? 1.15 : 1.4);
      p.y += p.vy * advance * (isMobile ? 0.9 : 1.1);
      p.life = Math.random() * p.maxLife * 0.7;
      particles.push(p);
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (pointer.active) {
        pointer.vx = Math.max(-18, Math.min(18, nx - pointer.x));
        pointer.vy = Math.max(-18, Math.min(18, ny - pointer.y));
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;

      if (
        nx > width * 0.57 &&
        nx < width * 0.96 &&
        ny > height * 0.67 &&
        ny < height * 0.78 &&
        Math.hypot(pointer.vx, pointer.vy) > 3 &&
        ripples.length < 18
      ) {
        ripples.push({
          x: nx,
          y: Math.max(height * 0.68, Math.min(height * 0.75, ny)),
          rx: 6,
          ry: 1.5,
          maxRx: 42 + Math.random() * 38,
          alpha: 0.34,
        });
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button, input, textarea")) return;
      const rect = host.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (isMobile) {
        if (cy >= mobileAnchors.bandTop - 10 && cy <= mobileAnchors.bandBottom + 10) {
          for (let i = 0; i < 12; i++) {
            if (particles.length < 90) {
              particles.push(spawnParticle(cx, cy));
            }
          }
        }
        return;
      }
      if (cx > width * 0.12 && cy < height * 0.79) {
        for (let i = 0; i < 14; i++) {
          if (particles.length < 105) {
            particles.push(spawnParticle(cx, cy));
          }
        }
        if (cx > width * 0.52 && cy > height * 0.65) {
          ripples.push({
            x: cx,
            y: Math.min(height * 0.74, Math.max(height * 0.68, cy)),
            rx: 10,
            ry: 2,
            maxRx: 85,
            alpha: 0.45,
          });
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

        // Autonomous gentle gust & swirl wave so mobile feels alive without hover
        const gustX = 0.012 + Math.max(0, Math.sin(tick * 0.025)) * 0.016;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, mobileAnchors.bandTop, width, mobileAnchors.bandBottom - mobileAnchors.bandTop);
        ctx.clip();

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += 1;

          const phase = p.seedPhase ?? 0;
          const swirlY = Math.sin(p.x * 0.024 + tick * 0.032 + phase) * 0.026;
          p.vx += gustX;
          p.vy += swirlY + 0.003;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 95) {
              const influence = (1 - dist / 95) * 0.25;
              p.vx += pointer.vx * influence * 0.25 + (-dy / dist) * influence * 0.7;
              p.vy += pointer.vy * influence * 0.25 + (dx / dist) * influence * 0.55;
            }
          }

          p.vx *= 0.985;
          p.vy *= 0.982;
          p.x += p.vx;
          p.y += p.vy;
          p.angle += p.vAngle;

          const fadeIn = Math.min(1, p.life / 18);
          const edgeFade = Math.max(0, Math.min(1, (width - p.x) / 36));
          const lifeFade = Math.max(0, 1 - Math.max(0, p.life - (p.maxLife - 32)) / 32);
          p.alpha = p.maxAlpha * fadeIn * lifeFade * edgeFade;

          if (
            p.life >= p.maxLife ||
            p.x > width - 2 ||
            p.y > mobileAnchors.bandBottom + 6 ||
            p.y < mobileAnchors.bandTop - 8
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
        ctx.restore();

        // Autonomous subtle water ripples on mobile reflection pool
        if (mobileAnchors.hasRipple && tick % 55 === 0 && ripples.length < 8) {
          const rxPos =
            mobileAnchors.rippleLeft +
            Math.random() * (mobileAnchors.rippleRight - mobileAnchors.rippleLeft);
          ripples.push({
            x: rxPos,
            y: mobileAnchors.rippleY + (Math.random() - 0.5) * 8,
            rx: 4,
            ry: 1.2,
            maxRx: 26 + Math.random() * 24,
            alpha: 0.28,
          });
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          r.rx += 0.58;
          r.ry = r.rx * 0.13;
          r.alpha *= 0.962;
          if (r.rx >= r.maxRx || r.alpha < 0.015) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = r.alpha;
          ctx.strokeStyle = "#8a8f98";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        pointer.vx *= 0.85;
        pointer.vy *= 0.85;
        return;
      }

      const floorY = height * 0.785;
      const waterY = height * 0.685;

      // Protected clear zone for result-reflection-title (INTP · 逻辑学家)
      const clearLeft = width * 0.575;
      const clearTop = height * 0.565;
      const clearBottom = height * 0.682;

      ctx.save();
      ctx.beginPath();
      ctx.rect(width * 0.1, 0, width * 0.9, floorY);
      ctx.clip();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;

        const progressX = (p.x - width * 0.35) / Math.max(1, width * 0.6);
        const curlY = Math.sin(p.x * 0.008 + tick * 0.015) * 0.018;
        const downPull = progressX > 0.35 ? 0.016 : 0.004;

        p.vx += 0.004;
        p.vy += curlY + downPull;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = Math.max(110, width * 0.12);
          if (dist > 1 && dist < radius) {
            const influence = (1 - dist / radius) * 0.22;
            p.vx += pointer.vx * influence * 0.25 + (-dy / dist) * influence * 0.85;
            p.vy += pointer.vy * influence * 0.25 + (dx / dist) * influence * 0.65;
            p.vAngle += (pointer.vx > 0 ? 0.004 : -0.004) * influence;
          }
        }

        p.vx *= 0.988;
        p.vy *= 0.988;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.vAngle;

        const fadeIn = Math.min(1, p.life / 26);
        const fadeOut = Math.max(0, 1 - Math.max(0, p.life - (p.maxLife - 45)) / 45);
        p.alpha = p.maxAlpha * fadeIn * fadeOut;

        // Spawn ripple when entering reflection waterline, then recycle cleanly
        if (
          p.y >= clearTop &&
          p.x >= clearLeft &&
          Math.random() < 0.07 &&
          ripples.length < 16
        ) {
          ripples.push({
            x: Math.min(width * 0.92, p.x),
            y: waterY + Math.random() * (height * 0.065),
            rx: 4,
            ry: 1.2,
            maxRx: 28 + Math.random() * 34,
            alpha: 0.28,
          });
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

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.tone;
        ctx.font = `${p.layer === 2 ? 700 : 500} ${p.size.toFixed(1)}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.char, 0, 0);
        ctx.restore();
      }

      pointer.vx *= 0.85;
      pointer.vy *= 0.85;

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.rx += 0.72;
        r.ry = r.rx * 0.11;
        r.alpha *= 0.965;
        if (r.rx >= r.maxRx || r.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = "#8a8f98";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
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
