"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { PRODUCTS_CACHE_TAG } from "@/lib/products";
import { groszeToDecimalString, slugify } from "@/lib/format";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/env";
import type { ProductStatus } from "@/lib/types";
import { requireAdmin } from "@/lib/admin/auth";
import {
  isValidStoragePath,
  productIdSchema,
  productInputSchema,
  toFieldErrors,
  type FieldErrors,
} from "@/lib/admin/schemas";

/**
 * PRODUCT MUTATIONS. Each one: requireAdmin() → validate input with zod →
 * write through the admin's own session (RLS checks is_admin() again in the
 * database) → updateTag() so the public page shows the change immediately.
 */

export type QuickAction = "sold" | "restore" | "hide" | "show";
export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

const GENERIC_FAIL = "Coś poszło nie tak i nic się nie zmieniło. Spróbuj jeszcze raz.";

const quickMessages: Record<QuickAction, string> = {
  sold: "Oznaczone jako sprzedane. Na stronie już widać pieczątkę.",
  restore: "Przywrócone. Produkt znowu jest na stronie.",
  hide: "Ukryte. Klienci już tego nie widzą.",
  show: "Pokazane. Produkt znowu jest na stronie.",
};

export async function quickStatusAction(id: unknown, action: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsedId = productIdSchema.safeParse(id);
  if (!parsedId.success || !["sold", "restore", "hide", "show"].includes(String(action))) {
    return { ok: false, message: GENERIC_FAIL };
  }
  const op = action as QuickAction;

  const { data: current, error: readError } = await supabase
    .from("products")
    .select("id,status,status_before_hidden")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError || !current) return { ok: false, message: "Nie znaleziono tego produktu. Odśwież stronę." };

  const status = current.status as ProductStatus;
  let update: { status: ProductStatus; status_before_hidden?: ProductStatus | null };
  switch (op) {
    case "sold":
      update = { status: "sold" };
      break;
    case "restore":
      update = { status: "available" };
      break;
    case "hide":
      if (status === "hidden") return { ok: true, message: quickMessages.hide };
      update = { status: "hidden", status_before_hidden: status };
      break;
    case "show": {
      const before = current.status_before_hidden as ProductStatus | null;
      update = { status: before && before !== "hidden" ? before : "available", status_before_hidden: null };
      break;
    }
  }

  const { error } = await supabase.from("products").update(update).eq("id", parsedId.data);
  if (error) {
    console.error("[admin] status update failed", error.message);
    return { ok: false, message: GENERIC_FAIL };
  }
  updateTag(PRODUCTS_CACHE_TAG);
  return { ok: true, message: quickMessages[op] };
}

export async function deleteProductAction(id: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsedId = productIdSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, message: GENERIC_FAIL };

  const { data: images, error: readError } = await supabase
    .from("product_images")
    .select("storage_path")
    .eq("product_id", parsedId.data);
  if (readError) return { ok: false, message: GENERIC_FAIL };

  const paths = (images ?? []).map((i) => i.storage_path as string).filter(isValidStoragePath);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
    // A leftover file is harmless; a half-deleted product is not. Carry on.
    if (storageError) console.error("[admin] photo removal failed", storageError.message);
  }

  const { error, count } = await supabase.from("products").delete({ count: "exact" }).eq("id", parsedId.data);
  if (error || count === 0) {
    if (error) console.error("[admin] delete failed", error.message);
    return { ok: false, message: GENERIC_FAIL };
  }
  updateTag(PRODUCTS_CACHE_TAG);
  return { ok: true, message: "Usunięte." };
}

export type SaveResult = {
  ok: false;
  fieldErrors: FieldErrors;
  formError: string | null;
  /** Freshly uploaded files that were removed after a failed save: the form re-uploads them next time. */
  removedPaths?: string[];
};

function randomSuffix(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 6);
}

