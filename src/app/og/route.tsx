import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { OG_SIZE } from "@/lib/seo";

/*
 * OPEN GRAPH PLACEHOLDER (1200 × 630 PNG), used for link previews until a real
 * photo exists at public/assets/photos/og-image.jpg (ogImageUrl() then points
 * there instead and this route is simply unused).
 *
 * Prerendered at build time (no request data). Fonts are local TTF subsets in
 * ./fonts (OFL, see fonts/OFL.txt): no network at build or runtime.
 *
 * Raw hex below is intentional: CSS variables do not exist inside ImageResponse.
 * Values are the exact palette from globals.css.
 */
const c = {
  paper: "#FBF8F4",
  kraft: "#EFE5DA",
  kraftLine: "#D6C4B1",
  sea: "#2B87A8",
  seaDeep: "#1C6580",
  bark: "#8A5A4E",
  ink: "#21313A",
  inkSoft: "#3A4B55",
} as const;

const fontDir = join(process.cwd(), "src/app/og/fonts");
const [brygada, hanken, kalam] = await Promise.all([
  readFile(join(fontDir, "Brygada1918-SemiBold.ttf")),
  readFile(join(fontDir, "HankenGrotesk-Medium.ttf")),
  readFile(join(fontDir, "Kalam-Regular.ttf")),
]);

/* Tag geometry (page coordinates). Cut corners + punched hole on the right end. */
const TAG = { x: 60, y: 100, w: 790, h: 430 };
const HOLE = { x: TAG.x + TAG.w - 74, y: TAG.y + TAG.h / 2 };

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: c.paper,
          fontFamily: "Hanken Grotesk",
        }}
      >
        {/* Paper tag */}
        <svg
          width={TAG.w}
          height={TAG.h}
          viewBox={`0 0 ${TAG.w} ${TAG.h}`}
          style={{ position: "absolute", left: TAG.x, top: TAG.y }}
        >
          <path
            d={`M4 5 Q ${TAG.w / 2} 1 ${TAG.w - 86} 3 L ${TAG.w - 3} 84 Q ${TAG.w - 1} ${TAG.h / 2} ${TAG.w - 3} ${TAG.h - 84} L ${TAG.w - 86} ${TAG.h - 2} Q ${TAG.w / 2} ${TAG.h + 1} 3 ${TAG.h - 4} Q 1 ${TAG.h / 2} 4 5 Z`}
            fill={c.kraft}
            stroke={c.ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* reinforcement ring + punched hole */}
          <circle cx={TAG.w - 74} cy={TAG.h / 2} r="27" fill="none" stroke={c.kraftLine} strokeWidth="5" />
          <circle cx={TAG.w - 74} cy={TAG.h / 2} r="16" fill={c.paper} stroke={c.ink} strokeWidth="1.5" />
        </svg>

        {/* Thread through the hole, running to the yarn ball */}
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <path
            d={`M ${HOLE.x - 6} ${HOLE.y - 10} C ${HOLE.x + 30} ${HOLE.y - 70}, ${HOLE.x + 120} ${HOLE.y - 40}, ${HOLE.x + 100} ${HOLE.y + 40} S ${HOLE.x + 190} ${HOLE.y + 120}, 960 392`}
            fill="none"
            stroke={c.sea}
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Yarn ball with needles (same mark as the favicon, scaled up) */}
          <g transform="translate(866 146) scale(11)">
            <g stroke={c.seaDeep} strokeWidth="1" strokeLinecap="round">
              <line x1="11" y1="18" x2="22.6" y2="6.4" />
              <line x1="16.4" y1="19.6" x2="25.6" y2="9.2" />
            </g>
            <circle cx="22.9" cy="6.1" r="1.25" fill={c.bark} />
            <circle cx="25.9" cy="8.9" r="1.25" fill={c.bark} />
            <circle cx="14" cy="19.2" r="7" fill={c.sea} />
            <g fill="none" stroke={c.paper} strokeWidth="0.6" strokeLinecap="round">
              <path d="M8.2 16.6c3.2-2 8.3-2.3 11.4-.3" />
              <path d="M7.3 20.2c3.6-2.3 9.6-2.4 13.6.2" />
              <path d="M9.4 24c2.8-1.6 6.6-1.6 9.4.1" />
              <path d="M11.2 12.9c-1.9 3.6-1.3 8.4 1.6 12.2" />
            </g>
          </g>
        </svg>

        {/* Text on the tag */}
        <div
          style={{
            position: "absolute",
            left: TAG.x + 64,
            top: TAG.y,
            height: TAG.h,
            width: TAG.w - 64 - 150,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div style={{ fontFamily: "Kalam", fontSize: 36, color: c.bark, lineHeight: 1.1 }}>ręcznie, w Polsce</div>
          <div
            style={{
              fontFamily: "Brygada 1918",
              fontSize: 66,
              color: c.ink,
              lineHeight: 1.05,
              marginTop: 10,
              letterSpacing: "-0.01em",
            }}
          >
            {siteConfig.shopName}
          </div>
          {/* running stitch under the name */}
          <svg width="420" height="14" viewBox="0 0 420 14" style={{ marginTop: 18 }}>
            <path d="M2 7 L 418 7" stroke={c.sea} strokeWidth="3" strokeDasharray="16 11" strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 30, color: c.inkSoft, lineHeight: 1.35, marginTop: 20 }}>{siteConfig.tagline}</div>
          <div style={{ fontSize: 24, color: c.inkSoft, lineHeight: 1.35, marginTop: 10 }}>
            Kupujesz bezpiecznie przez Vinted.
          </div>
        </div>

        {/* Small honest hint for Antoni: this is a placeholder */}
        <div
          style={{
            position: "absolute",
            right: 48,
            bottom: 34,
            display: "flex",
            fontFamily: "Kalam",
            fontSize: 24,
            color: c.bark,
          }}
        >
          F1 · miejsce na zdjęcie
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Brygada 1918", data: brygada, weight: 600, style: "normal" },
        { name: "Hanken Grotesk", data: hanken, weight: 500, style: "normal" },
        { name: "Kalam", data: kalam, weight: 400, style: "normal" },
      ],
    },
  );
}
