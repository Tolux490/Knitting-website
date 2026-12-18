"use client";

import { useEffect, type RefObject } from "react";

/**
 * Replays the gentle `.shake-once` animation (globals.css) on `el` each time
 * `trigger` changes to a truthy value. Restarting the class (instead of
 * re-mounting) keeps everything mum typed. Reduced motion: CSS disables it.
 */
export function useShake(ref: RefObject<HTMLElement | null>, trigger: unknown) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !trigger) return;
    el.classList.remove("shake-once");
    void el.offsetWidth; // restart the animation
    el.classList.add("shake-once");
    const done = () => el.classList.remove("shake-once");
    el.addEventListener("animationend", done, { once: true });
    return () => el.removeEventListener("animationend", done);
  }, [ref, trigger]);
}
