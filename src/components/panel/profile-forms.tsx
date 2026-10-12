"use client";

import { useActionState, useTransition } from "react";
import { addTeamMember, saveAgency, savePublicProfile, type FormState } from "@/app/panel/actions";
import { Field, FormAlert, a11y, inputClass, textareaClass } from "@/components/forms/field";
import { ImageUpload } from "@/components/panel/image-upload";

/** Envía sin que React 19 vacíe el formulario si hay errores. */
function useKeepForm(action: (prev: FormState, fd: FormData) => Promise<FormState>) {
  const [state, dispatch] = useActionState<FormState, FormData>(action, {});
  const [pending, start] = useTransition();
  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    start(() => dispatch(fd));
  };
  return { state, pending, onSubmit, e: state.errors ?? {} };
}

function Save({ pending, label = "Guardar" }: { pending: boolean; label?: string }) {
  return (
    <button type="submit" disabled={pending} className="inline-flex h-11 items-center rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60">
      {pending ? "Guardando…" : label}
    </button>
  );
}

export function PublicProfileForm({ userId, profile }: { userId: string; profile: { fullName: string | null; phone: string | null; whatsapp: string | null; bio: string | null; avatarUrl: string | null } }) {
  const { state, pending, onSubmit, e } = useKeepForm(savePublicProfile);
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <ImageUpload name="avatarUrl" folder={`profiles/${userId}`} defaultUrl={profile.avatarUrl} label="Foto" round />
      <Field id="fullName" label="Nombre visible" error={e.fullName}>
        <input {...a11y("fullName", e.fullName)} defaultValue={profile.fullName ?? ""} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="phone" label="Teléfono" error={e.phone}>
          <input {...a11y("phone", e.phone)} type="tel" defaultValue={profile.phone ?? ""} className={inputClass} />
        </Field>
        <Field id="whatsapp" label="WhatsApp" error={e.whatsapp} hint="Vacío = el mismo teléfono.">
          <input {...a11y("whatsapp", e.whatsapp)} type="tel" defaultValue={profile.whatsapp ?? ""} className={inputClass} />
        </Field>
      </div>
      <Field id="bio" label="Sobre ti" error={e.bio} optional hint="Zonas donde trabajas, experiencia, especialidad.">
        <textarea {...a11y("bio", e.bio)} defaultValue={profile.bio ?? ""} rows={4} maxLength={800} className={textareaClass} />
      </Field>
      {state.message && <FormAlert tone={state.ok ? "success" : "error"}>{state.message}</FormAlert>}
      <Save pending={pending} />
    </form>
  );
}

type Agency = { id: string; name: string; ruc: string; description: string | null; email: string | null; phone: string | null; whatsapp: string | null; website: string | null; address: string | null; logoUrl: string | null };

export function AgencyForm({ agency }: { agency: Agency | null }) {
  const { state, pending, onSubmit, e } = useKeepForm(saveAgency);
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {agency ? (
        <ImageUpload name="logoUrl" folder={`agencies/${agency.id}`} defaultUrl={agency.logoUrl} label="Logo" />
      ) : (
        <input type="hidden" name="logoUrl" value="" />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Nombre comercial" error={e.name}>
          <input {...a11y("name", e.name)} defaultValue={agency?.name ?? ""} className={inputClass} />
        </Field>
        <Field id="ruc" label="RUC" error={e.ruc}>
          <input {...a11y("ruc", e.ruc)} defaultValue={agency?.ruc ?? ""} inputMode="numeric" maxLength={13} className={inputClass} placeholder="1791234567001" />
        </Field>
      </div>
      <Field id="description" label="Descripción" error={e.description} optional>
        <textarea {...a11y("description", e.description)} defaultValue={agency?.description ?? ""} rows={4} className={textareaClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="phone" label="Teléfono" error={e.phone} optional>
          <input {...a11y("phone", e.phone)} type="tel" defaultValue={agency?.phone ?? ""} className={inputClass} />
        </Field>
        <Field id="whatsapp" label="WhatsApp" error={e.whatsapp} optional>
          <input {...a11y("whatsapp", e.whatsapp)} type="tel" defaultValue={agency?.whatsapp ?? ""} className={inputClass} />
        </Field>
        <Field id="email" label="Correo" error={e.email} optional>
          <input {...a11y("email", e.email)} type="email" defaultValue={agency?.email ?? ""} className={inputClass} />
        </Field>
        <Field id="website" label="Sitio web" error={e.website} optional>
          <input {...a11y("website", e.website)} type="url" defaultValue={agency?.website ?? ""} className={inputClass} placeholder="https://" />
        </Field>
      </div>
      <Field id="address" label="Dirección" error={e.address} optional>
        <input {...a11y("address", e.address)} defaultValue={agency?.address ?? ""} className={inputClass} />
      </Field>
      {!agency && <p className="text-sm text-muted-foreground">Al crearla podrás subir el logo. Tus avisos actuales pasarán a la inmobiliaria.</p>}
      {state.message && <FormAlert tone={state.ok ? "success" : "error"}>{state.message}</FormAlert>}
      <Save pending={pending} label={agency ? "Guardar" : "Crear inmobiliaria"} />
    </form>
  );
}

export function AddMemberForm() {
  const { state, pending, onSubmit, e } = useKeepForm(addTeamMember);
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-wrap items-start gap-2">
      <div className="min-w-64 flex-1">
        <label htmlFor="email" className="sr-only">
          Correo del agente
        </label>
        <input {...a11y("email", e.email)} type="email" placeholder="correo@del-agente.com" className={inputClass} />
        {e.email && <p className="mt-1 text-xs text-destructive">{e.email}</p>}
        {state.message && <p className={state.ok ? "mt-1 text-xs text-green-700" : "mt-1 text-xs text-destructive"}>{state.message}</p>}
      </div>
      <Save pending={pending} label="Agregar" />
    </form>
  );
}
