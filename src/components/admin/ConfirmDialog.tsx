"use client";

import { useEffect, useRef } from "react";

/**
 * "Na pewno usunąć?" dialog. Native <dialog>.showModal(): the rest of the
 * page becomes inert (focus stays inside), Escape cancels. Focus starts on the
 * SAFE answer ("Nie, zostaw") and returns to the button that opened it.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
      returnFocus.current?.focus?.();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      aria-describedby={body ? "confirm-body" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => {
        // Tap on the dimmed background = "Nie, zostaw"
        if (e.target === ref.current) onCancel();
      }}
      className="m-auto w-[min(92vw,460px)] rounded-[6px] border border-kraft-line bg-paper p-0 text-ink shadow-warm-md backdrop:bg-ink/45"
    >
      <div className="p-6 sm:p-7">
        <h2 id="confirm-title" className="font-serif text-[1.625rem] leading-tight font-semibold">
          {title}
        </h2>
        {body ? (
          <p id="confirm-body" className="mt-3 text-[1.125rem] text-ink-soft">
            {body}
          </p>
        ) : null}
        <div className="mt-7 flex flex-col gap-3">
          <button ref={cancelRef} type="button" onClick={onCancel} className="btn btn-primary min-h-[56px]! text-[1.125rem]!">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn min-h-[56px]! border-[1.5px]! border-bark-deep! bg-transparent! text-[1.125rem]! text-bark-deep! hover:bg-kraft!"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
