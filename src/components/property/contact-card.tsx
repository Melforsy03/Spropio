"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { BadgeCheck, CheckCircle2, Loader2, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/brand/social-icons";
import { submitLead, type LeadFormState } from "@/app/actions/leads";
import { useSessionUser } from "@/components/layout/use-session";
import { whatsappLink } from "@/lib/contact";
import { cn } from "@/lib/utils";

export type ContactCardProps = {
  propertyId?: string;
  projectId?: string;
  unitId?: string;
  publisher: { name: string; logoUrl?: string | null; verified: boolean; subtitle: string; href?: string };
  whatsapp?: string | null;
  phone?: string | null;
  whatsappMessage: string;
  defaultMessage: string;
  className?: string;
};

export function track(propertyId: string | undefined, event: "view" | "whatsapp" | "phone") {
  if (!propertyId) return;
  const body = JSON.stringify({ propertyId, event });
  if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
  else fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
}

const inputClass =
  "h-11 w-full rounded-xl border border-input bg-white px-3 text-sm outline-none transition focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20";

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-destructive">{msg}</p> : null;
}

export function ContactCard(props: ContactCardProps) {
  const { publisher, propertyId, projectId, unitId } = props;
  const [state, action, pending] = useActionState<LeadFormState, FormData>(submitLead, { ok: false });
  const [showPhone, setShowPhone] = useState(false);
  // Con sesión iniciada, nombre y correo se completan solos.
  const session = useSessionUser();
  const e = state.errors ?? {};
  const v = state.values;

  return (
    <div className={cn("rounded-3xl border border-border bg-white p-6 shadow-sm", props.className)}>
      <div className="flex items-center gap-3">
        <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-black font-display text-lg font-bold text-white">
          {publisher.logoUrl ? <Image src={publisher.logoUrl} alt="" fill sizes="48px" className="object-cover" /> : publisher.name.charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate font-semibold">
            {publisher.name}
            {publisher.verified && <BadgeCheck className="size-4 shrink-0 text-brand-orange" aria-label="Anunciante verificado" />}
          </p>
          <p className="text-xs text-muted-foreground">
            {publisher.subtitle}
            {publisher.href && (
              <>
                {" · "}
                <Link href={publisher.href} className="font-medium text-brand-orange hover:underline">
                  Ver sus avisos
                </Link>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <a
          href={whatsappLink(props.whatsapp, props.whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track(propertyId, "whatsapp")}
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-semibold text-white transition hover:brightness-95"
        >
          <WhatsAppIcon className="size-5" />
          WhatsApp
        </a>
        {props.phone ? (
          showPhone ? (
            <a href={`tel:${props.phone}`} className="flex h-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold">
              <Phone className="size-4" />
              {props.phone}
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowPhone(true);
                track(propertyId, "phone");
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold hover:border-foreground/30"
            >
              <Phone className="size-4" />
              Ver teléfono
            </button>
          )
        ) : (
          <a href="#contacto" className="flex h-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold hover:border-foreground/30">
            Escribir
          </a>
        )}
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />o envía un mensaje<span className="h-px flex-1 bg-border" />
      </div>

      {state.ok ? (
        <div className="flex flex-col items-center rounded-2xl bg-brand-orange-soft px-4 py-8 text-center">
          <CheckCircle2 className="size-10 text-brand-orange" />
          <p className="mt-3 font-semibold">{state.message}</p>
        </div>
      ) : (
        <form action={action} id="contacto" className="space-y-3" noValidate>
          <input type="hidden" name="propertyId" value={propertyId ?? ""} />
          <input type="hidden" name="projectId" value={projectId ?? ""} />
          <input type="hidden" name="unitId" value={unitId ?? ""} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

          <div>
            <input key={`n-${session?.email}`} name="name" defaultValue={v?.name ?? session?.fullName} placeholder="Nombre y apellido" autoComplete="name" className={inputClass} aria-invalid={!!e.name} />
            <FieldError msg={e.name} />
          </div>
          <div>
            <input key={`e-${session?.email}`} name="email" type="email" defaultValue={v?.email ?? session?.email} placeholder="Correo electrónico" autoComplete="email" className={inputClass} aria-invalid={!!e.email} />
            <FieldError msg={e.email} />
          </div>
          <div>
            <input name="phone" type="tel" defaultValue={v?.phone} placeholder="Celular (ej.: 0991234567)" autoComplete="tel" className={inputClass} aria-invalid={!!e.phone} />
            <FieldError msg={e.phone} />
          </div>
          <textarea
            name="message"
            rows={3}
            defaultValue={v?.message ?? props.defaultMessage}
            className={cn(inputClass, "h-auto resize-none py-2.5")}
            aria-label="Mensaje"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="wantsVisit" className="size-4 accent-[var(--color-brand-orange)]" />
            Quiero agendar una visita
          </label>
          <label className="flex items-start gap-2 text-xs text-muted-foreground">
            <input type="checkbox" name="consent" className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand-orange)]" />
            <span>
              Acepto la{" "}
              <a href="/privacidad" target="_blank" className="underline hover:text-brand-orange">
                política de privacidad
              </a>{" "}
              y que mis datos se compartan con el anunciante para responder mi consulta (LOPDP).
            </span>
          </label>
          <FieldError msg={e.consent} />
          {state.message && !state.ok && <p className="text-sm text-destructive">{state.message}</p>}

          <button
            type="submit"
            disabled={pending}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-orange font-semibold text-white transition hover:bg-brand-orange-hover disabled:opacity-70"
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            Contactar
          </button>
        </form>
      )}
    </div>
  );
}
