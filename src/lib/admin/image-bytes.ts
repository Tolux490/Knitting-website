/**
 * Magic-byte check for uploaded photos. The browser's MIME type and the file
 * name are only hints (they can be faked); the first bytes of the file decide.
 * Only JPEG, PNG and WebP are accepted. SVG, HTML, PDF, executables etc. fail.
 */
export type ImageKind = "jpeg" | "png" | "webp";

export const IMAGE_KIND_INFO: Record<ImageKind, { mime: string; ext: "jpg" | "png" | "webp" }> = {
  jpeg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
};

export const ALLOWED_UPLOAD_MIME = new Set(Object.values(IMAGE_KIND_INFO).map((i) => i.mime));

export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  )
    return "png";
  if (
    bytes.length >= 12 &&
    // "RIFF" .... "WEBP"
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return "webp";
  return null;
}

/** Bytes, declared MIME and detected kind must all agree. */
export function isAcceptedImage(bytes: Uint8Array, declaredMime: string): ImageKind | null {
  const kind = detectImageKind(bytes);
  if (!kind) return null;
  if (IMAGE_KIND_INFO[kind].mime !== declaredMime.toLowerCase()) return null;
  return kind;
}
