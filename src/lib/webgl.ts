"use client";

export type WebGLTier = "none" | "low" | "high";

let cachedTier: WebGLTier | null = null;

/**
 * Probes WebGL support once per session and estimates safe particle density tier.
 */
export function detectWebGLTier(): WebGLTier {
  if (typeof window === "undefined") return "none";
  if (cachedTier !== null) return cachedTier;

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    if (!gl) {
      cachedTier = "none";
      return cachedTier;
    }

    const cores = navigator.hardwareConcurrency || 4;
    const isNarrow = window.innerWidth < 1120;
    const loseExt = gl.getExtension("WEBGL_lose_context");
    if (loseExt) loseExt.loseContext();

    cachedTier = cores <= 4 || isNarrow ? "low" : "high";
    return cachedTier;
  } catch {
    cachedTier = "none";
    return cachedTier;
  }
}
