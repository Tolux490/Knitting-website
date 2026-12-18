"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { productTypeFilterLabel, type ProductType, type PublicProduct } from "@/lib/types";
import { ProductTag } from "./ProductTag";
import styles from "./ProductTag.module.css";

type Filter = "all" | ProductType;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Wszystko" },
  { value: "hat", label: productTypeFilterLabel.hat },
  { value: "scarf", label: productTypeFilterLabel.scarf },
  { value: "set", label: productTypeFilterLabel.set },
];

const EASE = [0.22, 1, 0.36, 1] as const;

/** "1 rzecz", "0 rzeczy", "3 rzeczy", "5 rzeczy" (Polish uses one plural form here). */
function countLabel(n: number) {
  return n === 1 ? "1 rzecz" : `${n} rzeczy`;
}

/**
 * Filterable grid of paper tags. Filtering is client-only (no reload):
 * cards slide into place with layout animation, the hand-drawn underline
 * travels to the active filter.
 */
export function ProductGrid({ products }: { products: PublicProduct[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const reduce = useReducedMotion();
  // Tags swing once when first seen, never again after a filter change.
  const [hasFiltered, setHasFiltered] = useState(false);

  const counts: Record<Filter, number> = { all: products.length, hat: 0, scarf: 0, set: 0 };
  for (const p of products) counts[p.type] += 1;

  const visible = filter === "all" ? products : products.filter((p) => p.type === filter);

  return (
    <LayoutGroup id="product-grid">
      <div className="-mx-[var(--gutter)] mt-6 overflow-x-auto px-[var(--gutter)] py-1.5 lg:mt-8">
        <div
          role="group"
          aria-label="Pokaż rodzaj"
          className={`${styles.filterRow} flex w-max min-w-full gap-1 sm:gap-2`}
        >
          {FILTERS.map((f) => {
            const active = f.value === filter;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFilter(f.value);
                  setHasFiltered(true);
                }}
                className={`relative inline-flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 pb-1 text-[1.0625rem] transition-colors duration-150 sm:px-4 ${
                  active ? "font-semibold text-ink" : "text-ink-soft hover:text-sea-deep"
                }`}
              >
                {f.label}
                <span className="tabular text-[0.8125rem] font-medium text-ink-soft" aria-hidden="true">
                  {counts[f.value]}
                </span>
                <span className="sr-only">{`, ${countLabel(counts[f.value])}`}</span>
                {active ? (
                  <motion.span
                    layoutId="filter-underline"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 bottom-1.5 block h-[9px]"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                  >
                    <svg viewBox="0 0 100 9" preserveAspectRatio="none" className="h-full w-full overflow-visible">
                      <path
                        d="M2 5.6 C 16 3.4, 30 3.1, 45 4.4 C 60 5.6, 76 5.4, 98 3.2"
                        fill="none"
                        stroke="var(--sea-deep)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                      <path
                        d="M8 7.4 C 30 6.2, 58 6.6, 84 5.9"
                        fill="none"
                        stroke="var(--sea-deep)"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        opacity="0.55"
                      />
                    </svg>
                  </motion.span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {`Pokazuję: ${countLabel(visible.length)}`}
      </p>

      {visible.length === 0 ? (
        <EmptyState />
      ) : (
        <ul
          className="mt-4 grid list-none grid-cols-1 gap-x-[var(--grid-gap)] gap-y-[var(--grid-gap)] p-0 sm:grid-cols-2 lg:mt-6 lg:grid-cols-3"
        >
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((product, i) => {
              const swing = !reduce && !hasFiltered;
              return (
                <motion.li
                  key={product.id}
                  layout={reduce ? false : "position"}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: reduce ? 0 : 0.18 } }}
                  transition={{ duration: reduce ? 0 : 0.36, ease: EASE, layout: { duration: 0.42, ease: EASE } }}
                  className="flex pt-[76px]"
                >
                  <motion.div
                    className="flex w-full flex-col"
                    style={{ transformOrigin: "50% 30px" }}
                    initial={swing ? { rotate: 1.5 } : false}
                    whileInView={swing ? { rotate: [1.5, -1.1, 0.55, -0.2, 0] } : { rotate: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 1.5, ease: "easeOut", delay: (i % 3) * 0.09 }}
                  >
                    <ProductTag product={product} index={i} />
                  </motion.div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </LayoutGroup>
  );
}

function EmptyState() {
  return (
    <div className="mt-10 flex flex-col items-center gap-4 py-10 text-center">
      <YarnBallArt size={72} color="var(--mist)" outline="var(--bark)" strand="var(--sea)" />
      <p className="t-hand">Na razie pusto.</p>
      <p className="max-w-[34ch] text-ink-soft">Mama właśnie dzierga kolejne rzeczy.</p>
    </div>
  );
}
