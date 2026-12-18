"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import type { ProductImage } from "@/lib/types";
import styles from "./ProductTag.module.css";

const noopSubscribe = () => () => {};
const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Photo gallery for one product (max 3 photos). Modal dialog: focus trap,
 * Escape / backdrop closes, ←/→ and on-screen buttons, swipe on touch,
 * body scroll lock, focus returns to the photo button that opened it.
 */
export function Lightbox({
  open,
  onClose,
  name,
  images,
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  images: ProductImage[];
  returnFocusRef: React.RefObject<HTMLElement | null>;
}) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence onExitComplete={() => returnFocusRef.current?.focus({ preventScroll: true })}>
      {open ? <LightboxDialog key="lightbox" onClose={onClose} name={name} images={images} /> : null}
    </AnimatePresence>,
    document.body,
  );
}

function LightboxDialog({ onClose, name, images }: { onClose: () => void; name: string; images: ProductImage[] }) {
  const reduce = useReducedMotion();
  const slides: (ProductImage | null)[] = images.length > 0 ? images.slice(0, 3) : [null];
  const count = slides.length;
  const [[index, dir], setState] = useState<[number, number]>([0, 0]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);

  const go = useCallback(
    (step: number) => {
      if (count < 2) return;
      setState(([i]) => [(i + step + count) % count, step]);
    },
    [count],
  );

  // Body scroll lock (compensates the scrollbar so the page does not jump).
  useEffect(() => {
    const html = document.documentElement;
    const gap = window.innerWidth - html.clientWidth;
    const prev = { overflow: html.style.overflow, pad: html.style.paddingRight };
    html.style.overflow = "hidden";
    if (gap > 0) html.style.paddingRight = `${gap}px`;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev.overflow;
      html.style.paddingRight = prev.pad;
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "Tab") {
      const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!nodes || nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
  };

  const current = slides[index];
  const slideX = reduce ? 0 : 36;

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Zdjęcia: ${name}`}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Backdrop: ink at high opacity, tinted, never pure black */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: "color-mix(in srgb, var(--ink) 93%, transparent)" }}
        onClick={onClose}
      />

      <motion.div
        className="relative flex w-full min-w-0 flex-col items-center"
        style={{ maxWidth: "min(640px, calc((100svh - 190px) * 0.8))" }}
        initial={reduce ? false : { scale: 0.94, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={reduce ? undefined : { scale: 0.96, y: 6 }}
        transition={{ duration: reduce ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-3 flex w-full items-center justify-between gap-4">
          <p className="t-h3 min-w-0 truncate text-paper">{name}</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className={`flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-[3px] border-[1.5px] border-paper/70 px-3 text-paper transition-colors hover:bg-paper/10 ${styles.onInk}`}
          >
            <span aria-hidden="true" className="hidden sm:inline">
              Zamknij
            </span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M3.4 3.2 C 7 7, 11 10.6, 14.8 14.6 M14.6 3.4 C 10.8 7.2, 7.2 10.8, 3.2 14.8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div
          className="relative w-full touch-pan-y overflow-hidden bg-ink-soft select-none"
          style={{ aspectRatio: "4 / 5" }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={index}
              custom={dir}
              className="absolute inset-0"
              variants={{
                enter: (d: number) => ({ x: d * slideX, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: -d * slideX, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {current?.url ? (
                <Image
                  src={current.url}
                  alt={current.alt}
                  fill
                  sizes="(min-width: 768px) 640px, 92vw"
                  className="object-contain"
                  draggable={false}
                />
              ) : (
                <PlaceholderImage
                  src={null}
                  alt={current?.alt ?? name}
                  ratio="4 / 5"
                  shot="F3"
                  label={index === 0 ? "zdjęcie produktu, płasko na lnie" : `zdjęcie ${index + 1}, zbliżenie oczek`}
                  tone="mist"
                  className="h-full w-full"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 ? (
          <div className="mt-3 flex w-full items-center justify-between gap-4">
            <NavButton label="Poprzednie zdjęcie" onClick={() => go(-1)} direction={-1} />
            <p className="tabular text-paper" aria-hidden="true">
              {index + 1} / {count}
            </p>
            <NavButton label="Następne zdjęcie" onClick={() => go(1)} direction={1} />
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {`Zdjęcie ${index + 1} z ${count}`}
        </p>
      </motion.div>
    </motion.div>
  );
}

function NavButton({ label, onClick, direction }: { label: string; onClick: () => void; direction: 1 | -1 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-paper/70 text-paper transition-colors hover:bg-paper/10 ${styles.onInk}`}
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        style={direction === -1 ? { transform: "scaleX(-1)" } : undefined}
      >
        <path
          d="M3.5 10.3 C 8 10, 12 9.8, 16 10.1 M11.6 5.2 C 13 7, 14.6 8.6, 16.2 10.1 C 14.6 11.6, 13 13.2, 11.8 15"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
