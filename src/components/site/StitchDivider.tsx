"use client";

import { useEffect, useRef } from "react";
import { assets } from "@/lib/assets";
import { RunningStitch, STITCH_STEP } from "./RunningStitch";
import styles from "./StitchDivider.module.css";

/**
 * Running-stitch section divider that sews itself in, one stitch at a time,
 * the first time it comes on screen. Never replays.
 *
 * - Sister's divider (public/assets/sister/stitch-divider.svg) replaces the
 *   coded stitches automatically; it gets the same stepped reveal.
 * - Reduced motion: shown complete, nothing moves.
 * - No JS: the <noscript> rule shows it complete.
 *
 * Server-rendered as "waiting" (clipped). Every divider sits below the fold
 * on first paint, so nothing visible ever disappears.
 */
export function StitchDivider({ className = "", tone = "sea" }: { className?: string; tone?: "sea" | "bark" }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const line = lineRef.current;
    if (!root || !line) return;
    // State lives in data-sew (written directly, no re-render): waiting → sewing → sewn.
    const setState = (s: "sewing" | "sewn") => {
      root.dataset.sew = s;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setState("sewn");
      return;
    }

    let raf = 0;
    const sew = () => {
      const width = line.getBoundingClientRect().width;
      const stitches = Math.max(1, Math.ceil(width / STITCH_STEP));
      // ~45ms a stitch on a phone, faster on a wide line: the whole seam takes ≤1.4s.
      const stepMs = Math.min(45, 1400 / stitches);
      const start = performance.now();
      line.style.clipPath = `inset(0 100% 0 0)`;
      setState("sewing");
      const tick = (now: number) => {
        const done = Math.min(stitches, Math.floor((now - start) / stepMs) + 1);
        const hidden = Math.max(0, width - done * STITCH_STEP);
        line.style.clipPath = `inset(0 ${hidden}px 0 0)`;
        if (done < stitches) {
          raf = requestAnimationFrame(tick);
        } else {
          line.style.clipPath = "";
          setState("sewn");
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          sew();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const art = assets.sister.stitchDivider;
  return (
    <div ref={rootRef} className={`${styles.root} ${className}`} data-sew="waiting" aria-hidden="true">
      <noscript>
        <style>{`.${styles.root} .${styles.line}{clip-path:none!important}`}</style>
      </noscript>
      <div ref={lineRef} className={styles.line}>
        {art ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={art} alt="" className="block h-auto w-full" />
        ) : (
          <RunningStitch tone={tone} />
        )}
      </div>
    </div>
  );
}