/** On success redirects to the "done" screen; returns only on failure. */
export async function saveProductAction(input: unknown): Promise<SaveResult> {
  const { supabase } = await requireAdmin();

  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: toFieldErrors(parsed.error), formError: null };
  }
  const p = parsed.data;
  const paths = p.images.map((i) => i.path);
  // Belt and braces: the schema already checked every path.
  if (!paths.every(isValidStoragePath)) {
    return { ok: false, fieldErrors: { images: "Jedno ze zdjęć się nie wgrało. Usuń je i dodaj jeszcze raz." }, formError: null };
  }

  // A photo may belong to one product only (so deleting one never breaks another).
  const { data: usedElsewhere, error: usedError } = await supabase
    .from("product_images")
    .select("storage_path,product_id")
    .in("storage_path", paths);
  if (usedError) return { ok: false, fieldErrors: {}, formError: GENERIC_FAIL };
  if ((usedElsewhere ?? []).some((r) => r.product_id !== p.id)) {
    return { ok: false, fieldErrors: { images: "Jedno ze zdjęć należy do innego produktu. Dodaj je jeszcze raz." }, formError: null };
  }

  const fields = {
    name: p.name,
    type: p.type,
    price_pln: groszeToDecimalString(p.price),
    vinted_url: p.vintedUrl,
    yarn: p.yarn,
    size: p.size,
    hours: p.hours,
    colour: p.colour,
    description: p.description,
  };

  let productId: string;
  let previousPaths: string[] = [];
  const isNew = !p.id;

  if (p.id) {
    const { data: existing, error } = await supabase
      .from("products")
      .select("id,status,status_before_hidden,product_images(storage_path)")
      .eq("id", p.id)
      .maybeSingle();
    if (error || !existing) {
      return { ok: false, fieldErrors: {}, formError: "Nie znaleziono tego produktu. Może został usunięty." };
    }
    previousPaths = ((existing.product_images ?? []) as { storage_path: string }[]).map((r) => r.storage_path);
    const statusPatch =
      p.status === "hidden"
        ? existing.status === "hidden"
          ? {}
          : { status_before_hidden: existing.status as ProductStatus }
        : { status_before_hidden: null };
    const { error: updateError } = await supabase
      .from("products")
      .update({ ...fields, status: p.status, ...statusPatch })
      .eq("id", p.id);
    if (updateError) {
      console.error("[admin] update failed", updateError.message);
      return { ok: false, fieldErrors: {}, formError: GENERIC_FAIL };
    }
    productId = p.id;
  } else {
    const slugBase = slugify(p.name) || "produkt";
    const { data: created, error } = await supabase
      .from("products")
      .insert({
        ...fields,
        status: p.status,
        status_before_hidden: p.status === "hidden" ? "available" : null,
        slug: `${slugBase.slice(0, 72)}-${randomSuffix()}`,
      })
      .select("id")
      .single();
    if (error || !created) {
      console.error("[admin] insert failed", error?.message);
      const removedPaths = await removeUnattached(supabase, paths);
      return { ok: false, fieldErrors: {}, formError: GENERIC_FAIL, removedPaths };
    }
    productId = created.id as string;
  }

  // Sync photos in ONE database transaction (replace_product_images RPC):
  // the rows are swapped all-or-nothing, so a failure never leaves the product
  // without photos. First path = main photo. RLS + is_admin() still apply.
  const images = paths.map((path, i) => ({
    storage_path: path,
    alt_text: i === 0 ? (p.altText ?? "") : "",
  }));
  const { error: imagesError } = await supabase.rpc("replace_product_images", {
    p_product_id: productId,
    p_images: images,
  });
  if (imagesError) {
    console.error("[admin] image sync failed", imagesError.message);
    return {
      ok: false,
      fieldErrors: {},
      formError: "Zdjęcia się nie zapisały. Kliknij „Zapisz” jeszcze raz.",
      ...(isNew ? await rollbackNew(supabase, productId, paths) : {}),
    };
  }

  // Photos mum removed while editing: delete their files too.
  const removed = previousPaths.filter((path) => !paths.includes(path) && isValidStoragePath(path));
  if (removed.length > 0) {
    const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(removed);
    if (error) console.error("[admin] old photo removal failed", error.message);
  }

  updateTag(PRODUCTS_CACHE_TAG);
  redirect(`/admin/gotowe?id=${productId}${isNew ? "&nowy=1" : ""}`);
}

type Supa = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

/** Best effort: remove files that are not attached to any product. */
async function removeUnattached(supabase: Supa, paths: string[]): Promise<string[]> {
  const { data } = await supabase.from("product_images").select("storage_path").in("storage_path", paths);
  const attached = new Set((data ?? []).map((r) => r.storage_path as string));
  const loose = paths.filter((path) => !attached.has(path) && isValidStoragePath(path));
  if (loose.length === 0) return [];
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(loose);
  return error ? [] : loose;
}

/** A brand new product whose photos failed: remove the half-made row and its files. */
async function rollbackNew(supabase: Supa, productId: string, paths: string[]) {
  await supabase.from("products").delete().eq("id", productId);
  return { removedPaths: await removeUnattached(supabase, paths) };
}
