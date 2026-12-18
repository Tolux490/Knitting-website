"use client";

import { useState } from "react";
import { inputClass } from "./ui";

/** Password field with a big, labelled "Pokaż / Ukryj" toggle. */
export function PasswordInput({
  id,
  name,
  autoComplete,
  invalid,
  describedBy,
  required = true,
  value,
  onChange,
}: {
  id: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  /** Optional controlled value (keeps the text after a failed try). */
  value?: string;
  onChange?: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required={required}
        maxLength={200}
        {...(onChange ? { value: value ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value) } : {})}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={`${inputClass} pr-[6.5rem]`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-controls={id}
        className="absolute top-1/2 right-1.5 min-h-[48px] min-w-[5.5rem] -translate-y-1/2 rounded-[3px] px-3 text-[1.125rem] font-semibold text-sea-deep underline underline-offset-4 hover:bg-kraft"
      >
        {visible ? "Ukryj" : "Pokaż"}
        <span className="sr-only"> hasło</span>
      </button>
    </div>
  );
}
