"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { requestResetAction, setNewPasswordAction, type FormState } from "@/app/admin/_actions/auth";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/schemas";
import { PasswordInput } from "./PasswordInput";
import { FieldError, Notice, bigButton, inputClass } from "./ui";
import { useShake } from "./useShake";

const initial: FormState = { attempt: 0, error: null };

export function RequestResetForm({ expired }: { expired: boolean }) {
  const [state, formAction, pending] = useActionState(requestResetAction, initial);
  const [email, setEmail] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const emailError = state.fieldErrors?.email;
  useShake(formRef, emailError || state.error ? state.attempt : 0);

  if (state.done) {
    return (
      <div className="space-y-6">
        <Notice tone="ok" role="status">
          Jeśli ten adres jest w panelu, za chwilę przyjdzie e-mail z linkiem do nowego hasła. Sprawdź też folder
          „Spam”.
        </Notice>
        <Link href="/admin/logowanie" className={`${bigButton} btn-secondary btn-block`}>
          Wróć do logowania
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-6" noValidate>
      {expired ? <Notice>Ten link już wygasł albo był użyty. Wpisz e-mail, a wyślemy nowy.</Notice> : null}
      {state.error ? (
        <Notice tone="error" role="alert">
          {state.error}
        </Notice>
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
          spellCheck={false}
          required
          maxLength={320}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "email-error" : undefined}
          className={inputClass}
        />
        {emailError ? <FieldError id="email-error">{emailError}</FieldError> : null}
      </div>
      <button type="submit" disabled={pending} className={`${bigButton} btn-primary btn-block`}>
        {pending ? "Wysyłam…" : "Wyślij link"}
      </button>
      <p className="text-center">
        <Link href="/admin/logowanie" className="text-link inline-flex min-h-[48px] items-center text-[1.125rem]">
          Wróć do logowania
        </Link>
      </p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, formAction, pending] = useActionState(setNewPasswordAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const pwError = state.fieldErrors?.password;
  const repeatError = state.fieldErrors?.repeat;
  useShake(formRef, pwError || repeatError || state.error ? state.attempt : 0);

  return (
    <form ref={formRef} action={formAction} className="space-y-6" noValidate>
      {state.error ? (
        <Notice tone="error" role="alert">
          {state.error}{" "}
          {state.error.includes("wygasł") ? (
            <Link href="/admin/przypomnij-haslo" className="text-link">
              Poproś o nowy link
            </Link>
          ) : null}
        </Notice>
      ) : null}
      <div>
        <label htmlFor="password" className="mb-2 block text-[1.125rem] font-semibold">
          Nowe hasło
        </label>
        <p id="password-hint" className="mb-2 text-[1.125rem] text-ink-soft">
          Przynajmniej {MIN_PASSWORD_LENGTH} znaków. Najłatwiej: kilka słów razem, np. „czapka-z-pomponem-zima”.
        </p>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          invalid={Boolean(pwError)}
          describedBy={pwError ? "password-hint password-error" : "password-hint"}
        />
        {pwError ? <FieldError id="password-error">{pwError}</FieldError> : null}
      </div>
      <div>
        <label htmlFor="repeat" className="mb-2 block text-[1.125rem] font-semibold">
          Wpisz nowe hasło jeszcze raz
        </label>
        <PasswordInput
          id="repeat"
          name="repeat"
          autoComplete="new-password"
          value={repeat}
          onChange={setRepeat}
          invalid={Boolean(repeatError)}
          describedBy={repeatError ? "repeat-error" : undefined}
        />
        {repeatError ? <FieldError id="repeat-error">{repeatError}</FieldError> : null}
      </div>
      <button type="submit" disabled={pending} className={`${bigButton} btn-primary btn-block`}>
        {pending ? "Zapisuję…" : "Zapisz nowe hasło"}
      </button>
    </form>
  );
}
