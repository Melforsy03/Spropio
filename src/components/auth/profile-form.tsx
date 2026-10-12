"use client";

import { useActionState, useTransition } from "react";
import { updateProfile, type ProfileFormState } from "@/app/actions/account";
import { Field, FormAlert, a11y, inputClass } from "@/components/forms/field";

export function ProfileForm({ profile }: { profile: { fullName: string | null; phone: string | null; email: string; marketingConsent: boolean } }) {
  const [state, dispatch] = useActionState<ProfileFormState, FormData>(updateProfile, {});
  const [pending, startTransition] = useTransition();
  const e = state.errors ?? {};
  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => dispatch(fd));
      }}
      className="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="fullName" label="Nombre y apellido" error={e.fullName}>
          <input {...a11y("fullName", e.fullName)} defaultValue={profile.fullName ?? ""} autoComplete="name" className={inputClass} />
        </Field>
        <Field id="phone" label="Celular / WhatsApp" error={e.phone}>
          <input {...a11y("phone", e.phone)} defaultValue={profile.phone ?? ""} type="tel" autoComplete="tel" className={inputClass} />
        </Field>
      </div>
      <Field id="email" label="Correo" hint="Para cambiar el correo escríbenos a soporte.">
        <input id="email" value={profile.email} disabled className={inputClass} />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="marketingConsent" defaultChecked={profile.marketingConsent} className="mt-0.5 size-4 accent-brand-orange" />
        <span className="text-muted-foreground">Quiero recibir novedades y oportunidades por correo o WhatsApp.</span>
      </label>
      {state.message && <FormAlert tone={state.ok ? "success" : "error"}>{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className="inline-flex h-11 items-center rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
