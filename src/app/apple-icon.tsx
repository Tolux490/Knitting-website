import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/*
 * Apple touch icon (180 × 180 PNG), drawn from the same mark as app/icon.svg so
 * there is one source of truth. iOS rounds the corners itself and turns
 * transparency black, so the background is solid paper (#FBF8F4, palette hex:
 * CSS variables do not exist inside ImageResponse).
 * When the sister's logo exists, replace app/icon.svg and this follows.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const iconSvg = await readFile(join(process.cwd(), "src/app/icon.svg"));
const iconSrc = `data:image/svg+xml;base64,${iconSvg.toString("base64")}`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FBF8F4",
        }}
      >
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={iconSrc} width={148} height={148} />
      </div>
    ),
    { ...size },
  );
}
