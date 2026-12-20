"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { detectWebGLTier } from "@/lib/webgl";
import { playShockwave } from "@/lib/inkAudio";

const ATLAS_COLS = 8;
const ATLAS_ROWS = 8;
const STORM_GLYPHS = [
  "字", "句", "言", "思", "辨", "觉", "析", "象",
  "脉", "界", "序", "意", "律", "影", "棱", "熵",
  "理", "心", "构", "观", "知", "行", "感", "问",
  "真", "空", "声", "静", "微", "镜", "深", "澄",
  "叙", "格", "势", "流", "破", "凝", "境", "玄",
  "「", "」", "?", "!", "·", ";", "—", "…",
  "I", "N", "T", "P", "F", "E", "S", "J",
  "T", "i", "N", "e", "F", "i", "S", "e",
];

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

function buildGlyphAtlasTexture(): THREE.CanvasTexture {
  const size = 1024;
  const cell = size / ATLAS_COLS;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < ATLAS_COLS * ATLAS_ROWS; i++) {
      const ch = STORM_GLYPHS[i % STORM_GLYPHS.length];
      const col = i % ATLAS_COLS;
      const row = Math.floor(i / ATLAS_COLS);
      const isAscii = ch.charCodeAt(0) < 128;
      ctx.font = isAscii
        ? `700 ${Math.round(cell * 0.64)}px "Barlow Condensed", "Noto Sans SC", sans-serif`
        : `800 ${Math.round(cell * 0.6)}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(ch, col * cell + cell * 0.5, row * cell + cell * 0.54);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const INK_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDpr;
  uniform float uViewportH;
  uniform float uIsMobile;
  uniform float uScrollDisperse;
  uniform vec2 uWorldSpan;
  uniform vec2 uMouse;
  uniform vec2 uMouseVel;
  uniform float uMouseActive;
  uniform vec2 uShockPos;
  uniform float uShockAge;

  attribute vec3 aOrigin;
  attribute vec4 aSeed;     // x: phase, y: speed, z: size, w: cohort (0=plume, 1=stream)
  attribute float aShade;   // 0..1 monochrome ink depth

  varying float vAlpha;
  varying float vShade;
  varying float vDepth;
  varying float vSeed;

  // Normalized 0..1 screen coords (top-left origin) -> world XY on z=0 plane
  vec2 normToWorld(vec2 uv) {
    return vec2((uv.x - 0.5) * uWorldSpan.x, (0.5 - uv.y) * uWorldSpan.y);
  }

  void main() {
    float phase = aSeed.x;
    float speed = aSeed.y;
    float cohort = aSeed.w;
    vec3 pos = vec3(0.0);
    float alpha = 1.0;

    if (cohort < 0.5) {
      // Cohort 0: Volumetric 3D disintegration plume anchored off eroded edges of 「句」「格」
      float distFromEdge = clamp((aOrigin.x - 0.35) * 4.2, 0.0, 1.0);
      float gust = sin(uTime * 0.85 + phase * 6.283) * 0.5 + 0.5;
      vec2 baseW = normToWorld(aOrigin.xy);
      float zBase = aOrigin.z;

      float turbX = sin(uTime * 1.15 + aOrigin.y * 14.0 + phase * 6.28) * (0.045 + distFromEdge * 0.24) * (0.65 + gust * 0.55);
      float turbY = cos(uTime * 0.92 + aOrigin.x * 16.0 + phase * 5.1) * (0.035 + distFromEdge * 0.16);
      float turbZ = sin(uTime * 0.78 + phase * 9.0) * (0.18 + distFromEdge * 0.55);

      pos = vec3(baseW.x + turbX, baseW.y + turbY, zBase + turbZ);
      alpha = mix(0.88, 0.24, pow(distFromEdge, 0.92));
    } else {
      // Cohort 1: Continuous 3D atmospheric jetstream peeling off headline into reflection pool
      float life = fract(phase + uTime * speed * 0.14);
      float easeLife = pow(life, 0.88);
      vec2 startW = normToWorld(aOrigin.xy);

      float travelX = easeLife * uWorldSpan.x * mix(0.56, 0.62, fract(phase * 13.7));
      // Graceful S-curve arc: gentle upward lift early, then cascading toward reflection pool
      float arcY = sin(life * 3.14159) * uWorldSpan.y * (0.065 + fract(phase * 7.3) * 0.075)
                 - pow(life, 1.85) * uWorldSpan.y * (0.28 + fract(phase * 3.9) * 0.22);
      float curlY = sin(life * 10.5 + uTime * 1.1 + phase * 6.28) * 0.14;
      float zArc = aOrigin.z + sin(life * 4.5 + phase * 6.28) * 1.15 + cos(uTime * 0.6 + phase * 11.0) * 0.32;

      pos = vec3(startW.x + travelX, startW.y + arcY + curlY, zArc);

      float fadeIn = smoothstep(0.0, 0.12, life);
      float fadeOut = 1.0 - smoothstep(0.76, 1.0, life);
      alpha = fadeIn * fadeOut * mix(0.58, 0.82, fract(phase * 5.7));
    }

    // Scroll-driven spatial camera dive dispersion
    if (uScrollDisperse > 0.001) {
      vec2 dirOut = normalize(pos.xy + vec2(0.001, 0.002));
      pos.xy += dirOut * uScrollDisperse * (1.2 + fract(phase * 9.1) * 2.1);
      pos.y += uScrollDisperse * (0.9 + fract(phase * 4.3) * 1.4);
      pos.z += uScrollDisperse * (1.6 + fract(phase * 6.7) * 3.2);
      alpha *= (1.0 - smoothstep(0.45, 1.0, uScrollDisperse) * 0.65);
    }

    // 3D Aerodynamic Cursor Wind-Knife & Vortex
    if (uMouseActive > 0.5) {
      vec2 d = pos.xy - uMouse;
      float dist = length(d);
      float radius = uIsMobile > 0.5 ? 1.35 : 1.75;
      if (dist < radius && dist > 0.001) {
        float inf = 1.0 - dist / radius;
        float inf2 = inf * inf;
        vec2 tangent = vec2(-d.y, d.x) / dist;
        vec2 radial = d / dist;
        pos.xy += uMouseVel * inf2 * 0.85 + tangent * inf * 0.42 + radial * inf2 * 0.26;
        pos.z += inf2 * 1.25;
      }
    }

    // 3D Concentric Click Shockwave Shell
    if (uShockAge >= 0.0 && uShockAge < 1.8) {
      vec2 sd = pos.xy - uShockPos;
      float sDist = length(sd);
      float waveR = uShockAge * 4.6;
      float ringDist = abs(sDist - waveR);
      float band = exp(-ringDist * ringDist * 2.4) * exp(-uShockAge * 1.75);
      if (sDist > 0.001) {
        pos.xy += (sd / sDist) * band * 1.35;
        pos.z += band * 1.65;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // True projected 3D screen-space coordinates (0..1, top-left origin) for exact rail/strip/nav clipping
    vec2 ndc = gl_Position.xy / max(0.001, gl_Position.w);
    vec2 screenNorm = vec2(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);

    if (uIsMobile < 0.5) {
      // Strictly protect left rail (x < 0.112), subtitle/CTA area, and bottom 4-column strip (y > 0.782)
      if (screenNorm.x < 0.112 || screenNorm.x > 0.992 || screenNorm.y < 0.006 || screenNorm.y > 0.782) {
        alpha = 0.0;
      }
      // Protected clear corridor around subtitle + CTAs
      float inCtaX = smoothstep(0.11, 0.13, screenNorm.x) * (1.0 - smoothstep(0.36, 0.39, screenNorm.x));
      float inCtaY = smoothstep(0.57, 0.60, screenNorm.y) * (1.0 - smoothstep(0.76, 0.785, screenNorm.y));
      alpha *= (1.0 - inCtaX * inCtaY * 0.95);
      // Protected clear corridor around INTP · 逻辑学家 headline
      float inTitleX = smoothstep(0.57, 0.60, screenNorm.x) * (1.0 - smoothstep(0.93, 0.96, screenNorm.x));
      float inTitleY = smoothstep(0.555, 0.585, screenNorm.y) * (1.0 - smoothstep(0.668, 0.692, screenNorm.y));
      alpha *= (1.0 - inTitleX * inTitleY * 0.95);
    } else {
      // Keep mobile header & nav strip (top ~17.5%) and CTA band below headline completely clear
      if (screenNorm.y < 0.178 || screenNorm.y > 0.445 || screenNorm.x < 0.24 || screenNorm.x > 0.99) {
        alpha = 0.0;
      }
      // Smooth top/bottom vertical feather on mobile storm band
      alpha *= smoothstep(0.178, 0.205, screenNorm.y) * (1.0 - smoothstep(0.415, 0.445, screenNorm.y));
    }

    float perspectiveScale = (uViewportH * (uIsMobile > 0.5 ? 0.0115 : 0.0145)) / max(1.5, -mvPos.z);
    gl_PointSize = clamp(aSeed.z * perspectiveScale * uDpr, 1.0 * uDpr, (uIsMobile > 0.5 ? 9.5 : 13.0) * uDpr);

    vAlpha = alpha;
    vShade = aShade;
    vDepth = pos.z;
    vSeed = phase;
  }
`;

const INK_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vShade;
  varying float vDepth;
  varying float vSeed;

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    // Organic irregular charcoal-speck edge (avoids synthetic uniform polka dots)
    float ang = atan(p.y, p.x);
    float edge = 0.44 + 0.07 * sin(ang * 3.0 + vSeed * 24.0) + 0.04 * cos(ang * 5.0 - vSeed * 15.0);
    float blur = 0.08 + clamp(abs(vDepth) * 0.08, 0.0, 0.18);
    float mask = 1.0 - smoothstep(edge - blur, edge, r);
    if (mask < 0.02) discard;

    // Strictly monochrome archival ink luminance: #0a0b0a -> #6d727c -> #9ea3ac
    float depthLight = clamp(-vDepth * 0.12, -0.05, 0.36);
    float lum = clamp(vShade * 0.44 + depthLight, 0.04, 0.66);
    vec3 col = vec3(lum * 0.97, lum * 0.985, lum * 1.02);

    gl_FragColor = vec4(col, vAlpha * mask);
  }
