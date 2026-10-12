"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type AuthFormState } from "@/app/actions/auth";
import { PasswordInput } from "@/components/auth/password-input";
import { Field, FormAlert, a11y, inputClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";

export function SignInForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action] = useActionState<AuthFormState, FormData>(signIn, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      {notice && !state.message && <FormAlert tone="info">{notice}</FormAlert>}
      {state.message && <FormAlert>{state.message}</FormAlert>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field id="email" label="Correo electrónico" error={e.email}>
        <input {...a11y("email", e.email)} type="email" autoComplete="email" defaultValue={state.values?.email} className={inputClass} placeholder="tu@correo.com" required />
      </Field>
      <Field id="password" label="Contraseña" error={e.password}>
        <PasswordInput {...a11y("password", e.password)} autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href="/recuperar" className="text-sm font-medium text-brand-orange hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>
      <SubmitButton className="w-full" pendingText="Ingresando…">
        Ingresar
      </SubmitButton>
    </form>
  );
}
