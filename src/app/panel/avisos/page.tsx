import Image from "next/image";
import Link from "next/link";
import { CalendarClock, Eye, ImageOff, MessageSquare, Plus, Star } from "lucide-react";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/admin/page-header";
import { ListingStatusBadge } from "@/components/admin/status-badge";
import { ListingActions } from "@/components/panel/listing-actions";
import { managesAgency } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/dates";
import { formatPlace, formatUSD } from "@/lib/format";
import { LISTING_STATUS, propertyCode } from "@/lib/labels";
import { listMyListings, myStatusCounts } from "@/lib/queries/panel";
import { ListingStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const metadata = { title: "Mis avisos" };

const TABS: (ListingStatus | "")[] = ["", "PUBLICADO", "EN_REVISION", "BORRADOR", "RECHAZADO", "PAUSADO", "RESERVADO", "VENCIDO", "VENDIDO", "ALQUILADO"];

export default async function MyListingsPage({ searchParams }: { searchParams: Promise<{ estado?: string; eliminado?: string }> }) {
  const user = await requireUser("/panel/avisos");
  const sp = await searchParams;
  const status = Object.values(ListingStatus).includes(sp.estado as ListingStatus) ? (sp.estado as ListingStatus) : undefined;
  const [rows, counts] = await Promise.all([listMyListings(user, status), myStatusCounts(user)]);
  const all = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const team = managesAgency(user);

  return (
    <>
      <PageHeader
        title="Mis avisos"
        description={team ? "Los avisos de todo tu equipo." : `${all} ${all === 1 ? "aviso" : "avisos"} en tu cuenta.`}
        actions={
          <Link href="/panel/avisos/nuevo" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-semibold text-white hover:bg-brand-orange-hover">
            <Plus className="size-4" /> Publicar aviso
          </Link>
        }
      />
      {sp.eliminado && (
        <div className="mb-4">
          <FormAlert tone="success">Aviso eliminado.</FormAlert>
        </div>
      )}

      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1.5">
          {TABS.map((t) => {
            const n = t ? (counts[t] ?? 0) : all;
            if (t && !n) return null;
            const active = (status ?? "") === t;
            return (
              <Link
                key={t || "all"}
                href={t ? `/panel/avisos?estado=${t}` : "/panel/avisos"}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                  active ? "border-brand-black bg-brand-black text-white" : "border-border bg-white hover:border-foreground/30",
                )}
              >
                {t ? LISTING_STATUS[t] : "Todos"}
                <span className={cn("text-xs", active ? "text-white/60" : "text-muted-foreground")}>{n}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
          <p className="text-muted-foreground">{status ? "No tienes avisos en este estado." : "Todavía no has publicado avisos."}</p>
          {!status && (
            <Link href="/panel/avisos/nuevo" className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-semibold text-white">
              <Plus className="size-4" /> Publicar mi primer aviso
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center">
              <Link href={`/panel/avisos/${p.id}`} className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40">
                {p.media[0] ? (
                  <Image src={p.media[0].url} alt="" fill sizes="(min-width: 640px) 160px, 100vw" className="object-cover" />
                ) : (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground">
                    <ImageOff className="size-5" /> Sin fotos
                  </span>
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ListingStatusBadge status={p.status} />
                  {p.featuredLevel !== "NINGUNO" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-orange-soft px-2.5 py-0.5 text-xs font-semibold text-brand-orange">
                      <Star className="size-3 fill-current" /> Destacado
                    </span>
                  )}
                  <span className="font-mono text-xs text-muted-foreground">{propertyCode(p.code)}</span>
                </div>
                <Link href={`/panel/avisos/${p.id}`} className="mt-1.5 line-clamp-1 font-semibold hover:text-brand-orange">
                  {p.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">{formatUSD(p.price)}</strong> · {p.type.singular} · {formatPlace(p.canton.name, p.province.name)}
                </p>
                {p.status === "RECHAZADO" && p.rejectionReason && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">Necesita cambios: {p.rejectionReason}</p>}
                {p.status === "BORRADOR" && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Borrador · <Link href={`/panel/avisos/${p.id}?paso=7`} className="font-medium text-brand-orange hover:underline">Terminar y enviar</Link>
                  </p>
                )}
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Eye className="size-3.5" /> {p.viewsCount} {p.viewsCount === 1 ? "vista" : "vistas"}</span>
                  <span className="flex items-center gap-1"><MessageSquare className="size-3.5" /> {p._count.leads} {p._count.leads === 1 ? "consulta" : "consultas"}</span>
                  {p.expiresAt && p.status === "PUBLICADO" && (
                    <span className="flex items-center gap-1"><CalendarClock className="size-3.5" /> vence el {formatDate(p.expiresAt)}</span>
                  )}
                  <span>Actualizado {timeAgo(p.updatedAt)}</span>
                  {team && <span>· {p.publisher.fullName ?? p.publisher.email}</span>}
                </p>
              </div>
              <div className="self-end sm:self-center">
                <ListingActions id={p.id} slug={p.slug} title={p.title} status={p.status} featuredLevel={p.featuredLevel} operation={p.operation} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