`;

const GLYPH_VERTEX_SHADER = /* glsl */ `
  uniform float uDpr;
  uniform float uViewportH;

  attribute float aSize;
  attribute float aAngle;
  attribute float aAlpha;
  attribute float aGlyphIdx;
  attribute float aShade;

  varying float vAngle;
  varying float vAlpha;
  varying float vGlyphIdx;
  varying float vShade;
  varying float vDepth;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float persp = (uViewportH * 0.0145) / max(1.6, -mvPos.z);
    gl_PointSize = clamp(aSize * persp * uDpr, 6.0 * uDpr, 56.0 * uDpr);

    vAngle = aAngle;
    vAlpha = aAlpha;
    vGlyphIdx = aGlyphIdx;
    vShade = aShade;
    vDepth = position.z;
  }
`;

const GLYPH_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uCols;
  uniform float uRows;

  varying float vAngle;
  varying float vAlpha;
  varying float vGlyphIdx;
  varying float vShade;
  varying float vDepth;

  void main() {
    if (vAlpha < 0.015) discard;
    vec2 centered = gl_PointCoord - 0.5;
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 rot = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c) + 0.5;
    if (rot.x < 0.04 || rot.x > 0.96 || rot.y < 0.04 || rot.y > 0.96) discard;

    float idx = floor(vGlyphIdx + 0.5);
    float col = mod(idx, uCols);
    float row = floor(idx / uCols);
    // Flip Y for CanvasTexture UV orientation
    vec2 cellUv = vec2((col + rot.x) / uCols, 1.0 - (row + rot.y) / uRows);
    float mask = texture2D(uAtlas, cellUv).a;
    if (mask < 0.08) discard;

    float depthMist = clamp(-vDepth * 0.1, -0.04, 0.34);
    float lum = clamp(vShade * 0.42 + depthMist, 0.04, 0.62);
    vec3 inkCol = vec3(lum * 0.97, lum * 0.985, lum * 1.02);

    gl_FragColor = vec4(inkCol, vAlpha * mask);
  }
`;

