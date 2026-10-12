"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Briefcase, Home, MailCheck, Search } from "lucide-react";
import { signUp, type AuthFormState } from "@/app/actions/auth";
import { PasswordInput } from "@/components/auth/password-input";
import { Field, FormAlert, a11y, inputClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { cn } from "@/lib/utils";

const INTENTS = [
  { value: "CLIENTE", icon: Search, title: "Busco", text: "Comprar o alquilar" },
  { value: "PROPIETARIO", icon: Home, title: "Vendo", text: "Soy dueño directo" },
  { value: "AGENTE", icon: Briefcase, title: "Soy agente", text: "Corredor o inmobiliaria" },
] as const;

export function SignUpForm({ next }: { next?: string }) {
  const [state, action] = useActionState<AuthFormState, FormData>(signUp, {});
  const [intent, setIntent] = useState<string>(state.values?.intent ?? "CLIENTE");
  const e = state.errors ?? {};

  if (state.ok) {
    return (
      <div className="rounded-3xl border border-border bg-white p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-orange-soft">
          <MailCheck className="size-7 text-brand-orange" />
        </span>
        <h2 className="mt-5 font-display text-xl font-bold">Revisa tu correo</h2>
        <p className="mt-2 text-sm text-muted-foreground">{state.message}</p>
        <p className="mt-4 text-xs text-muted-foreground">¿No llegó? Revisa la carpeta de spam o promociones.</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <FormAlert>{state.message}</FormAlert>}
      <input type="hidden" name="next" value={next ?? ""} />

      <div role="radiogroup" aria-label="¿Qué quieres hacer en Spropio?" className="grid grid-cols-3 gap-2">
        {INTENTS.map(({ value, icon: Icon, title, text }) => (
          <label
            key={value}
            className={cn(
              "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border p-3 text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-orange/40",
              intent === value ? "border-brand-orange bg-brand-orange-soft" : "border-border bg-white hover:border-foreground/30",
            )}
          >
            <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} className="sr-only" />
            <Icon className={cn("size-5", intent === value ? "text-brand-orange" : "text-muted-foreground")} />
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-[11px] leading-tight text-muted-foreground">{text}</span>
          </label>
        ))}
      </div>

      <Field id="fullName" label="Nombre y apellido" error={e.fullName}>
        <input {...a11y("fullName", e.fullName)} autoComplete="name" defaultValue={state.values?.fullName} className={inputClass} required />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="email" label="Correo electrónico" error={e.email}>
          <input {...a11y("email", e.email)} type="email" autoComplete="email" defaultValue={state.values?.email} className={inputClass} required />
        </Field>
        <Field id="phone" label="Celular" error={e.phone}>
          <input {...a11y("phone", e.phone)} type="tel" inputMode="tel" autoComplete="tel" placeholder="0991234567" defaultValue={state.values?.phone} className={inputClass} required />
        </Field>
      </div>
      <Field id="password" label="Contraseña" error={e.password} hint="Mínimo 8 caracteres, con letras y números.">
        <PasswordInput {...a11y("password", e.password)} autoComplete="new-password" required />
      </Field>

      <div className="space-y-3 text-sm">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="terms" className="mt-0.5 size-4 accent-brand-orange" aria-invalid={e.terms ? true : undefined} />
          <span className="text-foreground/85">
            Acepto los <Link href="/terminos" className="font-medium text-brand-orange hover:underline">términos y condiciones</Link> y la{" "}
            <Link href="/privacidad" className="font-medium text-brand-orange hover:underline">política de privacidad</Link> (LOPDP).
          </span>
        </label>
        {e.terms && <p className="text-xs font-medium text-destructive">{e.terms}</p>}
        <label className="flex items-start gap-3">
          <input type="checkbox" name="marketing" className="mt-0.5 size-4 accent-brand-orange" />
          <span className="text-muted-foreground">Quiero recibir novedades y oportunidades por correo o WhatsApp.</span>
        </label>
      </div>

      <SubmitButton className="w-full" pendingText="Creando cuenta…">
        Crear cuenta
      </SubmitButton>
    </form>
  );
}
