#!/usr/bin/env node
/**
 * Scans public/assets and writes src/generated/asset-manifest.json.
 * Runs automatically before `dev`, `build`, `typecheck` and `lint`.
 *
 * Why: the site must show a placeholder when a sister drawing or photo is
 * missing, and switch to the real file as soon as it is dropped in. Checking
 * the filesystem at request time is unreliable on Vercel, so we check once at
 * build time.
 *
 * For the hat line we also extract the <path d="..."> data so the real
 * sister drawing can be stroke-animated exactly like the temporary one.
 * Optional: put <circle id="loose-end" cx=".." cy=".." r="1"/> in the SVG to
 * mark where the page thread starts.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");

/** Return the first existing public path among extension alternatives, or null. */
function find(basePathNoExt, exts) {
  for (const ext of exts) {
    const rel = `${basePathNoExt}.${ext}`;
    if (existsSync(join(pub, rel))) return `/${rel}`;
  }
  return null;
}

const ART = ["svg", "png", "webp"];
const PHOTO = ["jpg", "jpeg", "webp", "png", "avif"];

function extractHatLine(publicPath) {
  if (!publicPath || !publicPath.endsWith(".svg")) return null;
  const svg = readFileSync(join(pub, publicPath.slice(1)), "utf8");
  const viewBox = /viewBox\s*=\s*"([^"]+)"/i.exec(svg)?.[1] ?? null;
  const paths = [...svg.matchAll(/<path\b[^>]*\sd\s*=\s*"([^"]+)"/gi)].map((m) => m[1]);
  // Only allow path-data characters: never pass arbitrary markup through.
  const safe = paths.filter((d) => /^[\sMmLlHhVvCcSsQqTtAaZz0-9.,eE+-]+$/.test(d));
  const loose = /<circle\b[^>]*id\s*=\s*"loose-end"[^>]*>/i.exec(svg)?.[0];
  const cx = loose && /cx\s*=\s*"([\d.+-]+)"/.exec(loose)?.[1];
  const cy = loose && /cy\s*=\s*"([\d.+-]+)"/.exec(loose)?.[1];
  if (!viewBox || safe.length === 0) return null;
  return {
    viewBox,
    paths: safe,
    looseEnd: cx && cy ? { x: Number(cx), y: Number(cy) } : null,
  };
}

const hatLineFile = find("assets/sister/hat-line", ["svg"]);

const manifest = {
  sister: {
    logo: find("assets/sister/logo", ART),
    hatLine: hatLineFile,
    hatLineData: extractHatLine(hatLineFile),
    soldStamp: find("assets/sister/sold-stamp", ART),
    stitchDivider: find("assets/sister/stitch-divider", ART),
    icons: {
      hat: find("assets/sister/icons/hat", ART),
      scarf: find("assets/sister/icons/scarf", ART),
      yarn: find("assets/sister/icons/yarn", ART),
      parcel: find("assets/sister/icons/parcel", ART),
    },
  },
  photos: {
    heroHands: find("assets/photos/hero-hands", PHOTO),
    mumAtTable: find("assets/photos/mum-at-table", PHOTO),
    yarnColours: find("assets/photos/yarn-colours", PHOTO),
    yarnCloseup: find("assets/photos/yarn-closeup", PHOTO),
    parcel: find("assets/photos/parcel", PHOTO),
    ogImage: find("assets/photos/og-image", PHOTO),
  },
};

const out = join(root, "src/generated/asset-manifest.json");
mkdirSync(dirname(out), { recursive: true });
const json = JSON.stringify(manifest, null, 2) + "\n";
const prev = existsSync(out) ? readFileSync(out, "utf8") : "";
if (prev !== json) writeFileSync(out, json);

const found = [
  ...Object.entries(manifest.sister).filter(([k, v]) => k !== "hatLineData" && typeof v === "string"),
  ...Object.entries(manifest.sister.icons).filter(([, v]) => v),
  ...Object.entries(manifest.photos).filter(([, v]) => v),
].length;
console.log(`[assets] manifest written (${found} real asset files found, the rest use placeholders)`);
