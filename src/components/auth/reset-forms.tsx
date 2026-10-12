"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, updatePassword, type AuthFormState } from "@/app/actions/auth";
import { PasswordInput } from "@/components/auth/password-input";
import { Field, FormAlert, a11y, inputClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";

export function RequestResetForm() {
  const [state, action] = useActionState<AuthFormState, FormData>(requestPasswordReset, {});
  const e = state.errors ?? {};
  if (state.ok) return <FormAlert tone="success">{state.message}</FormAlert>;
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <FormAlert>{state.message}</FormAlert>}
      <Field id="email" label="Correo electrónico" error={e.email}>
        <input {...a11y("email", e.email)} type="email" autoComplete="email" defaultValue={state.values?.email} className={inputClass} required />
      </Field>
      <SubmitButton className="w-full" pendingText="Enviando…">
        Enviar enlace
      </SubmitButton>
    </form>
  );
}

export function NewPasswordForm({ redirectTo }: { redirectTo: string }) {
  const [state, action] = useActionState<AuthFormState, FormData>(updatePassword, {});
  const e = state.errors ?? {};
  if (state.ok) {
    return (
      <div className="space-y-5">
        <FormAlert tone="success">{state.message}</FormAlert>
        <Link href={redirectTo} className="inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-orange text-sm font-semibold text-white hover:bg-brand-orange-hover">
          Continuar
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <FormAlert>{state.message}</FormAlert>}
      <Field id="password" label="Nueva contraseña" error={e.password} hint="Mínimo 8 caracteres, con letras y números.">
        <PasswordInput {...a11y("password", e.password)} autoComplete="new-password" required />
      </Field>
      <Field id="confirm" label="Repite la contraseña" error={e.confirm}>
        <PasswordInput {...a11y("confirm", e.confirm)} autoComplete="new-password" required />
      </Field>
      <SubmitButton className="w-full" pendingText="Guardando…">
        Guardar contraseña
      </SubmitButton>
    </form>
  );
}
