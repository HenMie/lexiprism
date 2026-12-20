"use client";

import { useEffect, useRef, useState } from "react";

export const INK_EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
export const INK_EASE_EXIT = "cubic-bezier(0.4, 0, 1, 1)";

/**
 * Tracks prefers-reduced-motion reactively (SSR-safe).
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/**
 * Progressive-enhancement intersection trigger:
 * - Content stays fully legible before hydration (no permanent opacity:0 trap).
 * - Once mounted, marks `revealed` as soon as element enters viewport.
 * - Immediately revealed under prefers-reduced-motion.
 */
export function useInViewOnce(
  ref: React.RefObject<Element | null>,
  rootMargin = "0px 0px -8% 0px"
): { ready: boolean; revealed: boolean } {
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setReady(true);
      setRevealed(true);
      return;
    }

    // Check if already in viewport on mount so above/near-fold elements animate smoothly without waiting
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setReady(true);
      const id = window.requestAnimationFrame(() => setRevealed(true));
      return () => window.cancelAnimationFrame(id);
    }

    setReady(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0.06 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);

  return { ready, revealed };
}

/**
 * Exponential ease-out numeric interpolator for tabular telemetry counters.
 */
export function useAnimatedNumber(target: number, durationMs = 460): number {
  const [value, setValue] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (typeof window === "undefined") {
      currentRef.current = target;
      setValue(target);
      return;
    }
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || Math.abs(target - currentRef.current) < 0.001) {
      currentRef.current = target;
      setValue(target);
      return;
    }

    const from = currentRef.current;
    const delta = target - from;
    let start: number | null = null;
    let rafId = 0;

    const tick = (now: number) => {
      if (start === null) start = now;
      const t = Math.max(0, Math.min(1, (now - start) / durationMs));
      // Exponential ease-out (strictly monotonic in [0, 1])
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const next = from + delta * eased;
      currentRef.current = next;
      setValue(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setValue(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}
