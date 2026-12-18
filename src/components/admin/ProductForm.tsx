"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { saveProductAction } from "@/app/admin/_actions/products";
import {
  LIMITS,
  MAX_PHOTOS,
  productInputSchema,
  toFieldErrors,
  vintedLinkNeedsConfirmation,
  type FieldErrors,
  type ProductField,
  type ProductInput,
} from "@/lib/admin/schemas";
import type { ProductStatus, ProductType } from "@/lib/types";
import { ACCEPT, PhotoError, discardUpload, preparePhoto, uploadPhoto } from "./photo";
import { FieldError, Notice, inputClass } from "./ui";
import { useShake } from "./useShake";

export type ProductFormInitial = {
  id: string;
  name: string;
  price: string;
  type: ProductType;
  vintedUrl: string;
  status: ProductStatus;
  yarn: string;
  size: string;
  hours: string;
  colour: string;
  description: string;
  altText: string;
  images: { path: string; url: string | null }[];
};

type Values = Omit<ProductFormInitial, "id" | "images"> & { vintedConfirmed: boolean };

type Photo = {
  key: string;
  previewUrl: string | null;
  /** Object URL we created (must be revoked). */
  ownUrl: boolean;
  status: "processing" | "uploading" | "ready" | "queued" | "error";
  progress: number;
  path?: string;
  /** Prepared (resized, metadata-free) image kept so it can be re-sent if needed. */
  blob?: Blob;
  error?: string;
  /** Already saved with this product before this edit. */
  saved: boolean;
};

const TYPE_CHIPS: { value: ProductType; label: string }[] = [
  { value: "hat", label: "Czapka" },
  { value: "scarf", label: "Szalik" },
  { value: "set", label: "Zestaw" },
];

const STATUS_CHIPS: { value: ProductStatus; label: string; hint: string }[] = [
  { value: "available", label: "Gotowe od ręki", hint: "Widać na stronie z przyciskiem „Kup na Vinted”." },
  { value: "custom", label: "Na zamówienie", hint: "Widać na stronie, klient pisze w sprawie zamówienia." },
  { value: "sold", label: "Sprzedane", hint: "Widać na stronie z pieczątką „sprzedane”." },
  { value: "hidden", label: "Ukryte", hint: "Nie widać na stronie. Widzisz to tylko Ty." },
];

const OPTIONAL_FIELDS: ProductField[] = ["yarn", "size", "hours", "colour", "description", "altText"];
const FIELD_ORDER: ProductField[] = [
  "images",
  "name",
  "price",
  "type",
  "vintedUrl",
  "vintedConfirmed",
  "status",
  ...OPTIONAL_FIELDS,
];

let photoCounter = 0;
const newKey = () => `photo-${Date.now()}-${++photoCounter}`;

