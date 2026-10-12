"use client";

import { useActionState, useTransition } from "react";
import { saveSettings, type SettingsFormState } from "@/app/admin/configuracion/actions";
import { Field, FormAlert, inputClass } from "@/components/forms/field";
import type { SiteSettings } from "@/lib/settings";

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function SettingsForm({ settings: s }: { settings: SiteSettings }) {
  const [state, dispatch] = useActionState<SettingsFormState, FormData>(saveSettings, {});
  const [pending, startTransition] = useTransition();
  const e = state.errors ?? {};
  const input = (name: string, defaultValue: string | number, props: React.ComponentProps<"input"> = {}) => (
    <input id={name} name={name} defaultValue={defaultValue} aria-invalid={e[name] ? true : undefined} className={inputClass} {...props} />
  );

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => dispatch(fd));
      }}
      className="max-w-4xl space-y-6"
      noValidate
    >
      <Card title="Contacto de Spropio" description="Se muestran en el pie de página, el botón flotante de WhatsApp y los avisos sin contacto propio.">
        <Field id="contact.whatsapp" label="WhatsApp" error={e["contact.whatsapp"]} hint="Ej.: 593991234567">
          {input("contact.whatsapp", s.contact.whatsapp, { inputMode: "numeric" })}
        </Field>
        <Field id="contact.phone" label="Teléfono visible" error={e["contact.phone"]} hint="Ej.: +593 99 123 4567">
          {input("contact.phone", s.contact.phone)}
        </Field>
        <Field id="contact.email" label="Correo" error={e["contact.email"]} className="sm:col-span-2">
          {input("contact.email", s.contact.email, { type: "email" })}
        </Field>
      </Card>

      <Card title="Redes sociales" description="Deja vacío para ocultar el ícono.">
        <Field id="social.facebook" label="Facebook" error={e["social.facebook"]}>
          {input("social.facebook", s.social.facebook, { type: "url", placeholder: "https://facebook.com/spropio" })}
        </Field>
        <Field id="social.instagram" label="Instagram" error={e["social.instagram"]}>
          {input("social.instagram", s.social.instagram, { type: "url", placeholder: "https://instagram.com/spropio" })}
        </Field>
        <Field id="social.tiktok" label="TikTok" error={e["social.tiktok"]}>
          {input("social.tiktok", s.social.tiktok, { type: "url", placeholder: "https://tiktok.com/@spropio" })}
        </Field>
      </Card>

      <Card title="Avisos">
        <Field id="listings.defaultDurationDays" label="Duración de un aviso (días)" error={e["listings.defaultDurationDays"]} hint="Fecha de vencimiento al publicar.">
          {input("listings.defaultDurationDays", s.listings.defaultDurationDays, { inputMode: "numeric" })}
        </Field>
        <label className="flex items-center gap-3 self-end rounded-xl border border-border px-4 py-3 text-sm">
          <input type="checkbox" name="listings.moderationRequired" defaultChecked={s.listings.moderationRequired} className="size-4 accent-brand-orange" />
          Revisar los avisos antes de publicarlos
        </label>
      </Card>

      <Card title="Calculadora de crédito" description="Tasas referenciales anuales que se muestran en la ficha de cada inmueble.">
        <Field id="credit.bankRate" label="Banca privada (%)" error={e["credit.bankRate"]}>
          {input("credit.bankRate", s.credit.bankRate, { inputMode: "decimal" })}
        </Field>
        <Field id="credit.biessRate" label="BIESS (%)" error={e["credit.biessRate"]}>
          {input("credit.biessRate", s.credit.biessRate, { inputMode: "decimal" })}
        </Field>
      </Card>

      {state.message && <FormAlert tone={state.ok ? "success" : "error"}>{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className="inline-flex h-12 items-center rounded-full bg-brand-orange px-8 text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar configuración"}
      </button>
    </form>
  );
}
