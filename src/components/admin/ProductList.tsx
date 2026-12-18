"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { deleteProductAction, quickStatusAction, type QuickAction } from "@/app/admin/_actions/products";
import { formatPrice } from "@/lib/format";
import { adminStatusLabel, productTypeLabel, type ProductStatus } from "@/lib/types";
import type { AdminProduct } from "@/lib/admin/data";
import { ConfirmDialog } from "./ConfirmDialog";
import { Toast, useToast } from "./Toast";
import { ThumbPlaceholder } from "./ui";

/** The rows of "Twoje rzeczy". Mutations go through server actions only. */
export function ProductList({ products, initialMessage }: { products: AdminProduct[]; initialMessage?: string | null }) {
  const { toast, show, hide } = useToast();

  useEffect(() => {
    if (initialMessage) show(initialMessage);
  }, [initialMessage, show]);

  return (
    <>
      <ul className="space-y-5" aria-label="Twoje rzeczy">
        {products.map((p) => (
          <ProductRow key={p.id} product={p} onMessage={show} />
        ))}
      </ul>
      <Toast toast={toast} onHide={hide} />
    </>
  );
}

const nextStatus: Record<QuickAction, (p: AdminProduct, current: ProductStatus) => ProductStatus> = {
  sold: () => "sold",
  restore: () => "available",
  hide: () => "hidden",
  show: (p) => (p.statusBeforeHidden && p.statusBeforeHidden !== "hidden" ? p.statusBeforeHidden : "available"),
};

function ProductRow({ product, onMessage }: { product: AdminProduct; onMessage: (m: string, tone?: "ok" | "error") => void }) {
  const [pending, startTransition] = useTransition();
  const [status, setOptimisticStatus] = useOptimistic(product.status);
  const [deleted, setDeleted] = useOptimistic(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const run = (action: QuickAction) => {
    startTransition(async () => {
      setOptimisticStatus(nextStatus[action](product, status));
      const result = await quickStatusAction(product.id, action);
      onMessage(result.message, result.ok ? "ok" : "error");
    });
  };

  const remove = () => {
    setConfirmOpen(false);
    startTransition(async () => {
      setDeleted(true);
      const result = await deleteProductAction(product.id);
      onMessage(result.ok ? `Usunięte: ${product.name}.` : result.message, result.ok ? "ok" : "error");
    });
  };

  if (deleted) return null;

  const thumb = product.images[0]?.url ?? null;
  const isSold = status === "sold";
  const isHidden = status === "hidden";
  const headingId = `p-${product.id}`;

  return (
    <li
      aria-labelledby={headingId}
      aria-busy={pending || undefined}
      className={`rounded-[4px] border border-kraft-line bg-kraft p-4 shadow-warm-sm transition-opacity sm:p-5 ${pending ? "opacity-80" : ""}`}
    >
      <div className="flex gap-4">
        {thumb ? (
          // Plain <img>: tiny admin thumbnail straight from the public bucket.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt=""
            width={88}
            height={110}
            loading="lazy"
            decoding="async"
            className={`h-[110px] w-[88px] shrink-0 rounded-[2px] bg-kraft-deep object-cover ${isSold || isHidden ? "opacity-60" : ""}`}
          />
        ) : (
          <ThumbPlaceholder className="h-[110px] w-[88px] shrink-0 rounded-[2px]" />
        )}
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="font-serif text-[1.3125rem] leading-snug font-semibold break-words">
            {product.name}
          </h2>
          <p className="tabular mt-1 text-[1.125rem] text-ink-soft">
            {productTypeLabel[product.type]} · {formatPrice(product.priceGrosze)}
          </p>
          <p className="t-hand mt-1.5 text-[1.3125rem]!">
            <span className="sr-only">Stan: </span>
            {adminStatusLabel[status]}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {isSold ? (
          <button type="button" disabled={pending} onClick={() => run("restore")} className="btn btn-primary btn-block min-h-[60px]! text-[1.1875rem]!">
            Przywróć
            <span className="sr-only">: {product.name} znowu na sprzedaż</span>
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => run("sold")} className="btn btn-primary btn-block min-h-[60px]! text-[1.1875rem]!">
            Sprzedane
            <span className="sr-only">: oznacz {product.name} jako sprzedane</span>
          </button>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Link href={`/admin/produkt/${product.id}`} className="btn btn-secondary min-h-[56px]! bg-paper! text-[1.125rem]!">
            Edytuj
            <span className="sr-only"> {product.name}</span>
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(isHidden ? "show" : "hide")}
            className="btn btn-secondary min-h-[56px]! bg-paper! text-[1.125rem]!"
          >
            {isHidden ? "Pokaż" : "Ukryj"}
            <span className="sr-only"> {product.name}</span>
          </button>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmOpen(true)}
            className="min-h-[48px] rounded-[3px] px-3 text-[1.125rem] text-bark-deep underline underline-offset-4 hover:bg-kraft-deep"
          >
            Usuń
            <span className="sr-only"> {product.name}</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Na pewno usunąć?"
        body={`„${product.name}” zniknie razem ze zdjęciami. Tego nie da się cofnąć.`}
        confirmLabel="Tak, usuń"
        cancelLabel="Nie, zostaw"
        onConfirm={remove}
        onCancel={() => setConfirmOpen(false)}
      />
    </li>
  );
}