export function ProductForm({ initial }: { initial?: ProductFormInitial }) {
  const reduce = useReducedMotion();
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const [values, setValues] = useState<Values>(() => ({
    name: initial?.name ?? "",
    price: initial?.price ?? "",
    type: initial?.type ?? "hat",
    vintedUrl: initial?.vintedUrl ?? "",
    // An already saved non-Vinted link was confirmed before.
    vintedConfirmed: Boolean(initial && vintedLinkNeedsConfirmation(initial.vintedUrl)),
    status: initial?.status ?? "available",
    yarn: initial?.yarn ?? "",
    size: initial?.size ?? "",
    hours: initial?.hours ?? "",
    colour: initial?.colour ?? "",
    description: initial?.description ?? "",
    altText: initial?.altText ?? "",
  }));
  const [photos, setPhotos] = useState<Photo[]>(() =>
    (initial?.images ?? []).map((im) => ({
      key: newKey(),
      previewUrl: im.url,
      ownUrl: false,
      status: "ready",
      progress: 1,
      path: im.path,
      saved: true,
    })),
  );
  const [optionalOpen, setOptionalOpen] = useState(() =>
    Boolean(initial && OPTIONAL_FIELDS.some((f) => String(initial[f as keyof ProductFormInitial] ?? "").trim() !== "")),
  );
  const [errors, setErrors] = useState<FieldErrors & { photos?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [errorRound, setErrorRound] = useState(0);
  const [saving, startSaving] = useTransition();
  useShake(formRef, errorRound);

  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  // Free memory of preview images when leaving the page.
  useEffect(
    () => () => {
      for (const p of photosRef.current) if (p.ownUrl && p.previewUrl) URL.revokeObjectURL(p.previewUrl);
    },
    [],
  );

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key as ProductField]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const patchPhoto = (key: string, patch: Partial<Photo>) =>
    setPhotos((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  async function sendPhoto(key: string, blob: Blob): Promise<string | null> {
    patchPhoto(key, { status: "uploading", progress: 0, error: undefined });
    try {
      const { path } = await uploadPhoto(blob, (f) => patchPhoto(key, { progress: f }));
      // Removed while uploading? Then throw the file away again.
      if (!photosRef.current.some((p) => p.key === key)) {
        discardUpload(path);
        return null;
      }
      patchPhoto(key, { status: "ready", progress: 1, path });
      return path;
    } catch (err) {
      patchPhoto(key, {
        status: "error",
        error: err instanceof PhotoError ? err.message : "Nie udało się wgrać zdjęcia. Spróbuj jeszcze raz.",
      });
      return null;
    }
  }

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setErrors((e) => ({ ...e, images: undefined, photos: undefined }));
    const room = MAX_PHOTOS - photosRef.current.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) {
      setErrors((e) => ({ ...e, photos: `Można dodać najwyżej ${MAX_PHOTOS} zdjęcia. Dodane są tylko pierwsze.` }));
    }
    const entries: Photo[] = chosen.map(() => ({
      key: newKey(),
      previewUrl: null,
      ownUrl: false,
      status: "processing",
      progress: 0,
      saved: false,
    }));
    setPhotos((list) => [...list, ...entries]);
    await Promise.all(
      chosen.map(async (file, i) => {
        const key = entries[i].key;
        try {
          const blob = await preparePhoto(file);
          const previewUrl = URL.createObjectURL(blob);
          patchPhoto(key, { blob, previewUrl, ownUrl: true });
          await sendPhoto(key, blob);
        } catch (err) {
          patchPhoto(key, {
            status: "error",
            error: err instanceof PhotoError ? err.message : "To nie wygląda na zdjęcie.",
          });
        }
      }),
    );
  }

  function removePhoto(key: string) {
    const photo = photosRef.current.find((p) => p.key === key);
    if (!photo) return;
    setPhotos((list) => list.filter((p) => p.key !== key));
    // Uploaded in this visit and never saved: remove the file now.
    if (!photo.saved && photo.path) discardUpload(photo.path);
    if (photo.ownUrl && photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
  }

  function makeMain(key: string) {
    setPhotos((list) => {
      const photo = list.find((p) => p.key === key);
      return photo ? [photo, ...list.filter((p) => p.key !== key)] : list;
    });
  }

  function showErrors(next: FieldErrors & { photos?: string }, message: string | null) {
    setErrors(next);
    setFormError(message);
    setErrorRound((n) => n + 1);
    if (OPTIONAL_FIELDS.some((f) => next[f])) setOptionalOpen(true);
    const first = FIELD_ORDER.find((f) => next[f as ProductField]);
    requestAnimationFrame(() => {
      const target = first
        ? (document.getElementById(`${uid}-${first}`) as HTMLElement | null)
        : (document.getElementById(`${uid}-form-error`) as HTMLElement | null);
      target?.focus();
      target?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const current = photosRef.current;
    if (current.some((p) => p.status === "processing" || p.status === "uploading")) {
      showErrors({ images: "Poczekaj chwilę, zdjęcia jeszcze się wgrywają." }, null);
      return;
    }
    if (current.some((p) => p.status === "error")) {
      showErrors({ images: "Jedno zdjęcie się nie wgrało. Usuń je albo dodaj jeszcze raz." }, null);
      return;
    }

    startSaving(async () => {
      // Photos whose file was removed after an earlier failed save: send them again.
      for (const p of photosRef.current.filter((p) => p.status === "queued" && p.blob)) {
        const path = await sendPhoto(p.key, p.blob!);
        if (!path) {
          showErrors({ images: "Jedno zdjęcie się nie wgrało. Usuń je albo dodaj jeszcze raz." }, null);
          return;
        }
      }
      const input: ProductInput = {
        ...(initial ? { id: initial.id } : {}),
        ...values,
        images: photosRef.current.filter((p) => p.path).map((p) => ({ path: p.path! })),
      };
      // Same rules as the server, for instant feedback. The server checks again.
      const check = productInputSchema.safeParse(input);
      if (!check.success) {
        showErrors(toFieldErrors(check.error), null);
        return;
      }
      try {
        // On success the server redirects to the "done" screen.
        const result = await saveProductAction(input);
        if (result.removedPaths?.length) {
          const removed = new Set(result.removedPaths);
          setPhotos((list) =>
            list.map((p) => (p.path && removed.has(p.path) ? { ...p, path: undefined, status: "queued" } : p)),
          );
        }
        showErrors(result.fieldErrors, result.formError);
      } catch (err) {
        // Redirect "errors" must bubble up to Next.
        if (isRedirect(err)) throw err;
        showErrors({}, "Nie udało się zapisać. Sprawdź internet i kliknij „Zapisz” jeszcze raz.");
      }
    });
  }

  const fieldId = (f: string) => `${uid}-${f}`;
  const errId = (f: string) => `${uid}-${f}-error`;
  const a11y = (f: ProductField, hintId?: string) => ({
    id: fieldId(f),
    "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": [hintId, errors[f] ? errId(f) : null].filter(Boolean).join(" ") || undefined,
  });

  const showVintedWarning = vintedLinkNeedsConfirmation(values.vintedUrl);
  const busyPhotos = photos.some((p) => p.status === "processing" || p.status === "uploading");
  const photoError = errors.images ?? errors.photos;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-8" aria-describedby={formError ? `${uid}-form-error` : undefined}>
      {formError ? (
        <div id={`${uid}-form-error`} tabIndex={-1} className="outline-none">
          <Notice tone="error" role="alert">
            {formError}
          </Notice>
        </div>
      ) : null}

      {/* ---------------------------------------------------------- photos */}
      <fieldset aria-describedby={photoError ? errId("images") : `${uid}-photos-hint`}>
        <legend className="mb-1 text-[1.1875rem] font-semibold">Zdjęcia</legend>
        <p id={`${uid}-photos-hint`} className="mb-3 text-[1.125rem] text-ink-soft">
          Od 1 do {MAX_PHOTOS}. Pierwsze jest główne, to widać na stronie.
        </p>

        {photos.length > 0 ? (
          <ul className="mb-4 space-y-3">
            <AnimatePresence initial={false}>
              {photos.map((p, i) => (
                <motion.li
                  key={p.key}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="flex gap-4 rounded-[4px] border border-kraft-line bg-kraft p-3"
                >
                  <div className="relative h-[125px] w-[100px] shrink-0 overflow-hidden rounded-[2px] bg-kraft-deep">
                    {p.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.previewUrl} alt={`Zdjęcie ${i + 1}`} className="size-full object-cover" />
                    ) : null}
                    {p.status === "processing" || p.status === "uploading" ? (
                      <div className="absolute inset-x-0 bottom-0 bg-paper/90 px-2 py-1.5">
                        <div className="h-1.5 overflow-hidden rounded-full bg-kraft-deep">
                          <div
                            className="h-full bg-sea-deep transition-[width] duration-200"
                            style={{ width: `${Math.round((p.status === "processing" ? 0.05 : p.progress) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ) : null}
                    {i === 0 && p.status !== "error" ? (
                      <span className="absolute top-1.5 left-1.5 rounded-[2px] bg-ink px-1.5 py-0.5 text-[0.875rem] font-semibold text-paper">
                        Główne
                      </span>
                    ) : null}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
                    <p className="text-[1.125rem]" aria-live="polite">
                      {p.status === "processing"
                        ? "Przygotowuję zdjęcie…"
                        : p.status === "uploading"
                          ? `Wgrywam… ${Math.round(p.progress * 100)}%`
                          : p.status === "queued"
                            ? "Wyślę je jeszcze raz przy zapisie."
                            : p.status === "error"
                              ? null
                              : i === 0
                                ? "Zdjęcie główne"
                                : `Zdjęcie ${i + 1}`}
                    </p>
                    {p.status === "error" && p.error ? <FieldError id={`${p.key}-err`}>{p.error}</FieldError> : null}
                    {i > 0 && p.status === "ready" ? (
                      <button
                        type="button"
                        onClick={() => makeMain(p.key)}
                        className="btn btn-secondary min-h-[48px]! bg-paper! px-3! text-[1.125rem]!"
                      >
                        Ustaw jako główne
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removePhoto(p.key)}
                      className="min-h-[48px] self-start rounded-[3px] px-2 text-[1.125rem] font-semibold text-bark-deep underline underline-offset-4 hover:bg-kraft-deep"
                    >
                      Usuń zdjęcie
                      <span className="sr-only"> {i + 1}</span>
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : null}

        {photos.length < MAX_PHOTOS ? (
          <label
            htmlFor={fieldId("images")}
            className={`relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[4px] bg-paper-deep px-4 py-6 text-center transition-colors hover:bg-kraft focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-sea-deep ${
              photoError ? "ring-2 ring-bark-deep" : ""
            }`}
          >
            <DashedBorder />
            <span aria-hidden="true" className="font-serif text-[2.25rem] leading-none text-sea-deep">
              +
            </span>
            <span className="t-hand text-[1.375rem]!">
              {photos.length === 0 ? "Dotknij, aby dodać zdjęcie" : "Dotknij, aby dodać kolejne zdjęcie"}
            </span>
            <span className="text-[1.125rem] text-ink-soft">
              {photos.length === 0 ? `Możesz wybrać od razu ${MAX_PHOTOS}.` : `Jeszcze ${MAX_PHOTOS - photos.length} z ${MAX_PHOTOS}.`}
            </span>
            <input
              id={fieldId("images")}
              type="file"
              accept={ACCEPT}
              multiple
              aria-invalid={photoError ? true : undefined}
              aria-describedby={photoError ? errId("images") : `${uid}-photos-hint`}
              className="sr-only"
              onChange={(e) => {
                void addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        ) : (
          <p className="text-[1.125rem] text-ink-soft">Masz już {MAX_PHOTOS} zdjęcia. Usuń jedno, żeby dodać inne.</p>
        )}
        {photoError ? <FieldError id={errId("images")}>{photoError}</FieldError> : null}
      </fieldset>

      {/* ------------------------------------------------------------ name */}
      <div>
        <Label htmlFor={fieldId("name")}>Nazwa</Label>
        <input
          {...a11y("name")}
          type="text"
          autoComplete="off"
          maxLength={LIMITS.name}
          placeholder="np. Czapka z pomponem, jarzębina"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          className={inputClass}
        />
        {errors.name ? <FieldError id={errId("name")}>{errors.name}</FieldError> : null}
      </div>

      {/* ----------------------------------------------------------- price */}
      <div>
        <Label htmlFor={fieldId("price")}>Cena</Label>
        <div className="relative max-w-[260px]">
          <input
            {...a11y("price")}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
            placeholder="np. 149"
            value={values.price}
            onChange={(e) => set("price", e.target.value)}
            className={`${inputClass} tabular pr-14`}
          />
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[1.1875rem] text-ink-soft">
            zł
          </span>
        </div>
        {errors.price ? <FieldError id={errId("price")}>{errors.price}</FieldError> : null}
      </div>

      {/* ------------------------------------------------------------ type */}
      <ChipGroup
        legend="Rodzaj"
        name="type"
        firstId={fieldId("type")}
        options={TYPE_CHIPS}
        value={values.type}
        onChange={(v) => set("type", v)}
        error={errors.type}
        errorId={errId("type")}
      />

      {/* ---------------------------------------------------------- vinted */}
      <div>
        <Label htmlFor={fieldId("vintedUrl")}>Link do Vinted</Label>
        <p id={`${uid}-vinted-hint`} className="mb-2 text-[1.125rem] text-ink-soft">
          Skopiuj link z aplikacji Vinted i wklej tutaj.
        </p>
        <input
          {...a11y("vintedUrl", `${uid}-vinted-hint`)}
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={2000}
          placeholder="wklej link"
          value={values.vintedUrl}
          onChange={(e) => {
            set("vintedUrl", e.target.value);
            set("vintedConfirmed", false);
          }}
          className={inputClass}
        />
        {errors.vintedUrl ? <FieldError id={errId("vintedUrl")}>{errors.vintedUrl}</FieldError> : null}
        {showVintedWarning ? (
          <div className="mt-3 rounded-[4px] border-[1.5px] border-bark/60 bg-paper-deep p-4">
            <p className="flex items-start gap-2 text-[1.125rem] font-semibold text-bark-deep">
              <span aria-hidden="true">!</span>
              Ten link nie wygląda na link do Vinted.
            </p>
            <label className="mt-3 flex min-h-[48px] cursor-pointer items-center gap-3 text-[1.125rem]">
              <input
                {...a11y("vintedConfirmed")}
                type="checkbox"
                checked={values.vintedConfirmed}
                onChange={(e) => set("vintedConfirmed", e.target.checked)}
                className="size-7 shrink-0 accent-sea-deep"
              />
              Tak, ten link jest dobry
            </label>
            {errors.vintedConfirmed ? <FieldError id={errId("vintedConfirmed")}>{errors.vintedConfirmed}</FieldError> : null}
          </div>
        ) : null}
      </div>

      {/* ---------------------------------------------------------- status */}
      <ChipGroup
        legend="Czy jest gotowe?"
        name="status"
        firstId={fieldId("status")}
        options={STATUS_CHIPS}
        value={values.status}
        onChange={(v) => set("status", v)}
        error={errors.status}
        errorId={errId("status")}
        hint={STATUS_CHIPS.find((s) => s.value === values.status)?.hint}
      />

      {/* -------------------------------------------------------- optional */}
      <div>
        <button
          type="button"
          aria-expanded={optionalOpen}
          aria-controls={`${uid}-optional`}
          onClick={() => setOptionalOpen((o) => !o)}
          className="flex min-h-[72px] w-full items-center justify-between gap-4 rounded-[4px] border-[1.5px] border-dashed border-bark/70 bg-paper-deep px-5 py-4 text-left hover:bg-kraft"
        >
          <span>
            <span className="block text-[1.125rem] font-semibold">Nieobowiązkowe: włóczka, rozmiar, ile godzin pracy, kolor, opis</span>
            <span className="t-hand mt-1 block text-[1.1875rem]!">{optionalOpen ? "Dotknij, aby zwinąć" : "Dotknij, aby dopisać"}</span>
          </span>
          <span aria-hidden="true" className="font-serif text-[1.75rem] leading-none text-sea-deep">
            {optionalOpen ? "−" : "+"}
          </span>
        </button>
        <AnimatePresence initial={false}>
          {optionalOpen ? (
            <motion.div
              id={`${uid}-optional`}
              key="optional"
              initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="space-y-6 pt-6">
                <TextField label="Włóczka" field="yarn" placeholder="np. 50% wełna merino, 50% akryl" max={LIMITS.yarn} values={values} set={set} a11y={a11y} errors={errors} errId={errId} />
                <TextField label="Rozmiar" field="size" placeholder="np. obwód głowy 54–58 cm" max={LIMITS.size} values={values} set={set} a11y={a11y} errors={errors} errId={errId} />
                <div>
                  <Label htmlFor={fieldId("hours")}>Ile godzin pracy</Label>
                  <input
                    {...a11y("hours")}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={8}
                    placeholder="np. 8 albo 2,5"
                    value={values.hours}
                    onChange={(e) => set("hours", e.target.value)}
                    className={`${inputClass} tabular max-w-[220px]`}
                  />
                  {errors.hours ? <FieldError id={errId("hours")}>{errors.hours}</FieldError> : null}
                </div>
                <TextField label="Kolor" field="colour" placeholder="np. morski" max={LIMITS.colour} values={values} set={set} a11y={a11y} errors={errors} errId={errId} />
                <div>
                  <Label htmlFor={fieldId("description")}>Opis</Label>
                  <textarea
                    {...a11y("description", `${uid}-desc-count`)}
                    rows={4}
                    maxLength={LIMITS.description}
                    placeholder="Kilka zdań od siebie, np. dla kogo, jak się nosi."
                    value={values.description}
                    onChange={(e) => set("description", e.target.value)}
                    className={`${inputClass} min-h-[140px] resize-y`}
                  />
                  <p id={`${uid}-desc-count`} className="tabular mt-1 text-right text-[1.125rem] text-ink-soft">
                    {values.description.length} / {LIMITS.description}
                  </p>
                  {errors.description ? <FieldError id={errId("description")}>{errors.description}</FieldError> : null}
                </div>
                <div>
                  <Label htmlFor={fieldId("altText")}>Opis zdjęcia dla osób niewidomych</Label>
                  <p id={`${uid}-alt-hint`} className="mb-2 text-[1.125rem] text-ink-soft">
                    Jedno zdanie: co widać na zdjęciu. Jeśli zostawisz puste, wpiszemy nazwę produktu.
                  </p>
                  <input
                    {...a11y("altText", `${uid}-alt-hint`)}
                    type="text"
                    maxLength={LIMITS.alt}
                    placeholder="np. Morska czapka z dużym pomponem na drewnianym stole"
                    value={values.altText}
                    onChange={(e) => set("altText", e.target.value)}
                    className={inputClass}
                  />
                  {errors.altText ? <FieldError id={errId("altText")}>{errors.altText}</FieldError> : null}
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* ------------------------------------------------------------ save */}
      <div className="sticky bottom-0 z-20 -mx-5 border-t border-kraft-line bg-paper/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <button
          type="submit"
          disabled={saving}
          aria-disabled={saving || busyPhotos || undefined}
          className="btn btn-primary btn-block min-h-[60px]! text-[1.25rem]! disabled:cursor-wait! disabled:opacity-80!"
        >
          {saving ? (
            <>
              <Spinner />
              Zapisuję…
            </>
          ) : busyPhotos ? (
            "Czekam na zdjęcia…"
          ) : (
            "Zapisz"
          )}
        </button>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- pieces */

function isRedirect(err: unknown): boolean {
  const digest = (err as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[1.1875rem] font-semibold">
      {children}
    </label>
  );
}

function TextField({
  label,
  field,
  placeholder,
  max,
  values,
  set,
  a11y,
  errors,
  errId,
}: {
  label: string;
  field: "yarn" | "size" | "colour";
  placeholder: string;
  max: number;
  values: Values;
  set: <K extends keyof Values>(key: K, value: Values[K]) => void;
  a11y: (f: ProductField, hintId?: string) => Record<string, unknown>;
  errors: FieldErrors;
  errId: (f: string) => string;
}) {
  const props = a11y(field);
  return (
    <div>
      <Label htmlFor={String(props.id)}>{label}</Label>
      <input
        {...props}
        type="text"
        maxLength={max}
        placeholder={placeholder}
        value={values[field]}
        onChange={(e) => set(field, e.target.value)}
        className={inputClass}
      />
      {errors[field] ? <FieldError id={errId(field)}>{errors[field]}</FieldError> : null}
    </div>
  );
}

/** Radio buttons that look like big chips (keyboard: arrows, like any radio group). */
function ChipGroup<T extends string>({
  legend,
  name,
  firstId,
  options,
  value,
  onChange,
  error,
  errorId,
  hint,
}: {
  legend: string;
  name: string;
  firstId: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  error?: string;
  errorId: string;
  hint?: string;
}) {
  const hintId = `${firstId}-hint`;
  return (
    <fieldset aria-describedby={[hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined}>
      <legend className="mb-2 text-[1.1875rem] font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => {
          const checked = o.value === value;
          // Focus target for "first error": the selected chip (or the first one).
          const id = checked ? firstId : `${firstId}-${o.value}`;
          return (
            <label
              key={o.value}
              className={`relative inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-5 text-[1.125rem] font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-sea-deep ${
                checked ? "border-ink bg-ink text-paper" : "border-ink-soft bg-paper text-ink hover:bg-kraft"
              }`}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {checked ? <span aria-hidden="true">✓</span> : null}
              {o.label}
            </label>
          );
        })}
      </div>
      {hint ? (
        <p id={hintId} className="mt-2 text-[1.125rem] text-ink-soft">
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </fieldset>
  );
}

function DashedBorder() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
      <path
        d="M0.8 1.2 C 30 0.4, 70 1.8, 99.2 0.9 C 99.7 30, 99 70, 99.3 99.1 C 70 99.7, 30 98.8, 0.7 99.4 C 1.1 70, 0.3 30, 0.8 1.2 Z"
        fill="none"
        stroke="var(--sea-deep)"
        strokeWidth="1.8"
        strokeDasharray="8 6"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 animate-spin motion-reduce:animate-none">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
