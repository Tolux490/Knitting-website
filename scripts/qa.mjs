#!/usr/bin/env node
/**
 * Quick QA pass with Playwright against a running server.
 *   node scripts/qa.mjs http://localhost:3000 [outDir]
 * Checks, per width (360, 390, 768, 1024, 1440):
 *   - no sideways scroll
 *   - exactly one <h1>
 *   - every <img> has alt
 *   - all section anchors exist in the expected order
 *   - buttons/links meet the 44px min tap size on mobile (reports offenders)
 * and saves full-page screenshots (normal + reduced motion).
 */
import { createRequire } from "node:module";
// require() so a globally installed Playwright is found too (no project dependency needed).
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "screenshots-local";
mkdirSync(out, { recursive: true });

const widths = [360, 390, 768, 1024, 1440];
const anchors = ["dostepne", "jak-kupic", "na-zamowienie", "o-mamie", "pielegnacja", "pytania", "kontakt"];
let failures = 0;
const fail = (msg) => {
  failures++;
  console.log("  FAIL", msg);
};

const browser = await chromium.launch();
for (const reduced of [false, true]) {
  for (const w of widths) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: w < 768 ? 800 : 900 },
      deviceScaleFactor: 1,
      reducedMotion: reduced ? "reduce" : "no-preference",
      hasTouch: w < 1024,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(base + "/", { waitUntil: "networkidle" });
    // Scroll through so in-view animations run, then back to top.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(reduced ? 200 : 3400);
    const r = await page.evaluate((anchors) => {
      const imgsNoAlt = [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length;
      const order = anchors.map((id) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + scrollY : -1;
      });
      const small = [...document.querySelectorAll("main a, main button, footer a, header a, header button")]
        .filter((el) => {
          const b = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return b.width > 0 && cs.visibility !== "hidden" && b.height < 44 && cs.display !== "inline";
        })
        .map((el) => `${el.tagName.toLowerCase()}:"${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`);
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        h1: document.querySelectorAll("h1").length,
        imgsNoAlt,
        order,
        small,
      };
    }, anchors);
    console.log(`\n[${reduced ? "reduced" : "motion"}] ${w}px`);
    if (r.overflow > 0) fail(`horizontal overflow ${r.overflow}px`);
    if (r.h1 !== 1) fail(`h1 count ${r.h1}`);
    if (r.imgsNoAlt) fail(`${r.imgsNoAlt} img without alt`);
    r.order.forEach((y, i) => y < 0 && fail(`missing #${anchors[i]}`));
    for (let i = 1; i < r.order.length; i++) if (r.order[i] >= 0 && r.order[i] < r.order[i - 1]) fail(`#${anchors[i]} out of order`);
    if (w < 1024 && r.small.length) console.log("  note small tap targets:", r.small.slice(0, 8).join(" | "));
    if (errors.length) fail("console errors: " + errors.slice(0, 3).join(" || "));
    await page.screenshot({ path: `${out}/home-${w}${reduced ? "-reduced" : ""}.png`, fullPage: true });
    await ctx.close();
  }
}
await browser.close();
console.log(failures ? `\n${failures} problem(s)` : "\nAll QA checks passed");
process.exit(failures ? 1 : 0);
