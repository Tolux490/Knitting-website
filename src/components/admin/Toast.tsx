"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

export type ToastData = { id: number; message: string; tone: "ok" | "error" };

/** Small hook: show(message) → slides in, hides itself after a few seconds. */
export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null);
  const counter = useRef(0);
  const show = useCallback((message: string, tone: ToastData["tone"] = "ok") => {
    counter.current += 1;
    setToast({ id: counter.current, message, tone });
  }, []);
  const hide = useCallback(() => setToast(null), []);
  return { toast, show, hide };
}

/** Bottom toast. role=status so screen readers read it without stealing focus. */
export function Toast({ toast, onHide }: { toast: ToastData | null; onHide: () => void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onHide, toast.tone === "error" ? 7000 : 4500);
    return () => clearTimeout(t);
  }, [toast, onHide]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto flex w-full max-w-[600px] items-start gap-3 rounded-[4px] px-5 py-4 text-[1.125rem] leading-snug shadow-sea-md ${
              toast.tone === "error" ? "bg-bark-deep text-paper" : "bg-ink text-paper"
            }`}
          >
            <span aria-hidden="true" className="mt-0.5 font-bold">
              {toast.tone === "error" ? "!" : "✓"}
            </span>
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={onHide}
              className="-my-2 -mr-2 min-h-[44px] min-w-[44px] rounded-[3px] text-[1.125rem] font-semibold underline underline-offset-4"
            >
              OK
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
