"use client";

import dynamic from "next/dynamic";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Crosshair, Save, Trash2 } from "lucide-react";
import { saveProperty, type PropertyFormState } from "@/app/admin/propiedades/actions";
import { getCantonOptions, getLocationOptions } from "@/app/actions/locations";
import { MediaManager } from "@/components/admin/media-manager";
import { ListingReview, ListingWizard } from "@/components/panel/listing-wizard";
import { Field, FormAlert, a11y, inputClass, textareaClass } from "@/components/forms/field";
import {
  FEATURED_LEVEL,
  LAND_USE,
  LISTING_STATUS,
  LOCATION_PRECISION,
  OPERATION,
  ROAD_ACCESS,
  TITLE_STATUS,
  TOPOGRAPHY,
} from "@/lib/labels";
import type { FormCatalogs, PropertyForEdit } from "@/lib/queries/admin-properties";
import { cn } from "@/lib/utils";

const LocationPicker = dynamic(() => import("./location-picker").then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-xl bg-muted" />,
});

type Option = { id: number; name: string };
type CantonOption = Option & { latitude: number; longitude: number };
type AttrField = { key: string; label: string; type: "number" | "boolean" | "text" | "select"; options?: string[] };

export type PropertyFormProps = {
  property?: PropertyForEdit;
  catalogs: FormCatalogs;
  initialCantons: CantonOption[];
  initialParishes: Option[];
  initialSectors: Option[];
  /**
   * Panel del anunciante: asistente por pasos, sin campos de administración.
   * `action` es la server action ya ligada al id del aviso.
   */
  panel?: {
    action: (prev: PropertyFormState, form: FormData) => Promise<PropertyFormState>;
    initialStep?: number;
    maxPhotos: number;
    moderationRequired: boolean;
  };
};

// ───────────── Piezas de formulario ─────────────