const SHOCKWAVE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHOCKWAVE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uProgress;
  varying vec2 vUv;

  void main() {
    if (uProgress <= 0.0 || uProgress >= 1.0) discard;
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);

    float outerR = mix(0.06, 0.96, 1.0 - pow(1.0 - uProgress, 2.4));
    float innerR = outerR * 0.72;

    float outerRing = 1.0 - smoothstep(0.0, 0.012, abs(r - outerR));
    float dash = step(0.0, sin(ang * 24.0));
    float innerRing = (1.0 - smoothstep(0.0, 0.008, abs(r - innerR))) * dash * 0.65;

    // 4 subtle cardinal hairline ticks on the shockwave ring
    float crossTick = (1.0 - smoothstep(0.0, 0.015, abs(sin(ang * 2.0)))) *
                      step(outerR - 0.05, r) * step(r, outerR + 0.03) * 0.55;

    float fade = (1.0 - uProgress) * (1.0 - uProgress);
    float alpha = (outerRing + innerRing + crossTick) * fade * 0.58;
    if (alpha < 0.01) discard;

    vec3 col = mix(vec3(0.04, 0.043, 0.04), vec3(0.43, 0.45, 0.49), innerRing);
    gl_FragColor = vec4(col, alpha);
  }
`;

interface GlyphBody {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  vAngle: number;
  size: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  glyphIdx: number;
  shade: number;
  phase: number;
}

interface HeroWebGLStormProps {
  enabled: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onWaterSplash?: (normX: number, strength?: number) => void;
  onWebGLStatus?: (ready: boolean) => void;
}

/**
 * Act I Centerpiece: WebGL2 Three.js 9,000+ GPU Ink Particle Storm + 340 3D Chinese Glyph Sprites
 * with real 3D perspective depth, cursor wind-knife vortex, 3D shockwave shells & scroll disperse.
 */
export function HeroWebGLStorm({
  enabled,
  containerRef,
  onWaterSplash,
  onWebGLStatus,
}: HeroWebGLStormProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onWaterSplashRef = useRef(onWaterSplash);
  onWaterSplashRef.current = onWaterSplash;
  const onStatusRef = useRef(onWebGLStatus);
  onStatusRef.current = onWebGLStatus;

  useEffect(() => {
    const mount = mountRef.current;
    const host = containerRef.current;
    if (!mount || !host) return;

    const tier = detectWebGLTier();
    if (tier === "none") {
      onStatusRef.current?.(false);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
        premultipliedAlpha: true,
      });
    } catch {
      onStatusRef.current?.(false);
      return;
    }

    onStatusRef.current?.(true);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.pointerEvents = "none";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camZ = 10;
    const fov = 38;
    const camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.5, 40);
    camera.position.set(0, 0, camZ);

    let width = Math.max(1, mount.clientWidth);
    let height = Math.max(1, mount.clientHeight);
    let isMobile = window.innerWidth < 1120;
    let worldH = 2 * Math.tan((fov * Math.PI) / 360) * camZ;
    let worldW = worldH * (width / height);

    const normToWorld = (nx: number, ny: number): [number, number] => [
      (nx - 0.5) * worldW,
      (0.5 - ny) * worldH,
    ];

    // 1. Build 9,000+ GPU Ink-Grain Particle System
    const rand = mulberry32(20261224);
    const inkCount = tier === "high" && !isMobile ? 9200 : 3400;
    const plumeCount = Math.floor(inkCount * 0.44);

    const inkPositions = new Float32Array(inkCount * 3);
    const inkOrigins = new Float32Array(inkCount * 3);
    const inkSeeds = new Float32Array(inkCount * 4);
    const inkShades = new Float32Array(inkCount);

    for (let i = 0; i < inkCount; i++) {
      const isPlume = i < plumeCount;
      let ox: number;
      let oy: number;
      let oz: number;

      if (isPlume) {
        // Erupting tightly off the eroded right contours of 「句」 and 「格」
        const fromTop = rand() < 0.44;
        const spread = Math.pow(rand(), 1.55);
        if (fromTop) {
          ox = 0.352 + spread * 0.155;
          oy = 0.088 + rand() * 0.225 + (rand() - 0.5) * spread * 0.06;
        } else {
          ox = 0.476 + spread * 0.175;
          oy = 0.332 + rand() * 0.238 + (rand() - 0.5) * spread * 0.075;
        }
        oz = (rand() - 0.48) * (0.55 + spread * 1.45);
      } else {
        // Atmospheric jetstream origin band
        const fromTop = rand() < 0.52;
        if (fromTop) {
          ox = 0.352 + rand() * 0.07;
          oy = 0.08 + rand() * 0.23;
        } else {
          ox = 0.474 + rand() * 0.08;
          oy = 0.33 + rand() * 0.23;
        }
        oz = (rand() - 0.5) * 2.1;
      }

      inkOrigins[i * 3] = ox;
      inkOrigins[i * 3 + 1] = oy;
      inkOrigins[i * 3 + 2] = oz;

      inkSeeds[i * 4] = rand();
      inkSeeds[i * 4 + 1] = 0.45 + rand() * 0.95;
      inkSeeds[i * 4 + 2] = isPlume
        ? 1.5 + Math.pow(rand(), 2.1) * 4.4
        : 1.3 + Math.pow(rand(), 1.8) * 3.8;
      inkSeeds[i * 4 + 3] = isPlume ? 0 : 1;

      inkShades[i] = Math.pow(rand(), 1.3);
    }

    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute("position", new THREE.BufferAttribute(inkPositions, 3));
    inkGeo.setAttribute("aOrigin", new THREE.BufferAttribute(inkOrigins, 3));
    inkGeo.setAttribute("aSeed", new THREE.BufferAttribute(inkSeeds, 4));
    inkGeo.setAttribute("aShade", new THREE.BufferAttribute(inkShades, 1));
    inkGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 30);

    const inkMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDpr: { value: dpr },
        uViewportH: { value: height },
        uIsMobile: { value: isMobile ? 1 : 0 },
        uScrollDisperse: { value: 0 },
        uWorldSpan: { value: new THREE.Vector2(worldW, worldH) },
        uMouse: { value: new THREE.Vector2(99, 99) },
        uMouseVel: { value: new THREE.Vector2(0, 0) },
        uMouseActive: { value: 0 },
        uShockPos: { value: new THREE.Vector2(0, 0) },
        uShockAge: { value: -1 },
      },
      vertexShader: INK_VERTEX_SHADER,
      fragmentShader: INK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const inkPoints = new THREE.Points(inkGeo, inkMat);
    inkPoints.frustumCulled = false;
    scene.add(inkPoints);

    // 2. Build 340 Real 3D Typographic Chinese Glyph Sprites (Single GPU Draw Call)
    const glyphCount = tier === "high" && !isMobile ? 320 : 130;
    const atlasTex = buildGlyphAtlasTexture();

    const glyphPosArr = new Float32Array(glyphCount * 3);
    const glyphSizeArr = new Float32Array(glyphCount);
    const glyphAngleArr = new Float32Array(glyphCount);
    const glyphAlphaArr = new Float32Array(glyphCount);
    const glyphIdxArr = new Float32Array(glyphCount);
    const glyphShadeArr = new Float32Array(glyphCount);

    const glyphBodies: GlyphBody[] = [];

    const spawnGlyph = (burstWorldX?: number, burstWorldY?: number): GlyphBody => {
      const isBurst = burstWorldX !== undefined && burstWorldY !== undefined;
      const fromTop = Math.random() < 0.54;
      let x: number;
      let y: number;
      let z: number;

      if (isBurst) {
        x = burstWorldX;
        y = burstWorldY;
        z = (Math.random() - 0.35) * 1.4;
      } else if (isMobile) {
        const [wx, wy] = normToWorld(
          fromTop ? 0.38 + Math.random() * 0.1 : 0.52 + Math.random() * 0.1,
          fromTop ? 0.14 + Math.random() * 0.12 : 0.27 + Math.random() * 0.12
        );
        x = wx;
        y = wy;
        z = (Math.random() - 0.5) * 2.2;
      } else {
        const [wx, wy] = normToWorld(
          fromTop ? 0.355 + Math.random() * 0.065 : 0.478 + Math.random() * 0.075,
          fromTop ? 0.095 + Math.random() * 0.21 : 0.345 + Math.random() * 0.21
        );
        x = wx;
        y = wy;
        z = (Math.random() - 0.46) * 2.8;
      }

      const ang = isBurst
        ? Math.random() * Math.PI * 2
        : -0.22 + Math.random() * 0.72;
      const spd = isBurst
        ? 0.055 + Math.random() * 0.095
        : 0.011 + Math.random() * 0.022;

      return {
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: isBurst ? Math.sin(ang) * spd : -Math.sin(ang) * spd * 0.55 - 0.002,
        vz: isBurst ? (Math.random() - 0.3) * 0.07 : (Math.random() - 0.5) * 0.006,
        angle: (Math.random() - 0.5) * 0.8,
        vAngle: (Math.random() - 0.5) * 0.025,
        size: 9.5 + Math.pow(Math.random(), 1.45) * 15.5,
        alpha: 0,
        maxAlpha: 0.28 + Math.random() * 0.54,
        life: 0,
        maxLife: 190 + Math.random() * 240,
        glyphIdx: Math.floor(Math.random() * (ATLAS_COLS * ATLAS_ROWS)),
        shade: Math.pow(Math.random(), 1.2),
        phase: Math.random() * Math.PI * 2,
      };
    };

    for (let i = 0; i < glyphCount; i++) {
      const g = spawnGlyph();
      const adv = Math.random() * 145;
      g.x += g.vx * adv * 1.4;
      g.y += g.vy * adv * 1.25;
      g.z += g.vz * adv;
      g.life = Math.random() * g.maxLife * 0.75;
      glyphBodies.push(g);
    }

    const glyphGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(glyphPosArr, 3);
    const sizeAttr = new THREE.BufferAttribute(glyphSizeArr, 1);
    const angleAttr = new THREE.BufferAttribute(glyphAngleArr, 1);
    const alphaAttr = new THREE.BufferAttribute(glyphAlphaArr, 1);
    const idxAttr = new THREE.BufferAttribute(glyphIdxArr, 1);
    const shadeAttr = new THREE.BufferAttribute(glyphShadeArr, 1);

    posAttr.setUsage(THREE.DynamicDrawUsage);
    angleAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);

    glyphGeo.setAttribute("position", posAttr);
    glyphGeo.setAttribute("aSize", sizeAttr);
    glyphGeo.setAttribute("aAngle", angleAttr);
    glyphGeo.setAttribute("aAlpha", alphaAttr);
    glyphGeo.setAttribute("aGlyphIdx", idxAttr);
    glyphGeo.setAttribute("aShade", shadeAttr);
    glyphGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 30);

    const glyphMat = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlasTex },
        uCols: { value: ATLAS_COLS },
        uRows: { value: ATLAS_ROWS },
        uDpr: { value: dpr },
        uViewportH: { value: height },
      },
      vertexShader: GLYPH_VERTEX_SHADER,
      fragmentShader: GLYPH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const glyphPoints = new THREE.Points(glyphGeo, glyphMat);
    glyphPoints.frustumCulled = false;
    scene.add(glyphPoints);

    // 3. 3D Architectural Shockwave Ring Mesh
    const shockGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shockMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 1.0 },
      },
      vertexShader: SHOCKWAVE_VERTEX_SHADER,
      fragmentShader: SHOCKWAVE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    const shockMesh = new THREE.Mesh(shockGeo, shockMat);
    shockMesh.position.set(0, 0, 0.35);
    scene.add(shockMesh);

    const pointer = {
      wx: 99,
      wy: 99,
      nx: 0.5,
      ny: 0.5,
      vx: 0,
      vy: 0,
      active: false,
    };

    let shockStartSec = -10;
    let isVisible = true;
    let isHidden = document.hidden;
    let rafId = 0;

    const projTmp = new THREE.Vector3();
    const syncGlyphBuffers = (scrollDisp: number) => {
      camera.updateMatrixWorld();
      for (let i = 0; i < glyphCount; i++) {
        const g = glyphBodies[i];
        const dispScale = scrollDisp * (1.2 + (i % 5) * 0.35);
        const px = g.x + (g.x > 0 ? dispScale : -dispScale * 0.3);
        const py = g.y + dispScale * 0.65;
        const pz = g.z + dispScale * 1.4;

        // Project through real 3D camera so foreground glyphs never leak onto rail, nav, or bottom strip
        projTmp.set(px, py, pz).project(camera);
        const sx = projTmp.x * 0.5 + 0.5;
        const sy = 0.5 - projTmp.y * 0.5;

        let alpha = g.alpha;
        if (!isMobile) {
          if (sx < 0.115 || sx > 0.988 || sy < 0.01 || sy > 0.775) alpha = 0;
          // Protected subtitle/CTA region
          if (sx > 0.11 && sx < 0.38 && sy > 0.57 && sy < 0.78) alpha = 0;
          // Protected headline box around INTP · 逻辑学家
          if (sx > 0.57 && sx < 0.955 && sy > 0.555 && sy < 0.688) alpha = 0;
        } else {
          if (sy < 0.185 || sy > 0.438 || sx < 0.25 || sx > 0.98) alpha = 0;
        }

        glyphPosArr[i * 3] = px;
        glyphPosArr[i * 3 + 1] = py;
        glyphPosArr[i * 3 + 2] = pz;

        glyphSizeArr[i] = isMobile ? g.size * 0.76 : g.size;
        glyphAngleArr[i] = g.angle;
        glyphAlphaArr[i] = alpha * (1 - scrollDisp * 0.6);
        glyphIdxArr[i] = g.glyphIdx;
        glyphShadeArr[i] = g.shade;
      }
      posAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;
      angleAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
      idxAttr.needsUpdate = true;
      shadeAttr.needsUpdate = true;
    };

    const resize = () => {
      width = Math.max(1, mount.clientWidth);
      height = Math.max(1, mount.clientHeight);
      isMobile = window.innerWidth < 1120;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      worldH = 2 * Math.tan((fov * Math.PI) / 360) * camZ;
      worldW = worldH * (width / height);

      inkMat.uniforms.uDpr.value = nextDpr;
      inkMat.uniforms.uViewportH.value = height;
      inkMat.uniforms.uIsMobile.value = isMobile ? 1 : 0;
      inkMat.uniforms.uWorldSpan.value.set(worldW, worldH);
      glyphMat.uniforms.uDpr.value = nextDpr;
      glyphMat.uniforms.uViewportH.value = height;
    };

    resize();

    // Render deterministic crisp frame 0 immediately
    for (const g of glyphBodies) {
      g.alpha = g.maxAlpha * 0.72;
    }
    syncGlyphBuffers(0);
    renderer.render(scene, camera);

    if (!enabled || prefersReduced) {
      const roStatic = new ResizeObserver(() => {
        resize();
        syncGlyphBuffers(0);
        renderer.render(scene, camera);
      });
      roStatic.observe(host);
      return () => {
        roStatic.disconnect();
        inkGeo.dispose();
        inkMat.dispose();
        glyphGeo.dispose();
        glyphMat.dispose();
        shockGeo.dispose();
        shockMat.dispose();
        atlasTex.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
      const [wx, wy] = normToWorld(nx, ny);

      if (pointer.active) {
        pointer.vx = Math.max(-0.55, Math.min(0.55, (wx - pointer.wx) * 2.2));
        pointer.vy = Math.max(-0.55, Math.min(0.55, (wy - pointer.wy) * 2.2));
      }
      pointer.wx = wx;
      pointer.wy = wy;
      pointer.nx = nx;
      pointer.ny = ny;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    let elapsedSec = 0;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button, input, textarea")) return;
      const rect = host.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
      if (!isMobile && (nx < 0.11 || ny > 0.785)) return;
      if (isMobile && (ny < 0.08 || ny > 0.48)) return;

      const [wx, wy] = normToWorld(nx, ny);
      shockStartSec = elapsedSec;
      inkMat.uniforms.uShockPos.value.set(wx, wy);
      shockMesh.position.set(wx, wy, 0.35);
      shockMesh.rotation.set(
        (ny - 0.5) * 0.35,
        (0.5 - nx) * 0.35,
        Math.random() * Math.PI
      );

      // Blast 3D Chinese glyphs radially outward in 3D space
      for (let i = 0; i < glyphCount; i++) {
        const g = glyphBodies[i];
        const dx = g.x - wx;
        const dy = g.y - wy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < 2.8) {
          const force = (1 - dist / 2.8) * 0.14;
          g.vx += (dx / dist) * force;
          g.vy += (dy / dist) * force;
          g.vz += (1 - dist / 2.8) * 0.095;
          g.vAngle += (Math.random() - 0.5) * 0.12;
        }
      }

      // Recycle 18 glyphs directly at burst epicenter for explosive typographic scatter
      for (let k = 0; k < 18; k++) {
        const idx = Math.floor(Math.random() * glyphCount);
        glyphBodies[idx] = spawnGlyph(wx, wy);
      }

      if (nx > 0.54 && ny > 0.55) {
        onWaterSplashRef.current?.(nx, 1.0);
      }
      playShockwave();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(host);

    const onVis = () => {
      isHidden = document.hidden;
    };

    host.addEventListener("pointermove", onPointerMove, { passive: true });
    host.addEventListener("pointerleave", onPointerLeave);
    host.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVis);

    let startMs: number | null = null;
    let tickCount = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || isHidden || width < 40) return;
      if (startMs === null) startMs = now;
      elapsedSec = (now - startMs) * 0.001;
      tickCount += 1;

      // Scroll-driven spatial disperse factor (0 at top -> 1 when hero scrolled off)
      const scrollY = window.scrollY || 0;
      const scrollDisp = Math.max(0, Math.min(1, scrollY / Math.max(360, height * 0.85)));

      // Smooth 3D camera stereoscopic parallax tracking pointer
      const targetCamX = pointer.active && !isMobile ? (pointer.nx - 0.5) * 0.36 : Math.sin(elapsedSec * 0.35) * 0.06;
      const targetCamY = pointer.active && !isMobile ? (0.5 - pointer.ny) * 0.24 : Math.cos(elapsedSec * 0.28) * 0.04;
      camera.position.x += (targetCamX - camera.position.x) * 0.055;
      camera.position.y += (targetCamY - camera.position.y) * 0.055;
      camera.lookAt(0, 0, 0);

      // Update GPU ink storm uniforms
      inkMat.uniforms.uTime.value = elapsedSec;
      inkMat.uniforms.uScrollDisperse.value = scrollDisp;
      inkMat.uniforms.uMouse.value.set(pointer.wx, pointer.wy);
      inkMat.uniforms.uMouseVel.value.set(pointer.vx, pointer.vy);
      inkMat.uniforms.uMouseActive.value = pointer.active ? 1 : 0;

      const shockAge = elapsedSec - shockStartSec;
      inkMat.uniforms.uShockAge.value = shockAge >= 0 && shockAge < 1.8 ? shockAge : -1;
      shockMat.uniforms.uProgress.value =
        shockAge >= 0 && shockAge < 0.95 ? shockAge / 0.95 : 1.0;

      // Step 340 stateful 3D Chinese glyphs
      const gust = Math.max(0, Math.sin(elapsedSec * 0.75)) * 0.00055;
      for (let i = 0; i < glyphCount; i++) {
        const g = glyphBodies[i];
        g.life += 1;

        const nx = g.x / worldW + 0.5;
        const ny = 0.5 - g.y / worldH;
        const progX = Math.max(0, (nx - 0.35) / 0.6);

        // 3D curl-like wind stream curving downward into the reflection pool
        const curl =
          Math.sin(nx * 5.6 + elapsedSec * 0.8) * 0.5 +
          Math.cos(ny * 6.2 - elapsedSec * 0.65 + g.phase) * 0.35;
        g.vx += 0.00028 + Math.cos(curl) * 0.00018 + gust;
        g.vy += Math.sin(curl) * 0.00032 - (progX > 0.28 ? 0.00062 * progX : 0.0001);
        g.vz += Math.sin(elapsedSec * 0.9 + g.phase) * 0.00045 - g.z * 0.0008;

        if (pointer.active) {
          const dx = g.x - pointer.wx;
          const dy = g.y - pointer.wy;
          const dist = Math.hypot(dx, dy);
          const rad = isMobile ? 1.3 : 1.75;
          if (dist > 0.01 && dist < rad) {
            const inf = 1 - dist / rad;
            const q = inf * inf;
            g.vx += pointer.vx * q * 0.055 + (-dy / dist) * inf * 0.0065;
            g.vy += pointer.vy * q * 0.055 + (dx / dist) * inf * 0.0055;
            g.vz += q * 0.014;
            g.vAngle += (pointer.vx >= 0 ? 1 : -1) * 0.003 * inf;
          }
        }

        g.vx *= 0.985;
        g.vy *= 0.985;
        g.vz *= 0.975;
        g.x += g.vx;
        g.y += g.vy;
        g.z += g.vz;
        g.angle += g.vAngle;
        g.vAngle *= 0.992;

        const fadeIn = Math.min(1, g.life / 24);
        const fadeOut = Math.max(0, 1 - Math.max(0, g.life - (g.maxLife - 45)) / 45);
        g.alpha = g.maxAlpha * fadeIn * fadeOut;

        // Notify real-time GLSL water shader when a glyph falls into the reflection waterline
        if (
          !isMobile &&
          ny >= 0.68 &&
          ny <= 0.75 &&
          nx >= 0.58 &&
          nx <= 0.91 &&
          tickCount % 7 === 0 &&
          Math.random() < 0.06
        ) {
          onWaterSplashRef.current?.(nx, 0.55);
        }

        if (
          g.life >= g.maxLife ||
          nx > 0.995 ||
          ny > (isMobile ? 0.49 : 0.785) ||
          ny < 0.01
        ) {
          glyphBodies[i] = spawnGlyph();
        }
      }

      pointer.vx *= 0.82;
      pointer.vy *= 0.82;

      syncGlyphBuffers(scrollDisp);
      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVis);
      inkGeo.dispose();
      inkMat.dispose();
      glyphGeo.dispose();
      glyphMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      atlasTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [enabled, containerRef]);

  return (
    <div
      ref={mountRef}
      data-hero-storm-layer="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: 17 }}
    />
  );
}
