"use client";

import { useEffect, useRef } from "react";
import { assets } from "@/lib/assets";
import styles from "./HatLine.module.css";

/*
 * ===================================================================
 * TEMPORARY HAT — drawn in code, NOT sister's artwork.
 * One continuous line: loose end at the brim → ribbing → dome → pompom.
 * When sister's continuous-line hat exists at public/assets/sister/hat-line.svg,
 * the asset script puts its paths in assets.sister.hatLineData and this
 * component draws HER paths with the same animation; her `looseEnd`
 * point becomes the place where the page thread starts.
 * ===================================================================
 *
 * Contract (see src/app/page.tsx):
 *  - the element marking the loose end has [data-thread-start]
 *  - when the drawing (and the pompom bounce) is finished it sets
 *    <html data-hat-drawn="true"> and dispatches window event "hat:drawn"
 *  - reduced motion: shown finished, event dispatched immediately
 */

const VIEW_W = 200;
const VIEW_H = 180;
/** Loose end of the coded hat (start of the line), in viewBox units. */
const CODED_LOOSE_END = { x: 12, y: 176 };

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * Ribbing inside the cuff: one line snaking up and down, like rib stitches.
 * Small fixed irregularities (deterministic, so server and client agree).
 */
function ribbingPath() {
  const ribs = 15;
  const left = 32;
  const right = 168;
  const step = (right - left) / (ribs - 1);
  const jitter = [0.4, -0.6, 0.3, 0.8, -0.3, 0.5, -0.7, 0.2, 0.6, -0.4, 0.1, -0.5, 0.7, -0.2, 0.3];
  const sag = (x: number) => 3 * Math.sin((Math.PI * (x - 20)) / 160);
  let d = "";
  for (let i = 0; i < ribs; i++) {
    const x = left + i * step + jitter[i];
    const top = 124.5 + sag(x) + jitter[(i + 3) % ribs] * 0.7;
    const bottom = 151 + sag(x) * 1.2 + jitter[(i + 7) % ribs] * 0.8;
    const up = i % 2 === 0;
    const [y0, y1] = up ? [bottom, top] : [top, bottom];
    d += `C${r(x - 0.9)} ${r(y0 + (y1 - y0) * 0.33)} ${r(x + 0.7)} ${r(y0 + (y1 - y0) * 0.68)} ${r(x)} ${r(y1)} `;
    if (i < ribs - 1) {
      const nx = left + (i + 1) * step + jitter[i + 1];
      const turn = up ? -2.6 : 2.6;
      d += `C${r(x + 0.2)} ${r(y1 + turn)} ${r(nx - 0.2)} ${r(y1 + turn)} ${r(nx)} ${r(y1)} `;
    }
  }
  return d;
}

/** Fluffy pompom: a line looping round and round a small circle (pen scribble). */
const POM = { cx: 100.5, cy: 22, R: 13.2, loop: 4.6, loops: 11, turns: 1.12 };
function pompomPoints() {
  const pts: string[] = [];
  const steps = 170;
  for (let i = 0; i <= steps; i++) {
    const t = Math.PI / 2 + (i / steps) * Math.PI * 2 * POM.turns; // start at the bottom
    const wob = 1 + 0.06 * Math.sin(t * 3.3); // not a perfect circle
    const loop = POM.loop * (1 + 0.22 * Math.sin(t * 2.1 + 0.7)); // uneven tufts
    const x = POM.cx + POM.R * wob * Math.cos(t) + loop * Math.cos(t * POM.loops);
    const y = POM.cy + POM.R * wob * Math.sin(t) + loop * Math.sin(t * POM.loops);
    pts.push(`${r(x)} ${r(y)}`);
  }
  return pts;
}
const POM_PTS = pompomPoints();
const POM_START = POM_PTS[0];

const HAT_BODY =
  // loose end, rising to the cuff's bottom-left corner
  `M${CODED_LOOSE_END.x} ${CODED_LOOSE_END.y} C16 171.4 20.8 165 23 156 ` +
  // cuff: bottom edge, right side, top edge, back down the left side
  "C70 160.8 130 160.6 177 155.4 C178.6 143 178.4 130.6 176.6 118.6 C128.4 122.8 72.4 123 23.6 118.8 " +
  "C22.2 129 22.4 140.4 23.6 150.6 C24.2 155 31.4 155.4 32 151.2 " +
  ribbingPath() +
  // dome: right side up, over the crown, down the left side to the cuff
  "C171.4 84.6 144.6 43.6 100.4 42.6 C56.4 43.4 29.2 83.6 32.6 119.4 " +
  // a fold of stitches curving back up to the crown, where the pompom sits
  `C38 118.6 42.6 118.4 46.4 118.2 C52.4 94.6 69.6 61 94.2 46.4 C96 44.4 96.4 40.6 ${POM_START}`;

const POMPOM = `M${POM_PTS.join(" L")}`;

export function HatLine({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const sister = assets.sister.hatLineData;

  useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.documentElement.dataset.hatDrawn = "true";
      window.dispatchEvent(new Event("hat:drawn"));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    // Wait for every CSS animation in the drawing (draw, pompom, bounce) to finish.
    // Animations that already ended before hydration resolve at once.
    const svg = svgRef.current;
    const anims = svg && "getAnimations" in svg ? svg.getAnimations({ subtree: true }) : [];
    const fallback = window.setTimeout(finish, 4200);
    if (anims.length > 0) {
      Promise.all(anims.map((a) => a.finished))
        .then(finish)
        .catch(finish);
    }
    return () => {
      window.clearTimeout(fallback);
      done = true;
    };
  }, []);

  // ---- sister's drawing (when it exists) ---------------------------------
  if (sister) {
    const [minX, minY, w, h] = sister.viewBox.split(/[\s,]+/).map(Number);
    const end = sister.looseEnd;
    return (
      <span className={`relative block ${className}`}>
        <svg
          ref={svgRef}
          viewBox={sister.viewBox}
          className="block h-auto w-full overflow-visible"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {sister.paths.map((d, i) => (
            <path key={i} d={d} pathLength={1} className={styles.draw} />
          ))}
        </svg>
        {end ? (
          <span
            data-thread-start=""
            className="absolute size-0"
            style={{ left: `${((end.x - minX) / w) * 100}%`, top: `${((end.y - minY) / h) * 100}%` }}
          />
        ) : null}
      </span>
    );
  }

  // ---- temporary coded hat ----------------------------------------------
  return (
    <span className={`relative block ${className}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block h-auto w-full overflow-visible"
        fill="none"
        stroke="var(--sea-deep)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        data-placeholder="sister-hat-line"
      >
        <path d={HAT_BODY} pathLength={1} className={styles.draw} />
        <g className={styles.bounce}>
          <path d={POMPOM} pathLength={1} className={styles.pompom} />
        </g>
      </svg>
      <span
        data-thread-start=""
        className="absolute size-0"
        style={{ left: `${(CODED_LOOSE_END.x / VIEW_W) * 100}%`, top: `${(CODED_LOOSE_END.y / VIEW_H) * 100}%` }}
      />
    </span>
  );
}