function Section({ id, title, description, children }: { id?: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-border bg-white p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Check({ name, label, defaultChecked, checked, onChange }: { name: string; label: string; defaultChecked?: boolean | null; checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm transition has-[:checked]:border-brand-orange has-[:checked]:bg-brand-orange-soft">
      <input
        type="checkbox"
        name={name}
        defaultChecked={checked === undefined ? !!defaultChecked : undefined}
        checked={checked}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        className="size-4 accent-brand-orange"
      />
      {label}
    </label>
  );
}

function Select<T extends string>({ id, options, value, defaultValue, onChange, placeholder, error }: {
  id: string;
  options: Record<T, string> | { value: string | number; label: string }[];
  value?: string;
  defaultValue?: string | number | null;
  onChange?: (v: string) => void;
  placeholder?: string;
  error?: string;
}) {
  const list = Array.isArray(options) ? options : (Object.entries(options) as [string, string][]).map(([value, label]) => ({ value, label }));
  return (
    <select
      {...a11y(id, error)}
      value={value}
      defaultValue={value === undefined ? (defaultValue ?? "") : undefined}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
      className={inputClass}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {list.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const dateValue = (d?: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");

// ───────────── Formulario ─────────────

export function PropertyForm({ property: p, catalogs, initialCantons, initialParishes, initialSectors, panel }: PropertyFormProps) {
  const [state, dispatch] = useActionState<PropertyFormState, FormData>(panel?.action ?? saveProperty.bind(null, p?.id ?? null), {});
  const initialStep = panel?.initialStep ?? 0;
  // El anunciante solo ve los tipos activos en el sitio.
  const types = panel ? catalogs.types.filter((t) => t.enabled || t.id === p?.typeId) : catalogs.types;
  const [pending, startTransition] = useTransition();
  const [, startLocation] = useTransition();
  const e = state.errors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  const terrenos = catalogs.types.find((t) => t.slug === "terrenos");
  const [typeId, setTypeId] = useState(String(p?.typeId ?? terrenos?.id ?? ""));
  const type = catalogs.types.find((t) => String(t.id) === typeId);
  const isLand = type?.slug === "terrenos" || type?.slug === "quintas";
  const attrFields = ((type?.attributeSchema as { fields?: AttrField[] } | null)?.fields ?? []) as AttrField[];

  const [provinceId, setProvinceId] = useState(String(p?.provinceId ?? ""));
  const [cantonId, setCantonId] = useState(String(p?.cantonId ?? ""));
  const [cantons, setCantons] = useState(initialCantons);
  const [parishes, setParishes] = useState(initialParishes);
  const [sectors, setSectors] = useState(initialSectors);
  const [point, setPoint] = useState(p?.latitude != null && p?.longitude != null ? { lat: p.latitude, lng: p.longitude } : null);
  const [directCredit, setDirectCredit] = useState(p?.directCredit ?? false);
  const [featured, setFeatured] = useState(p?.featuredLevel ?? "NINGUNO");

  const mapCenter = useMemo(() => {
    const c = cantons.find((x) => String(x.id) === cantonId);
    if (c) return { lat: c.latitude, lng: c.longitude, zoom: 12 };
    const pr = catalogs.provinces.find((x) => String(x.id) === provinceId);
    if (pr) return { lat: pr.latitude, lng: pr.longitude, zoom: 9 };
    return { lat: -1.6, lng: -78.6, zoom: 5.6 };
  }, [cantons, cantonId, provinceId, catalogs.provinces]);

  const changeProvince = (v: string) => {
    setProvinceId(v);
    setCantonId("");
    setCantons([]);
    setParishes([]);
    setSectors([]);
    if (v) startLocation(async () => setCantons(await getCantonOptions(Number(v))));
  };
  const changeCanton = (v: string) => {
    setCantonId(v);
    setParishes([]);
    setSectors([]);
    if (v)
      startLocation(async () => {
        const o = await getLocationOptions(Number(v));
        setParishes(o.parishes);
        setSectors(o.sectors);
      });
  };

  // Tras un error, llevar el foco al primer campo inválido.
  useEffect(() => {
    if (state.errors && Object.keys(state.errors).length) {
      const el = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);

  const sTipo = (
    <Section title="Operación y tipo">
      <div className="grid gap-5 sm:grid-cols-3">
        <Field id="operation" label="Operación" error={e.operation}>
          <Select id="operation" options={OPERATION} defaultValue={p?.operation ?? "VENTA"} error={e.operation} />
        </Field>
        <Field id="typeId" label="Tipo de inmueble" error={e.typeId}>
          <Select
            id="typeId"
            value={typeId}
            onChange={setTypeId}
            options={types.map((t) => ({ value: t.id, label: t.enabled ? t.singular : `${t.singular} (oculto en el sitio)` }))}
            error={e.typeId}
          />
        </Field>
        <Field id="titleStatus" label="Situación legal" error={e.titleStatus} optional>
          <Select id="titleStatus" options={TITLE_STATUS} defaultValue={p?.titleStatus} placeholder="Sin especificar" />
        </Field>
      </div>
    </Section>
  );

  const sTexto = (
    <Section title="Título y descripción" description={panel ? "Un buen título dice qué es, cuánto mide y dónde está." : undefined}>
      <Field id="title" label="Título del aviso" error={e.title} hint="Ej.: Terreno de 500 m² con vista al mar en San Lorenzo, Manta">
        <input {...a11y("title", e.title)} defaultValue={p?.title} maxLength={120} className={inputClass} />
      </Field>
      <Field id="description" label="Descripción" error={e.description} hint={panel ? "Cuenta accesos, servicios, documentos y lo que hace especial al inmueble. No incluyas teléfonos ni enlaces." : undefined}>
        <textarea {...a11y("description", e.description)} defaultValue={p?.description} rows={8} className={textareaClass} />
      </Field>
    </Section>
  );

  const sPrecio = (
    <Section title="Precio">
      <div className="grid gap-5 sm:grid-cols-3">
        <Field id="price" label="Precio (USD)" error={e.price}>
          <input {...a11y("price", e.price)} inputMode="decimal" defaultValue={p?.price ?? ""} className={inputClass} placeholder="45000" />
        </Field>
        <Field id="hoaFee" label="Alícuota mensual" error={e.hoaFee} optional>
          <input {...a11y("hoaFee", e.hoaFee)} inputMode="decimal" defaultValue={p?.hoaFee ?? ""} className={inputClass} />
        </Field>
        <div className="flex items-end">
          <Check name="priceNegotiable" label="Precio negociable" defaultChecked={p?.priceNegotiable} />
        </div>
      </div>
      {p?.pricePerM2 != null && <p className="text-sm text-muted-foreground">Precio por m² calculado: ${p.pricePerM2.toLocaleString("es-EC")}</p>}
    </Section>
  );

  const sCaract = (
    <Section title={isLand ? "Características del terreno" : "Superficie y ambientes"}>
      {isLand ? (
        <>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="landArea" label="Superficie (m²)" error={e.landArea}>
              <input {...a11y("landArea", e.landArea)} inputMode="decimal" defaultValue={p?.landArea ?? ""} className={inputClass} />
            </Field>
            <Field id="frontage" label="Frente (m)" error={e.frontage} optional>
              <input {...a11y("frontage", e.frontage)} inputMode="decimal" defaultValue={p?.frontage ?? ""} className={inputClass} />
            </Field>
            <Field id="depth" label="Fondo (m)" error={e.depth} optional>
              <input {...a11y("depth", e.depth)} inputMode="decimal" defaultValue={p?.depth ?? ""} className={inputClass} />
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="landUse" label="Uso de suelo" optional>
              <Select id="landUse" options={LAND_USE} defaultValue={p?.landUse} placeholder="Sin especificar" />
            </Field>
            <Field id="topography" label="Topografía" optional>
              <Select id="topography" options={TOPOGRAPHY} defaultValue={p?.topography} placeholder="Sin especificar" />
            </Field>
            <Field id="roadAccess" label="Vía de acceso" optional>
              <Select id="roadAccess" options={ROAD_ACCESS} defaultValue={p?.roadAccess} placeholder="Sin especificar" />
            </Field>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="builtArea" label="Área de construcción (m²)" error={e.builtArea}>
              <input {...a11y("builtArea", e.builtArea)} inputMode="decimal" defaultValue={p?.builtArea ?? ""} className={inputClass} />
            </Field>
            <Field id="landArea" label="Área de terreno (m²)" error={e.landArea} optional>
              <input {...a11y("landArea", e.landArea)} inputMode="decimal" defaultValue={p?.landArea ?? ""} className={inputClass} />
            </Field>
            <Field id="yearBuilt" label="Año de construcción" error={e.yearBuilt} optional>
              <input {...a11y("yearBuilt", e.yearBuilt)} inputMode="numeric" defaultValue={p?.yearBuilt ?? ""} className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-5">
            {(
              [
                ["bedrooms", "Habitaciones"],
                ["bathrooms", "Baños"],
                ["halfBaths", "Medios baños"],
                ["parking", "Parqueaderos"],
                ["floors", "Pisos"],
              ] as const
            ).map(([k, label]) => (
              <Field key={k} id={k} label={label} error={e[k]}>
                <input {...a11y(k, e[k])} inputMode="numeric" defaultValue={p?.[k] ?? ""} className={inputClass} />
              </Field>
            ))}
          </div>
          <Check name="furnished" label="Amoblado" defaultChecked={p?.furnished} />
        </>
      )}

      {attrFields.length > 0 && (
        <div className="grid items-end gap-5 sm:grid-cols-2 2xl:grid-cols-4">
          {attrFields.map((f) =>
            f.type === "boolean" ? (
              <div key={f.key} className="flex items-end">
                <Check name={`attr.${f.key}`} label={f.label} defaultChecked={!!p?.attributes?.[f.key]} />
              </div>
            ) : (
              <Field key={f.key} id={`attr.${f.key}`} label={f.label} optional>
                {f.type === "select" ? (
                  <Select id={`attr.${f.key}`} options={(f.options ?? []).map((o) => ({ value: o, label: o }))} defaultValue={String(p?.attributes?.[f.key] ?? "")} placeholder="Sin especificar" />
                ) : (
                  <input id={`attr.${f.key}`} name={`attr.${f.key}`} inputMode={f.type === "number" ? "decimal" : undefined} defaultValue={String(p?.attributes?.[f.key] ?? "")} className={inputClass} />
                )}
              </Field>
            ),
          )}
        </div>
      )}
    </Section>
  );

  const sServicios = (
    <Section title="Servicios y extras">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Check name="hasWater" label="Agua potable" defaultChecked={p?.hasWater} />
        <Check name="hasElectricity" label="Luz eléctrica" defaultChecked={p?.hasElectricity} />
        <Check name="hasSewer" label="Alcantarillado" defaultChecked={p?.hasSewer} />
        <Check name="hasInternet" label="Internet" defaultChecked={p?.hasInternet} />
        <Check name="gatedCommunity" label="Urb. cerrada" defaultChecked={p?.gatedCommunity} />
        <Check name="seaView" label="Vista al mar" defaultChecked={p?.seaView} />
        <Check name="mountainView" label="Vista a montaña" defaultChecked={p?.mountainView} />
        <Check name="propertyTaxPaid" label="Predios al día" defaultChecked={p?.propertyTaxPaid} />
      </div>
      <Field id="distanceToBeach" label="Distancia a la playa (m)" error={e.distanceToBeach} optional className="sm:max-w-xs">
        <input {...a11y("distanceToBeach", e.distanceToBeach)} inputMode="numeric" defaultValue={p?.distanceToBeach ?? ""} className={inputClass} />
      </Field>
      {catalogs.amenities.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium">Amenidades</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {catalogs.amenities.map((a) => (
              <label key={a.id} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" name="amenities" value={a.id} defaultChecked={p?.amenityIds.includes(a.id)} className="size-4 accent-brand-orange" />
                {a.name}
              </label>
            ))}
          </div>
        </div>
      )}
    </Section>
  );

  const sFinanc = (
    <Section title="Financiamiento">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Check name="directCredit" label="Crédito directo" checked={directCredit} onChange={setDirectCredit} />
        <Check name="acceptsBankCredit" label="Crédito bancario" defaultChecked={p?.acceptsBankCredit} />
        <Check name="acceptsBiess" label="BIESS" defaultChecked={p?.acceptsBiess} />
        <Check name="acceptsVisVip" label="VIS / VIP" defaultChecked={p?.acceptsVisVip} />
      </div>
      {directCredit && (
        <div className="grid gap-5 rounded-xl bg-muted/50 p-4 sm:grid-cols-3">
          <Field id="minDownPaymentPct" label="Entrada mínima (%)" error={e.minDownPaymentPct}>
            <input {...a11y("minDownPaymentPct", e.minDownPaymentPct)} inputMode="decimal" defaultValue={p?.minDownPaymentPct ?? ""} className={inputClass} placeholder="20" />
          </Field>
          <Field id="maxTermMonths" label="Plazo máximo (meses)" error={e.maxTermMonths}>
            <input {...a11y("maxTermMonths", e.maxTermMonths)} inputMode="numeric" defaultValue={p?.maxTermMonths ?? ""} className={inputClass} placeholder="48" />
          </Field>
          <Field id="directCreditRate" label="Interés anual (%)" error={e.directCreditRate} hint="0 = sin intereses">
            <input {...a11y("directCreditRate", e.directCreditRate)} inputMode="decimal" defaultValue={p?.directCreditRate ?? ""} className={inputClass} placeholder="0" />
          </Field>
        </div>
      )}
    </Section>
  );

  const sUbic = (
    <Section title="Ubicación">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="provinceId" label="Provincia" error={e.provinceId}>
          <Select id="provinceId" value={provinceId} onChange={changeProvince} options={catalogs.provinces.map((x) => ({ value: x.id, label: x.name }))} placeholder="Elige la provincia" error={e.provinceId} />
        </Field>
        <Field id="cantonId" label="Cantón" error={e.cantonId}>
          <Select id="cantonId" value={cantonId} onChange={changeCanton} options={cantons.map((x) => ({ value: x.id, label: x.name }))} placeholder={provinceId ? "Elige el cantón" : "Primero la provincia"} error={e.cantonId} />
        </Field>
        <Field id="parishId" label="Parroquia" error={e.parishId} optional>
          <Select key={`pa-${cantonId}-${parishes.length}`} id="parishId" defaultValue={p?.cantonId === Number(cantonId) ? p?.parishId : ""} options={parishes.map((x) => ({ value: x.id, label: x.name }))} placeholder="Sin especificar" error={e.parishId} />
        </Field>
        <Field id="sectorId" label="Sector / barrio" error={e.sectorId} optional hint={cantonId && sectors.length === 0 ? "No hay sectores cargados para este cantón." : undefined}>
          <Select key={`se-${cantonId}-${sectors.length}`} id="sectorId" defaultValue={p?.cantonId === Number(cantonId) ? p?.sectorId : ""} options={sectors.map((x) => ({ value: x.id, label: x.name }))} placeholder="Sin especificar" error={e.sectorId} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="address" label="Dirección" error={e.address} optional>
          <input {...a11y("address", e.address)} defaultValue={p?.address ?? ""} className={inputClass} />
        </Field>
        <Field id="reference" label="Referencia" error={e.reference} optional>
          <input {...a11y("reference", e.reference)} defaultValue={p?.reference ?? ""} className={inputClass} placeholder="A 200 m del redondel…" />
        </Field>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Crosshair className="size-4 text-brand-orange" /> Haz clic en el mapa para ubicar el inmueble
          </p>
          {point && (
            <button type="button" onClick={() => setPoint(null)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
              <Trash2 className="size-3.5" /> Quitar punto
            </button>
          )}
        </div>
        <LocationPicker value={point} onChange={setPoint} center={mapCenter} />
        <input type="hidden" name="latitude" value={point?.lat ?? ""} />
        <input type="hidden" name="longitude" value={point?.lng ?? ""} />
        {e.latitude && <p className="mt-1.5 text-xs font-medium text-destructive">{e.latitude}</p>}
        <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">{point ? `${point.lat}, ${point.lng}` : "Sin ubicación marcada"}</p>
      </div>
      <Field id="locationPrecision" label="Mostrar en el sitio" hint="«Aproximada» dibuja un círculo de ~400 m en vez del punto exacto.">
        <Select id="locationPrecision" options={LOCATION_PRECISION} defaultValue={p?.locationPrecision ?? "APROXIMADA"} />
      </Field>
    </Section>
  );

  const sVideo = (
    <Section title="Video y recorrido virtual">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="videoUrl" label="Video (YouTube)" error={e.videoUrl} optional>
          <input {...a11y("videoUrl", e.videoUrl)} type="url" defaultValue={p?.videoUrl ?? ""} className={inputClass} placeholder="https://youtube.com/…" />
        </Field>
        <Field id="tourUrl" label="Recorrido 360°" error={e.tourUrl} optional>
          <input {...a11y("tourUrl", e.tourUrl)} type="url" defaultValue={p?.tourUrl ?? ""} className={inputClass} />
        </Field>
      </div>
    </Section>
  );

  const sSeo = (
    <Section title="SEO" description="Opcional. Si se deja vacío se usan el título y la descripción del aviso.">
      <Field id="metaTitle" label="Título para Google" error={e.metaTitle} hint="Máximo 70 caracteres.">
        <input {...a11y("metaTitle", e.metaTitle)} defaultValue={p?.metaTitle ?? ""} maxLength={70} className={inputClass} />
      </Field>
      <Field id="metaDescription" label="Descripción para Google" error={e.metaDescription} hint="Máximo 170 caracteres.">
        <textarea {...a11y("metaDescription", e.metaDescription)} defaultValue={p?.metaDescription ?? ""} maxLength={170} rows={2} className={textareaClass} />
      </Field>
    </Section>
  );

  const photos = p ? (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <h2 className="font-semibold">Fotos</h2>
      <p className="mt-0.5 mb-5 text-sm text-muted-foreground">
        Sube entre 8 y {panel?.maxPhotos ?? 40} fotos horizontales y con buena luz. La primera es la portada.
      </p>
      <MediaManager
        propertyId={p.id}
        maxPhotos={panel?.maxPhotos}
        media={p.media.filter((m) => m.type === "FOTO").map((m) => ({ id: m.id, url: m.url, isCover: m.isCover }))}
      />
    </section>
  ) : null;

  const review = p ? <ListingReview property={p} moderationRequired={panel?.moderationRequired ?? true} pending={pending} /> : null;

  const sAdmin = (
    <>
      <Section title="Publicación">
        <Field id="status" label="Estado" error={e.status}>
          <Select id="status" options={LISTING_STATUS} defaultValue={p?.status ?? "BORRADOR"} />
        </Field>
        {p?.rejectionReason && p.status === "RECHAZADO" && (
          <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">Motivo del rechazo: {p.rejectionReason}</p>
        )}
        <Field id="featuredLevel" label="Visibilidad">
          <Select id="featuredLevel" value={featured} onChange={(v) => setFeatured(v as typeof featured)} options={FEATURED_LEVEL} />
        </Field>
        {featured !== "NINGUNO" && (
          <Field id="featuredUntil" label="Destacado hasta" optional hint="Vacío = sin fecha de fin.">
            <input {...a11y("featuredUntil")} type="date" defaultValue={dateValue(p?.featuredUntil)} className={inputClass} />
          </Field>
        )}
        <Field id="expiresAt" label="Vence el" optional hint="Al publicar se asigna según la configuración (60 días).">
          <input {...a11y("expiresAt")} type="date" defaultValue={dateValue(p?.expiresAt)} className={inputClass} />
        </Field>
        <div className="space-y-2">
          <Check name="verified" label="Spropio Verificado" defaultChecked={p?.verified} />
          <Check name="pinnedHome" label="Fijar en la portada" defaultChecked={p?.pinnedHome} />
        </div>
      </Section>

      <Section title="Anunciante">
        {p && (
          <p className="text-sm">
            <span className="font-medium">{p.publisher.fullName ?? "Sin nombre"}</span>
            <br />
            <span className="text-muted-foreground">{p.publisher.email}</span>
          </p>
        )}
        <Field id="publisherEmail" label={p ? "Transferir a (correo)" : "Correo del anunciante"} error={e.publisherEmail} optional hint="Vacío = tu usuario.">
          <input {...a11y("publisherEmail", e.publisherEmail)} type="email" className={inputClass} />
        </Field>
        {catalogs.agencies.length > 0 && (
          <Field id="agencyId" label="Inmobiliaria" optional>
            <Select id="agencyId" options={catalogs.agencies.map((a) => ({ value: a.id, label: a.name }))} defaultValue={p?.agencyId} placeholder="Ninguna" />
          </Field>
        )}
      </Section>
    </>
  );

  const adminSaveBar = (
    <div className="sticky bottom-4 z-10 space-y-3 rounded-2xl border border-border bg-white/95 p-4 shadow-lg backdrop-blur xl:static xl:shadow-none">
      {state.ok && state.message && <FormAlert tone="success">{state.message}</FormAlert>}
      {state.message && !state.ok && <p className="text-sm font-medium text-destructive">{state.message}</p>}
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-orange text-sm font-semibold text-white transition hover:bg-brand-orange-hover disabled:opacity-60",
        )}
      >
        <Save className="size-4" />
        {pending ? "Guardando…" : p ? "Guardar cambios" : "Crear y subir fotos"}
      </button>
    </div>
  );

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    // Incluye el botón pulsado (intent=borrador/enviar) en los datos.
    const fd = new FormData(ev.currentTarget, (ev.nativeEvent as SubmitEvent).submitter);
    // Despachar dentro de una transición evita que React 19 vacíe el formulario.
    startTransition(() => dispatch(fd));
  };

  if (panel) {
    return (
      <ListingWizard
        formRef={formRef}
        onSubmit={onSubmit}
        pending={pending}
        state={state}
        isNew={!p}
        initialStep={initialStep}
        steps={[
          { key: "tipo", label: "Tipo", content: sTipo },
          { key: "ubicacion", label: "Ubicación", content: sUbic },
          { key: "caracteristicas", label: "Características", content: <>{sCaract}{sServicios}</> },
          { key: "precio", label: "Precio", content: <>{sPrecio}{sFinanc}</> },
          { key: "descripcion", label: "Descripción", content: <>{sTexto}{sVideo}</> },
          { key: "fotos", label: "Fotos", content: photos },
          { key: "publicar", label: "Publicar", content: review },
        ]}
      />
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        {state.message && !state.ok && <FormAlert>{state.message}</FormAlert>}
        {sTipo}
        {sTexto}
        {sPrecio}
        {sCaract}
        {sServicios}
        {sFinanc}
        {sUbic}
        {sVideo}
        {sSeo}
      </div>

      {/* Columna lateral: publicación y guardar */}
      <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        {sAdmin}
        {adminSaveBar}
      </aside>
    </form>
  );
}
