"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { detectWebGLTier } from "@/lib/webgl";
import { playPrismMorph } from "@/lib/inkAudio";
import { CognitivePrismSvg } from "./CognitivePrismSvg";
import type { AxisScores, CognitiveFunction, MbtiCode } from "@/types/aimbti";

const FRESNEL_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDirW = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRESNEL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform vec3 uEdgeColor;
  uniform vec3 uFaceColor;
  uniform float uBaseAlpha;
  uniform float uRimAlpha;
  uniform float uFresnelPow;

  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec3 vLocalPos;

  void main() {
    vec3 n = normalize(vNormalW);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(vViewDirW);
    float ndotv = clamp(abs(dot(n, v)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, uFresnelPow);

    // Subtle directional paper-studio rim light from upper-left
    float light = clamp(dot(n, normalize(vec3(-0.6, 0.8, 0.5))) * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uFaceColor, uEdgeColor, clamp(fresnel * 1.15 + (1.0 - light) * 0.28, 0.0, 1.0));
    float alpha = clamp(uBaseAlpha + fresnel * uRimAlpha, 0.0, 0.86);

    gl_FragColor = vec4(col, alpha);
  }
`;

// 8 Jungian cognitive pole unit directions in 3D space
const FUNCTION_POLES: Record<CognitiveFunction, [number, number, number]> = {
  Ni: [0.55, 0.72, 0.42],
  Ne: [-0.55, 0.72, 0.42],
  Si: [0.55, -0.72, 0.42],
  Se: [-0.55, -0.72, 0.42],
  Ti: [0.68, 0.28, -0.68],
  Te: [-0.68, 0.28, -0.68],
  Fi: [0.68, -0.28, -0.68],
  Fe: [-0.68, -0.28, -0.68],
};

function axesFromMbti(code: MbtiCode): AxisScores {
  return {
    ie: code[0] === "E" ? 0.68 : -0.68,
    ns: code[1] === "N" ? 0.74 : -0.74,
    tf: code[2] === "T" ? 0.72 : -0.72,
    pj: code[3] === "J" ? 0.66 : -0.66,
  };
}

function computeTargetDisplacements(
  baseDirs: Float32Array,
  axis: AxisScores,
  jungian?: Partial<Record<CognitiveFunction, number>>,
  baseRadius = 1.08
): Float32Array {
  const count = baseDirs.length / 3;
  const out = new Float32Array(baseDirs.length);
  const fns = Object.keys(FUNCTION_POLES) as CognitiveFunction[];

  for (let i = 0; i < count; i++) {
    const dx = baseDirs[i * 3];
    const dy = baseDirs[i * 3 + 1];
    const dz = baseDirs[i * 3 + 2];

    // Axis directional elongation (E/I on X, N/S on Y, T/F on Z, J/P diagonal)
    const ieBias = dx * axis.ie * 0.24;
    const nsBias = dy * axis.ns * 0.26;
    const tfBias = dz * axis.tf * 0.24;
    const pjBias = dx * dy * dz * axis.pj * 0.34;

    // Jungian 8-function local facet pull
    let fnPull = 0;
    if (jungian) {
      for (const fn of fns) {
        const s = jungian[fn];
        if (s === undefined) continue;
        const [px, py, pz] = FUNCTION_POLES[fn];
        const align = Math.max(0, dx * px + dy * py + dz * pz);
        fnPull += Math.pow(align, 2.4) * ((s - 50) / 50) * 0.22;
      }
    }

    const r = Math.max(0.62, Math.min(1.56, baseRadius + ieBias + nsBias + tfBias + pjBias + fnPull));
    out[i * 3] = dx * r;
    out[i * 3 + 1] = dy * r;
    out[i * 3 + 2] = dz * r;
  }
  return out;
}

export interface CognitivePrism3DProps {
  code: MbtiCode;
  stack: [CognitiveFunction, CognitiveFunction, CognitiveFunction, CognitiveFunction];
  /** Outer shell geometry (Engine 1 stylometry or archetype default) */
  engine1Axis?: AxisScores;
  /** Inner core geometry (Engine 2 deep semantics; divergence visibly tilts inner ink core) */
  engine2Axis?: AxisScores;
  /** Optional 8-function intensity map (0..100) */
  jungianScores?: Partial<Record<CognitiveFunction, number>>;
  /** Dual-engine consensus score (0..100); lower score reveals stronger mask-vs-core angular offset */
  consensusScore?: number;
  /** Highlights & pulses a specific cognitive pole (e.g. when clicking a LOSO sentence) */
  highlightFunction?: CognitiveFunction | null;
  /** Display preset: compact atlas badge vs centerpiece report sculpture */
  variant?: "atlas" | "report";
  className?: string;
}

/**
 * Interactive Draggable 3D Monochrome Cognitive Ink Prism (Three.js + Custom Fresnel Shader).
 * - Outer translucent architectural wireframe shell = Surface expression / Engine 1 stylometry
 * - Inner solid obsidian-glass core = Deep semantic architecture / Engine 2 reasoning
 * - Divergent mask-vs-core scores manifest physically as 3D angular offset + tension filaments.
 */
export function CognitivePrism3D({
  code,
  stack,
  engine1Axis,
  engine2Axis,
  jungianScores,
  consensusScore = 88,
  highlightFunction = null,
  variant = "atlas",
  className = "",
}: CognitivePrism3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store latest reactive targets in ref so WebGL scene persists seamlessly across MBTI switches!
  const targetRef = useRef<{
    outerAxis: AxisScores;
    innerAxis: AxisScores;
    jungian?: Partial<Record<CognitiveFunction, number>>;
    divergence: number;
    highlightFn: CognitiveFunction | null;
    morphStamp: number;
    pulseStamp: number;
  }>({
    outerAxis: engine1Axis ?? axesFromMbti(code),
    innerAxis: engine2Axis ?? engine1Axis ?? axesFromMbti(code),
    jungian: jungianScores,
    divergence: Math.max(0, Math.min(1, (100 - consensusScore) / 60)),
    highlightFn: highlightFunction,
    morphStamp: 0,
    pulseStamp: 0,
  });

  const prevCodeRef = useRef(code);
  const prevHighlightRef = useRef(highlightFunction);

  useEffect(() => {
    const outer = engine1Axis ?? axesFromMbti(code);
    const inner = engine2Axis ?? outer;
    const codeChanged = prevCodeRef.current !== code;
    const fnChanged = prevHighlightRef.current !== highlightFunction;
    prevCodeRef.current = code;
    prevHighlightRef.current = highlightFunction;

    targetRef.current = {
      outerAxis: outer,
      innerAxis: inner,
      jungian: jungianScores,
      divergence: Math.max(0, Math.min(1, (100 - consensusScore) / 60)),
      highlightFn: highlightFunction,
      morphStamp: targetRef.current.morphStamp + (codeChanged ? 1 : 0),
      pulseStamp: targetRef.current.pulseStamp + (fnChanged && highlightFunction ? 1 : 0),
    };

    if (codeChanged) {
      playPrismMorph();
    }
  }, [code, engine1Axis, engine2Axis, jungianScores, consensusScore, highlightFunction]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const tier = detectWebGLTier();
    if (tier === "none") {
      setWebglFailed(true);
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
      setWebglFailed(true);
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
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 0.12, variant === "report" ? 4.65 : 5.05);
    camera.lookAt(0, 0, 0);

    // Master sculpture group (user drags this with spring momentum)
    const rootGroup = new THREE.Group();
    rootGroup.rotation.set(0.32, -0.58, 0.08);
    scene.add(rootGroup);

    // Build shared unit-sphere directions from Octahedron(1) -> crisp faceted architecture (32 faces)
    const templateGeo = new THREE.OctahedronGeometry(1, 1);
    const posTemplate = templateGeo.attributes.position as THREE.BufferAttribute;
    const vertCount = posTemplate.count;
    const baseDirs = new Float32Array(vertCount * 3);
    const vTmp = new THREE.Vector3();
    for (let i = 0; i < vertCount; i++) {
      vTmp.fromBufferAttribute(posTemplate, i).normalize();
      baseDirs[i * 3] = vTmp.x;
      baseDirs[i * 3 + 1] = vTmp.y;
      baseDirs[i * 3 + 2] = vTmp.z;
    }
    templateGeo.dispose();

    // 1. Outer Architectural Shell (Engine 1 / Surface Expression)
    const outerGeo = new THREE.OctahedronGeometry(1, 1);
    const outerCurPos = computeTargetDisplacements(
      baseDirs,
      targetRef.current.outerAxis,
      targetRef.current.jungian,
      1.12
    );
    outerGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(outerCurPos), 3));
    outerGeo.computeVertexNormals();

    const outerFaceMat = new THREE.ShaderMaterial({
      uniforms: {
        uEdgeColor: { value: new THREE.Color("#0a0b0a") },
        uFaceColor: { value: new THREE.Color("#eceeed") },
        uBaseAlpha: { value: 0.06 },
        uRimAlpha: { value: 0.42 },
        uFresnelPow: { value: 2.1 },
      },
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerFaceMat);
    rootGroup.add(outerMesh);

    const outerWireMat = new THREE.MeshBasicMaterial({
      color: 0x0a0b0a,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
    });
    const outerWire = new THREE.Mesh(outerGeo, outerWireMat);
    rootGroup.add(outerWire);

    // 2. Inner Deep Ink Core (Engine 2 / Deep Semantic Reasoning)
    const innerGroup = new THREE.Group();
    rootGroup.add(innerGroup);

    const innerGeo = new THREE.OctahedronGeometry(1, 1);
    const innerCurPos = computeTargetDisplacements(
      baseDirs,
      targetRef.current.innerAxis,
      targetRef.current.jungian,
      0.66
    );
    innerGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(innerCurPos), 3));
    innerGeo.computeVertexNormals();

    const innerFaceMat = new THREE.ShaderMaterial({
      uniforms: {
        uEdgeColor: { value: new THREE.Color("#0a0b0a") },
        uFaceColor: { value: new THREE.Color("#595b5e") },
        uBaseAlpha: { value: 0.24 },
        uRimAlpha: { value: 0.54 },
        uFresnelPow: { value: 1.65 },
      },
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerFaceMat);
    innerGroup.add(innerMesh);

    const innerWireMat = new THREE.MeshBasicMaterial({
      color: 0x404040,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    const innerWire = new THREE.Mesh(innerGeo, innerWireMat);
    innerGroup.add(innerWire);

    // 3. Gyroscopic Architectural Calibration Meridian Rings
    const ringCurve1 = new THREE.EllipseCurve(0, 0, 1.56, 1.56, 0, Math.PI * 2, false, 0);
    const ringPts1 = ringCurve1.getPoints(96).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const ringGeo1 = new THREE.BufferGeometry().setFromPoints(ringPts1);
    const ringMat1 = new THREE.LineDashedMaterial({
      color: 0x9fa3a9,
      dashSize: 0.08,
      gapSize: 0.07,
      transparent: true,
      opacity: 0.72,
    });
    const ring1 = new THREE.LineLoop(ringGeo1, ringMat1);
    ring1.computeLineDistances();
    ring1.rotation.set(Math.PI * 0.42, 0.22, 0);
    rootGroup.add(ring1);

    const ringCurve2 = new THREE.EllipseCurve(0, 0, 1.4, 1.4, 0, Math.PI * 2, false, 0);
    const ringPts2 = ringCurve2.getPoints(96).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const ringGeo2 = new THREE.BufferGeometry().setFromPoints(ringPts2);
    const ringMat2 = new THREE.LineBasicMaterial({
      color: 0x6d727c,
      transparent: true,
      opacity: 0.45,
    });
    const ring2 = new THREE.LineLoop(ringGeo2, ringMat2);
    ring2.rotation.set(-Math.PI * 0.24, Math.PI * 0.32, 0);
    rootGroup.add(ring2);

    // 4. 8 Cognitive Function Pole Nodes + Tension Filaments to center
    const nodeGeo = new THREE.OctahedronGeometry(0.052, 0);
    const fnEntries = Object.entries(FUNCTION_POLES) as Array<[CognitiveFunction, [number, number, number]]>;
    const nodeMeshes: Array<{
      fn: CognitiveFunction;
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      dir: THREE.Vector3;
    }> = [];

    const spokePositions = new Float32Array(fnEntries.length * 6);
    fnEntries.forEach(([fn, coords], idx) => {
      const dir = new THREE.Vector3(coords[0], coords[1], coords[2]).normalize();
      const mat = new THREE.MeshBasicMaterial({ color: 0x0a0b0a });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.copy(dir).multiplyScalar(1.32);
      rootGroup.add(mesh);
      nodeMeshes.push({ fn, mesh, mat, dir });

      spokePositions[idx * 6] = 0;
      spokePositions[idx * 6 + 1] = 0;
      spokePositions[idx * 6 + 2] = 0;
      spokePositions[idx * 6 + 3] = dir.x * 1.32;
      spokePositions[idx * 6 + 4] = dir.y * 1.32;
      spokePositions[idx * 6 + 5] = dir.z * 1.32;
    });

    const spokeGeo = new THREE.BufferGeometry();
    spokeGeo.setAttribute("position", new THREE.BufferAttribute(spokePositions, 3));
    const spokeMat = new THREE.LineBasicMaterial({
      color: 0xbcbcbf,
      transparent: true,
      opacity: 0.5,
    });
    const spokes = new THREE.LineSegments(spokeGeo, spokeMat);
    rootGroup.add(spokes);

    // 5. Expanding 3D Pulse Ring around highlighted cognitive pole (for sentence click / type switch)
    const pulseCurve = new THREE.EllipseCurve(0, 0, 1, 1, 0, Math.PI * 2, false, 0);
    const pulsePts = pulseCurve.getPoints(48).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const pulseGeo = new THREE.BufferGeometry().setFromPoints(pulsePts);
    const pulseMat = new THREE.LineBasicMaterial({
      color: 0x0a0b0a,
      transparent: true,
      opacity: 0,
    });
    const pulseRing = new THREE.LineLoop(pulseGeo, pulseMat);
    rootGroup.add(pulseRing);

    // Interactive Drag-to-Orbit Physics
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let seenMorphStamp = targetRef.current.morphStamp;
    let seenPulseStamp = targetRef.current.pulseStamp;
    let pulseProgress = 1;

    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velX = 0;
      velY = 0;
      mount.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.011;
      velX = dy * 0.011;
      rootGroup.rotation.y += velY;
      rootGroup.rotation.x = Math.max(-1.35, Math.min(1.35, rootGroup.rotation.x + velX));
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      mount.releasePointerCapture?.(e.pointerId);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let isVisible = true;
    let isHidden = document.hidden;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(mount);

    const onVis = () => {
      isHidden = document.hidden;
    };

    mount.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    document.addEventListener("visibilitychange", onVis);

    let outerTargetPos = outerCurPos;
    let innerTargetPos = innerCurPos;
    let rafId = 0;
    let startMs: number | null = null;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || isHidden) return;
      if (startMs === null) startMs = now;
      const t = (now - startMs) * 0.001;

      const state = targetRef.current;

      // Recompute target 3D vertices smoothly whenever props update
      outerTargetPos = computeTargetDisplacements(
        baseDirs,
        state.outerAxis,
        state.jungian,
        1.12
      );
      innerTargetPos = computeTargetDisplacements(
        baseDirs,
        state.innerAxis,
        state.jungian,
        0.66
      );

      // Rotational torque impulse + shockwave on MBTI morph
      if (state.morphStamp !== seenMorphStamp) {
        seenMorphStamp = state.morphStamp;
        if (!prefersReduced) {
          velY += 0.075;
          velX += 0.018;
          pulseProgress = 0;
          pulseRing.position.set(0, 0, 0);
          pulseRing.rotation.set(0, 0, 0);
        }
      }

      // Highlight specific cognitive function pole (e.g. clicking a sentence on /result)
      if (state.pulseStamp !== seenPulseStamp && state.highlightFn) {
        seenPulseStamp = state.pulseStamp;
        const poleCoords = FUNCTION_POLES[state.highlightFn];
        if (poleCoords) {
          const dir = new THREE.Vector3(poleCoords[0], poleCoords[1], poleCoords[2]).normalize();
          pulseRing.position.copy(dir).multiplyScalar(1.3);
          pulseRing.lookAt(dir.clone().multiplyScalar(3));
          pulseProgress = 0;
          if (!prefersReduced) {
            velY += (dir.x >= 0 ? -0.045 : 0.045);
          }
        }
      }

      // Exponential spring morph of all outer & inner crystal vertices
      const lerpFactor = prefersReduced ? 1 : 0.11;
      const oAttr = outerGeo.attributes.position as THREE.BufferAttribute;
      const iAttr = innerGeo.attributes.position as THREE.BufferAttribute;
      let oChanged = false;
      let iChanged = false;

      for (let i = 0; i < vertCount * 3; i++) {
        const od = outerTargetPos[i] - oAttr.array[i];
        if (Math.abs(od) > 0.0005) {
          (oAttr.array as Float32Array)[i] += od * lerpFactor;
          oChanged = true;
        }
        const id = innerTargetPos[i] - iAttr.array[i];
        if (Math.abs(id) > 0.0005) {
          (iAttr.array as Float32Array)[i] += id * lerpFactor;
          iChanged = true;
        }
      }
      if (oChanged) {
        oAttr.needsUpdate = true;
        outerGeo.computeVertexNormals();
      }
      if (iChanged) {
        iAttr.needsUpdate = true;
        innerGeo.computeVertexNormals();
      }

      // Update inner core angular divergence (mask vs core physical tension!)
      const divAngle = state.divergence * 0.52;
      const targetInnerY = divAngle + (prefersReduced ? 0 : Math.sin(t * 0.9) * (0.04 + state.divergence * 0.08));
      const targetInnerX = divAngle * 0.65;
      innerGroup.rotation.y += (targetInnerY - innerGroup.rotation.y) * 0.08;
      innerGroup.rotation.x += (targetInnerX - innerGroup.rotation.x) * 0.08;

      // Update cognitive pole node emphasis
      for (const n of nodeMeshes) {
        const isHit = state.highlightFn === n.fn;
        const score = state.jungian?.[n.fn] ?? 55;
        const baseScale = 0.72 + (score / 100) * 0.58;
        const targetScale = isHit ? 1.85 : baseScale;
        n.mesh.scale.setScalar(
          n.mesh.scale.x + (targetScale - n.mesh.scale.x) * 0.14
        );
        n.mat.color.setHex(isHit ? 0x0a0b0a : score >= 68 ? 0x1c1d1e : 0x767b84);
      }

      // Step expanding 3D pulse ring
      if (pulseProgress < 1) {
        pulseProgress = Math.min(1, pulseProgress + (prefersReduced ? 1 : 0.036));
        const eased = 1 - Math.pow(1 - pulseProgress, 3);
        const maxR = state.highlightFn ? 0.42 : 1.75;
        pulseRing.scale.setScalar(0.1 + eased * maxR);
        pulseMat.opacity = (1 - pulseProgress) * (1 - pulseProgress) * 0.75;
      } else {
        pulseMat.opacity = 0;
      }

      // Rotational inertia + serene ambient precession
      if (!isDragging) {
        rootGroup.rotation.y += velY + (prefersReduced ? 0 : 0.0038);
        rootGroup.rotation.x = Math.max(
          -1.35,
          Math.min(1.35, rootGroup.rotation.x + velX)
        );
        velX *= 0.92;
        velY *= 0.92;
      }

      if (!prefersReduced) {
        ring1.rotation.z += 0.0022;
        ring2.rotation.z -= 0.0017;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      mount.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("visibilitychange", onVis);
      outerGeo.dispose();
      outerFaceMat.dispose();
      outerWireMat.dispose();
      innerGeo.dispose();
      innerFaceMat.dispose();
      innerWireMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMeshes.forEach((n) => n.mat.dispose());
      spokeGeo.dispose();
      spokeMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [variant]);

  if (webglFailed) {
    return <CognitivePrismSvg code={code} stack={stack} />;
  }

  return (
    <div
      className={`flex flex-col items-center select-none ${
        variant === "report" ? "w-full" : "shrink-0"
      } ${className}`}
    >
      <div
        ref={mountRef}
        role="img"
        aria-label={`${code} 3D 双层认知墨晶雕塑（可拖拽旋转）`}
        className={`cursor-grab active:cursor-grabbing touch-none ${
          variant === "report"
            ? "h-[205px] w-full sm:h-[224px]"
            : "h-[140px] w-[140px] sm:h-[156px] sm:w-[156px]"
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none mt-0.5 whitespace-nowrap text-[10px] font-medium text-[#6d727c]"
      >
        {variant === "report" ? "拖拽旋转 · 外壳文风 × 内核语义" : "拖拽旋转 3D 墨晶"}
      </div>
    </div>
  );
}
