"use client";

/**
 * Photo preparation IN THE BROWSER, before upload:
 *  1. Only real images pass: the file must actually decode as a picture.
 *  2. Resized to at most 2000 px on the long side (phone photos are huge).
 *  3. Re-encoded through a <canvas> to WebP (JPEG where WebP encoding is not
 *     supported). Re-encoding writes only pixels, so ALL metadata is dropped:
 *     EXIF, the phone model and, importantly, GPS location of mum's home.
 * The server checks everything again (size, type, magic bytes).
 */

export const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const MAX_SIDE = 2000;
const MAX_INPUT_BYTES = 40 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 5 * 1024 * 1024;

export class PhotoError extends Error {}

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Decoded> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    // Some browsers (e.g. Safari with HEIC) decode in <img> but not in createImageBitmap.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error("empty");
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      throw new PhotoError("To nie wygląda na zdjęcie, albo telefon zapisał je w formacie, którego nie umiem otworzyć.");
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function preparePhoto(file: File): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError("To zdjęcie jest za duże. Wybierz inne.");
  if (file.type && !file.type.startsWith("image/")) throw new PhotoError("To nie jest zdjęcie.");

  const decoded = await decode(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new PhotoError("Nie udało się przygotować zdjęcia. Spróbuj jeszcze raz.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, width, height);

    for (const quality of [0.85, 0.72, 0.6]) {
      let blob = await toBlob(canvas, "image/webp", quality);
      // Older Safari silently returns PNG for unsupported WebP: use JPEG then.
      if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
      if (blob && (blob.type === "image/webp" || blob.type === "image/jpeg") && blob.size <= MAX_OUTPUT_BYTES) {
        return blob;
      }
    }
    throw new PhotoError("Nie udało się zmniejszyć zdjęcia. Wybierz inne.");
  } finally {
    decoded.close();
  }
}

export type UploadResult = { path: string; url: string | null };

/** POST to our own server (never to Supabase directly), with progress. */
export function uploadPhoto(blob: Blob, onProgress: (fraction: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/admin/api/zdjecie");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      const body = xhr.response as { path?: string; url?: string | null; error?: string } | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.path) {
        resolve({ path: body.path, url: body.url ?? null });
      } else if (xhr.status === 401) {
        reject(new PhotoError("Wylogowało Cię. Zaloguj się jeszcze raz w nowej karcie i spróbuj ponownie."));
      } else {
        reject(new PhotoError(body?.error ?? "Nie udało się wgrać zdjęcia. Spróbuj jeszcze raz."));
      }
    };
    xhr.onerror = () => reject(new PhotoError("Brak internetu? Zdjęcie się nie wgrało. Spróbuj jeszcze raz."));
    const form = new FormData();
    form.append("file", blob, blob.type === "image/webp" ? "zdjecie.webp" : "zdjecie.jpg");
    xhr.send(form);
  });
}

/** Removes a just-uploaded, never-saved photo (best effort). */
export function discardUpload(path: string): void {
  void fetch(`/admin/api/zdjecie?path=${encodeURIComponent(path)}`, { method: "DELETE" }).catch(() => {});
}
