"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { detectWebGLTier } from "@/lib/webgl";
import { playWaterDrop } from "@/lib/inkAudio";

const PASS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// 16-bit RG heightfield packing works on 100% of WebGL GPUs without float-FBO extensions
const WAVE_SIM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uCurr;
  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform vec2 uDropPos;
  uniform float uDropStrength;
  uniform float uDropRadius;
  varying vec2 vUv;

  float decodeH(vec4 tex) {
    float u = (tex.r * 255.0 + tex.g) / 256.0;
    return u * 2.0 - 1.0;
  }

  vec4 encodeH(float h) {
    float u = clamp(h * 0.5 + 0.5, 0.0, 0.9999);
    float scaled = u * 256.0;
    float hi = floor(scaled) / 255.0;
    float lo = fract(scaled);
    return vec4(hi, lo, 0.0, 1.0);
  }

  void main() {
    float c = decodeH(texture2D(uCurr, vUv));
    float p = decodeH(texture2D(uPrev, vUv));

    float l = decodeH(texture2D(uCurr, vUv - vec2(uTexel.x, 0.0)));
    float r = decodeH(texture2D(uCurr, vUv + vec2(uTexel.x, 0.0)));
    float t = decodeH(texture2D(uCurr, vUv + vec2(0.0, uTexel.y)));
    float b = decodeH(texture2D(uCurr, vUv - vec2(0.0, uTexel.y)));

    // 2D finite-difference wave equation with soft edge absorption
    float nextH = ((l + r + t + b) * 0.5 - p) * 0.968;

    // Gentle boundary damping so waves dissipate cleanly at pool edges
    float edgeFade =
      smoothstep(0.0, 0.08, vUv.x) *
      smoothstep(1.0, 0.92, vUv.x) *
      smoothstep(0.0, 0.14, vUv.y) *
      smoothstep(1.0, 0.86, vUv.y);
    nextH *= mix(0.84, 1.0, edgeFade);

    // Raindrop / cursor impulse (anisotropic ellipse for low-angle water perspective)
    if (uDropStrength > 0.001) {
      vec2 diff = vUv - uDropPos;
      diff.y *= 2.6;
      float d = length(diff);
      if (d < uDropRadius) {
        float w = cos((d / uDropRadius) * 1.5707963);
        nextH += w * w * uDropStrength;
      }
    }

    gl_FragColor = encodeH(clamp(nextH, -0.95, 0.95));
  }
`;

const WATER_DISPLAY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uHeight;
  uniform sampler2D uReflectionTex;
  uniform vec2 uTexel;
  uniform float uTime;
  varying vec2 vUv;

  float decodeH(vec4 tex) {
    float u = (tex.r * 255.0 + tex.g) / 256.0;
    return u * 2.0 - 1.0;
  }

  void main() {
    float hL = decodeH(texture2D(uHeight, vUv - vec2(uTexel.x * 1.5, 0.0)));
    float hR = decodeH(texture2D(uHeight, vUv + vec2(uTexel.x * 1.5, 0.0)));
    float hB = decodeH(texture2D(uHeight, vUv - vec2(0.0, uTexel.y * 1.5)));
    float hT = decodeH(texture2D(uHeight, vUv + vec2(0.0, uTexel.y * 1.5)));

    vec2 normal = vec2(hL - hR, hB - hT);

    // Subtle ambient horizontal water shimmer + live PDE normal refraction
    float ambientWave =
      sin(vUv.y * 34.0 - uTime * 2.15) * 0.0042 * (1.0 - vUv.y * 0.6) +
      sin(vUv.y * 62.0 + uTime * 1.45) * 0.0018;
    vec2 refrUv = vUv + vec2(normal.x * 0.15 + ambientWave, normal.y * 0.085);

    vec4 refl = texture2D(uReflectionTex, clamp(refrUv, 0.001, 0.999));

    // Vertical & horizontal pool feathering so water melts seamlessly into matte fiber paper
    float topFade = smoothstep(1.0, 0.82, vUv.y);
    float bottomFade = smoothstep(0.06, 0.92, vUv.y);
    float sideFade = smoothstep(0.02, 0.12, vUv.x) * smoothstep(0.98, 0.84, vUv.x);
    float poolMask = topFade * bottomFade * sideFade;

    // Monochrome specular wave crests, ink trough lines & subtle water striations
    float striation = (sin(vUv.y * 46.0 - uTime * 1.8 + normal.x * 12.0) * 0.5 + 0.5) * 0.08 * poolMask;
    float caustic = clamp(normal.y * 2.4 - normal.x * 1.2, -1.0, 1.0);
    float troughInk = clamp(-caustic, 0.0, 1.0) * 0.38;
    float crestLight = clamp(caustic, 0.0, 1.0) * 0.3;

    float reflAlpha = refl.a * 0.38 * bottomFade * topFade;
    float waveAlpha = (troughInk + striation + crestLight * 0.45) * poolMask;
    float outAlpha = clamp(reflAlpha + waveAlpha, 0.0, 0.64) * sideFade;

    if (outAlpha < 0.006) discard;

    // Strictly zero-chroma Storm Ink / Rain Gray / Paper highlight palette
    vec3 baseInk = mix(vec3(0.35, 0.36, 0.38), vec3(0.10, 0.11, 0.12), refl.a);
    vec3 col = mix(baseInk, vec3(0.97, 0.97, 0.97), clamp(crestLight * 1.4, 0.0, 0.85));

    gl_FragColor = vec4(col, outAlpha);
  }
`;

function buildMirroredReflectionTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    // Flipped vertically directly beneath INTP · 逻辑学家 (offset aligned to 60.12% - 57.6% = 7.8% of pool width)
    ctx.translate(82, 26);
    ctx.scale(1, -0.74);
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = "#6d727c";
    ctx.font = '700 128px "Barlow Condensed", "Noto Sans SC", sans-serif';
    ctx.fillText("INTP", 0, 0);
    const w1 = ctx.measureText("INTP").width;

    ctx.font = '800 98px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("·", w1 + 24, -8);

    ctx.fillStyle = "#26282a";
    ctx.font = '800 108px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("逻辑学家", w1 + 88, -6);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

interface HeroWaterShaderProps {
  enabled: boolean;
  splashSignal: { id: number; normX: number; strength: number };
}

/**
 * Real-time GLSL 2D Wave-Equation Ping-Pong FBO Water Refraction Pool.
 * Refracts mirrored 「INTP · 逻辑学家」 through live propagating ripples directly on matte paper.
 */
export function HeroWaterShader({ enabled, splashSignal }: HeroWaterShaderProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const pendingDropRef = useRef<{ x: number; y: number; strength: number } | null>(null);
  const lastSignalIdRef = useRef(splashSignal.id);

  useEffect(() => {
    if (splashSignal.id !== lastSignalIdRef.current) {
      lastSignalIdRef.current = splashSignal.id;
      // Map hero normX (0.576..0.90) into pool local UV [0.08..0.92]
      const localX = Math.max(0.08, Math.min(0.92, (splashSignal.normX - 0.576) / 0.324));
      pendingDropRef.current = {
        x: localX,
        y: 0.38 + Math.random() * 0.36,
        strength: Math.min(0.72, 0.34 + splashSignal.strength * 0.32),
      };
    }
  }, [splashSignal]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tier = detectWebGLTier();

    if (!enabled || prefersReduced || tier === "none") {
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    // 3 ping-pong render targets for 2D wave PDE (prev, curr, next)
    const simW = 200;
    const simH = 72;
    const rtOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    let rtPrev = new THREE.WebGLRenderTarget(simW, simH, rtOpts);
    let rtCurr = new THREE.WebGLRenderTarget(simW, simH, rtOpts);
    let rtNext = new THREE.WebGLRenderTarget(simW, simH, rtOpts);

    // Initialize all heightfields to exact neutral 0.5 (height = 0.0 -> R=128/255, G=0)
    const neutralInitScene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const initMat = new THREE.ShaderMaterial({
      vertexShader: PASS_VERTEX_SHADER,
      fragmentShader: `precision highp float; void main() { gl_FragColor = vec4(128.0/255.0, 0.0, 0.0, 1.0); }`,
    });
    neutralInitScene.add(new THREE.Mesh(quadGeo, initMat));
    for (const rt of [rtPrev, rtCurr, rtNext]) {
      renderer.setRenderTarget(rt);
      renderer.render(neutralInitScene, orthoCam);
    }
    renderer.setRenderTarget(null);

    const simScene = new THREE.Scene();
    const simMat = new THREE.ShaderMaterial({
      uniforms: {
        uCurr: { value: rtCurr.texture },
        uPrev: { value: rtPrev.texture },
        uTexel: { value: new THREE.Vector2(1 / simW, 1 / simH) },
        uDropPos: { value: new THREE.Vector2(0.5, 0.5) },
        uDropStrength: { value: 0 },
        uDropRadius: { value: 0.075 },
      },
      vertexShader: PASS_VERTEX_SHADER,
      fragmentShader: WAVE_SIM_FRAGMENT_SHADER,
    });
    simScene.add(new THREE.Mesh(quadGeo, simMat));

    let reflTex = buildMirroredReflectionTexture();
    const displayScene = new THREE.Scene();
    const displayMat = new THREE.ShaderMaterial({
      uniforms: {
        uHeight: { value: rtCurr.texture },
        uReflectionTex: { value: reflTex },
        uTexel: { value: new THREE.Vector2(1 / simW, 1 / simH) },
        uTime: { value: 0 },
      },
      vertexShader: PASS_VERTEX_SHADER,
      fragmentShader: WATER_DISPLAY_FRAGMENT_SHADER,
      transparent: true,
    });
    displayScene.add(new THREE.Mesh(quadGeo, displayMat));

    // Re-bake crisp reflection texture once custom web fonts load
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const nextTex = buildMirroredReflectionTexture();
        displayMat.uniforms.uReflectionTex.value = nextTex;
        reflTex.dispose();
        reflTex = nextTex;
      });
    }

    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };
    resize();

    let lastSoundMs = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = mount.getBoundingClientRect();
      const u = (e.clientX - rect.left) / Math.max(1, rect.width);
      const v = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
      pendingDropRef.current = { x: u, y: v, strength: 0.32 };
      const now = performance.now();
      if (now - lastSoundMs > 420) {
        lastSoundMs = now;
        playWaterDrop();
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let isVisible = true;
    let isHidden = document.hidden;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(mount);

    const onVis = () => {
      isHidden = document.hidden;
    };

    mount.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);

    let rafId = 0;
    let frame = 0;
    let startMs: number | null = null;

    // Seed gentle opening wave
    pendingDropRef.current = { x: 0.36, y: 0.56, strength: 0.45 };

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || isHidden) return;
      if (startMs === null) startMs = now;
      frame += 1;

      // Ambient periodic raindrop impulse
      if (!pendingDropRef.current && frame % 54 === 0) {
        pendingDropRef.current = {
          x: 0.14 + Math.random() * 0.72,
          y: 0.32 + Math.random() * 0.44,
          strength: 0.24 + Math.random() * 0.22,
        };
      }

      if (pendingDropRef.current) {
        simMat.uniforms.uDropPos.value.set(
          pendingDropRef.current.x,
          pendingDropRef.current.y
        );
        simMat.uniforms.uDropStrength.value = pendingDropRef.current.strength;
        pendingDropRef.current = null;
      } else {
        simMat.uniforms.uDropStrength.value = 0;
      }

      // Run 2D wave PDE step into rtNext
      simMat.uniforms.uCurr.value = rtCurr.texture;
      simMat.uniforms.uPrev.value = rtPrev.texture;
      renderer.setRenderTarget(rtNext);
      renderer.render(simScene, orthoCam);
      renderer.setRenderTarget(null);

      // Rotate ping-pong targets
      const oldPrev = rtPrev;
      rtPrev = rtCurr;
      rtCurr = rtNext;
      rtNext = oldPrev;

      // Render optical refraction display pass
      displayMat.uniforms.uHeight.value = rtCurr.texture;
      displayMat.uniforms.uTime.value = (now - startMs) * 0.001;
      renderer.render(displayScene, orthoCam);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      mount.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVis);
      rtPrev.dispose();
      rtCurr.dispose();
      rtNext.dispose();
      quadGeo.dispose();
      initMat.dispose();
      simMat.dispose();
      displayMat.dispose();
      reflTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [enabled]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="h-full w-full relative"
    />
  );
}
