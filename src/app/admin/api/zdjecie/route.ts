import { getAdminOrNull } from "@/lib/admin/auth";
import { ALLOWED_UPLOAD_MIME, IMAGE_KIND_INFO, isAcceptedImage } from "@/lib/admin/image-bytes";
import { MAX_UPLOAD_BYTES, isValidStoragePath } from "@/lib/admin/schemas";
import { PRODUCT_IMAGES_BUCKET, publicImageUrl } from "@/lib/supabase/env";

/**
 * PHOTO UPLOAD for the admin form. The browser has already shrunk the photo
 * and re-encoded it (which strips EXIF/GPS); this handler trusts none of that:
 * admin check, same-origin check, size limit, MIME allow-list AND magic bytes,
 * a random file name chosen here, never overwrites an existing file.
 */

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const FAIL = "Nie udało się wgrać zdjęcia. Spróbuj jeszcze raz.";

/** Cookies are SameSite=Lax already; this also refuses other origins outright. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: FAIL }, 403);
  const admin = await getAdminOrNull();
  if (!admin) return json({ error: "Zaloguj się jeszcze raz." }, 401);

  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) {
    return json({ error: "To zdjęcie jest za duże (najwyżej 5 MB)." }, 413);
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return json({ error: FAIL }, 400);
  }
  if (!(file instanceof File)) return json({ error: FAIL }, 400);
  if (file.size === 0) return json({ error: "To zdjęcie jest puste." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "To zdjęcie jest za duże (najwyżej 5 MB)." }, 413);
  if (!ALLOWED_UPLOAD_MIME.has(file.type)) return json({ error: "To nie jest zdjęcie." }, 415);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = isAcceptedImage(bytes, file.type);
  if (!kind) return json({ error: "To nie jest zdjęcie." }, 415);

  const { mime, ext } = IMAGE_KIND_INFO[kind];
  const path = `products/${crypto.randomUUID()}.${ext}`;
  const { error } = await admin.supabase.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, bytes, {
    contentType: mime,
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) {
    console.error("[admin] upload failed", error.message);
    return json({ error: FAIL }, 502);
  }
  return json({ path, url: publicImageUrl(path) });
}

/**
 * Removes a photo that was uploaded but never saved with a product (mum
 * tapped "Usuń zdjęcie" before "Zapisz"). Photos attached to a product are
 * removed only by saving or deleting that product.
 */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return json({ error: FAIL }, 403);
  const admin = await getAdminOrNull();
  if (!admin) return json({ error: "Zaloguj się jeszcze raz." }, 401);

  const path = new URL(request.url).searchParams.get("path");
  if (!isValidStoragePath(path)) return json({ error: FAIL }, 400);

  const { data, error: readError } = await admin.supabase
    .from("product_images")
    .select("id")
    .eq("storage_path", path)
    .limit(1);
  if (readError) return json({ error: FAIL }, 502);
  if ((data ?? []).length > 0) return json({ ok: true, kept: true });

  const { error } = await admin.supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
  if (error) return json({ error: FAIL }, 502);
  return json({ ok: true });
}
