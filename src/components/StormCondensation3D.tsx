"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { detectWebGLTier } from "@/lib/webgl";

const COLS = 8;
const ROWS = 8;

function buildUserCharsAtlas(chars: string[]): THREE.CanvasTexture {
  const size = 1024;
  const cell = size / COLS;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < COLS * ROWS; i++) {
      const ch = chars[i % Math.max(1, chars.length)] || "字";
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      ctx.font = `700 ${Math.round(cell * 0.58)}px "Noto Sans SC", "PingFang SC", sans-serif`;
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

const VORTEX_VERTEX_SHADER = /* glsl */ `
  uniform float uDpr;
  uniform float uViewportH;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aIdx;

  varying float vAlpha;
  varying float vIdx;
  varying float vDepth;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float persp = (uViewportH * 0.022) / max(1.5, -mvPos.z);
    gl_PointSize = clamp(aSize * persp * uDpr, 7.0 * uDpr, 42.0 * uDpr);
    vAlpha = aAlpha;
    vIdx = aIdx;
    vDepth = position.z;
  }
`;

const VORTEX_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  varying float vAlpha;
  varying float vIdx;
  varying float vDepth;

  void main() {
    if (vAlpha < 0.02) discard;
    float idx = floor(vIdx + 0.5);
    float col = mod(idx, 8.0);
    float row = floor(idx / 8.0);
    vec2 uv = vec2((col + gl_PointCoord.x) / 8.0, 1.0 - (row + gl_PointCoord.y) / 8.0);
    float mask = texture2D(uAtlas, uv).a;
    if (mask < 0.08) discard;

    float lum = clamp(0.06 + (1.2 - vDepth) * 0.16, 0.04, 0.56);
    gl_FragColor = vec4(vec3(lum), vAlpha * mask);
  }
`;

interface StormCondensation3DProps {
  chars: string[];
  active: boolean;
  streamChars?: number;
  onFallback?: () => void;
}

/**
 * Act III: Three.js 3D Gravitational Typography Vortex & Central Octahedral Crystal Condensation.
 * Spirals up to 110 real characters from the user's writing in 3D depth toward a rotating monochrome prism.
 */
export function StormCondensation3D({
  chars,
  active,
  streamChars = 0,
  onFallback,
}: StormCondensation3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const pulseQueueRef = useRef(0);
  const lastStreamRef = useRef(streamChars);
  const onFallbackRef = useRef(onFallback);
  onFallbackRef.current = onFallback;

  useEffect(() => {
    if (streamChars > lastStreamRef.current + 18) {
      lastStreamRef.current = streamChars;
      pulseQueueRef.current = Math.min(4, pulseQueueRef.current + 1);
    }
  }, [streamChars]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !active || chars.length === 0) return;

    if (detectWebGLTier() === "none") {
      onFallbackRef.current?.();
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 4, 0.1, 30);
    camera.position.set(0, 0.35, 5.4);
    camera.lookAt(0, 0, 0);

    // Central rotating octahedral architectural crystal
    const prismGeo = new THREE.OctahedronGeometry(0.72, 0);
    const prismFill = new THREE.Mesh(
      prismGeo,
      new THREE.MeshBasicMaterial({
        color: 0x0a0b0a,
        transparent: true,
        opacity: 0.08,
      })
    );
    const prismWire = new THREE.Mesh(
      prismGeo,
      new THREE.MeshBasicMaterial({
        color: 0x0a0b0a,
        wireframe: true,
        transparent: true,
        opacity: 0.82,
      })
    );
    const coreGroup = new THREE.Group();
    coreGroup.add(prismFill, prismWire);
    scene.add(coreGroup);

    // Twin counter-rotating meridian rings
    const makeRing = (radius: number, color: number, opacity: number) => {
      const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
      const pts = curve.getPoints(72).map((p) => new THREE.Vector3(p.x, p.y, 0));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      return { loop: new THREE.LineLoop(geo, mat), geo, mat };
    };
    const r1 = makeRing(1.22, 0x6d727c, 0.52);
    r1.loop.rotation.set(Math.PI * 0.42, 0.25, 0);
    const r2 = makeRing(1.55, 0x9fa3a9, 0.4);
    r2.loop.rotation.set(-Math.PI * 0.34, -0.35, 0);
    scene.add(r1.loop, r2.loop);

    // Expanding sonar shockwave ring
    const sonar = makeRing(1.0, 0x0a0b0a, 0);
    sonar.loop.rotation.x = Math.PI * 0.42;
    scene.add(sonar.loop);

    // 110 spiraling 3D characters from user's own prose
    const count = 110;
    const atlas = buildUserCharsAtlas(chars);
    const posArr = new Float32Array(count * 3);
    const sizeArr = new Float32Array(count);
    const alphaArr = new Float32Array(count);
    const idxArr = new Float32Array(count);

    const bodies = Array.from({ length: count }, (_, i) => {
      const ratio = i / count;
      const baseR = 1.45 + ratio * 3.1;
      return {
        angle: ratio * Math.PI * 2 * 3.618,
        radius: baseR,
        baseR,
        yOffset: (Math.sin(i * 1.7) * 0.85),
        speed: 0.018 + (1 - ratio) * 0.028,
        size: 8.5 + (i % 4) * 2.4,
        idx: i % Math.min(64, Math.max(1, chars.length)),
      };
    });

    const glyphGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(posArr, 3);
    const alphaAttr = new THREE.BufferAttribute(alphaArr, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);

    glyphGeo.setAttribute("position", posAttr);
    glyphGeo.setAttribute("aSize", new THREE.BufferAttribute(sizeArr, 1));
    glyphGeo.setAttribute("aAlpha", alphaAttr);
    glyphGeo.setAttribute("aIdx", new THREE.BufferAttribute(idxArr, 1));
    for (let i = 0; i < count; i++) {
      sizeArr[i] = bodies[i].size;
      idxArr[i] = bodies[i].idx;
    }

    const glyphMat = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas },
        uDpr: { value: dpr },
        uViewportH: { value: 190 },
      },
      vertexShader: VORTEX_VERTEX_SHADER,
      fragmentShader: VORTEX_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    const points = new THREE.Points(glyphGeo, glyphMat);
    scene.add(points);

    const resize = () => {
      const w = Math.max(120, mount.clientWidth);
      const h = Math.max(120, mount.clientHeight);
      const curDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(curDpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      glyphMat.uniforms.uDpr.value = curDpr;
      glyphMat.uniforms.uViewportH.value = h;
    };
    resize();

    const syncPoints = () => {
      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        const rNorm = Math.min(1, b.radius / 4.5);
        posArr[i * 3] = Math.cos(b.angle) * b.radius * 1.48;
        posArr[i * 3 + 1] = b.yOffset * rNorm + Math.sin(b.angle * 2) * 0.16;
        posArr[i * 3 + 2] = Math.sin(b.angle) * b.radius * 0.72;
        alphaArr[i] = Math.min(0.92, 0.22 + (1 - rNorm) * 0.7);
      }
      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    };

    syncPoints();
    renderer.render(scene, camera);

    if (prefersReduced) {
      const roStatic = new ResizeObserver(() => {
        resize();
        renderer.render(scene, camera);
      });
      roStatic.observe(mount);
      return () => {
        roStatic.disconnect();
        prismGeo.dispose();
        r1.geo.dispose();
        r1.mat.dispose();
        r2.geo.dispose();
        r2.mat.dispose();
        sonar.geo.dispose();
        sonar.mat.dispose();
        glyphGeo.dispose();
        glyphMat.dispose();
        atlas.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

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
    document.addEventListener("visibilitychange", onVis);

    let rafId = 0;
    let tick = 0;
    let sonarProgress = 1;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || isHidden) return;
      tick += 1;

      coreGroup.rotation.y += 0.014;
      coreGroup.rotation.x += 0.006;
      r1.loop.rotation.z += 0.008;
      r2.loop.rotation.z -= 0.006;

      if (pulseQueueRef.current > 0 || tick % 70 === 0) {
        if (pulseQueueRef.current > 0) pulseQueueRef.current -= 1;
        sonarProgress = 0;
      }

      if (sonarProgress < 1) {
        sonarProgress = Math.min(1, sonarProgress + 0.025);
        const eased = 1 - Math.pow(1 - sonarProgress, 2.5);
        sonar.loop.scale.setScalar(0.55 + eased * 2.8);
        sonar.mat.opacity = (1 - sonarProgress) * (1 - sonarProgress) * 0.52;
      } else {
        sonar.mat.opacity = 0;
      }

      for (const b of bodies) {
        const rNorm = Math.min(1, b.radius / 4.5);
        b.angle += b.speed * (2.1 - rNorm);
        b.radius += (0.58 - b.radius) * 0.014;
        if (b.radius < 0.72) {
          b.radius = b.baseR * (0.9 + Math.random() * 0.25);
        }
      }

      syncPoints();
      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      prismGeo.dispose();
      r1.geo.dispose();
      r1.mat.dispose();
      r2.geo.dispose();
      r2.mat.dispose();
      sonar.geo.dispose();
      sonar.mat.dispose();
      glyphGeo.dispose();
      glyphMat.dispose();
      atlas.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [chars, active]);

  if (!active || chars.length === 0) return null;

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="h-44 sm:h-52 w-full pointer-events-none block"
    />
  );
}
