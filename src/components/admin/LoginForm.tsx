"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { signInAction, type FormState } from "@/app/admin/_actions/auth";
import { PasswordInput } from "./PasswordInput";
import { Notice, bigButton, inputClass } from "./ui";
import { useShake } from "./useShake";

const initial: FormState = { attempt: 0, error: null };

export function LoginForm({ next, notice }: { next: string; notice: string | null }) {
  const [state, formAction, pending] = useActionState(signInAction, initial);
  // Controlled, so the e-mail stays after a failed try (React resets uncontrolled form fields).
  const [email, setEmail] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  useShake(formRef, state.error ? state.attempt : 0);

  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-6" noValidate>
      <input type="hidden" name="next" value={next} />
      {notice && !state.error ? <Notice tone="ok">{notice}</Notice> : null}
      {state.error ? (
        <div ref={errorRef} tabIndex={-1} className="outline-none">
          <Notice tone="error" role="alert" id="login-error">
            {state.error}
          </Notice>
        </div>
      ) : null}

      <div>
        <label htmlFor="email" className="mb-2 block text-[1.125rem] font-semibold">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={320}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-[1.125rem] font-semibold">
          Hasło
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          invalid={Boolean(state.error)}
          describedBy={state.error ? "login-error" : undefined}
        />
      </div>

      <button type="submit" disabled={pending} className={`${bigButton} btn-primary btn-block`}>
        {pending ? "Loguję…" : "Zaloguj się"}
      </button>

      <p className="text-center text-[1.125rem] text-ink-soft">
        Tylko dla właścicielki sklepu.
        <br />
        Klienci nie mają kont.
      </p>
      <p className="text-center">
        <Link
          href="/admin/przypomnij-haslo"
          className="text-link inline-flex min-h-[48px] items-center text-[1.125rem] font-semibold"
        >
          Nie pamiętam hasła
        </Link>
      </p>
    </form>
  );
}
