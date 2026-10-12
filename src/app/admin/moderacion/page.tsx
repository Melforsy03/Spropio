import Image from "next/image";
import Link from "next/link";
import { Flag, ImageOff, Pencil, ShieldCheck } from "lucide-react";
import { ReportActions, ReviewActions } from "@/components/admin/moderation-actions";
import { PageHeader } from "@/components/admin/page-header";
import { requireSection } from "@/lib/auth";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/dates";
import { formatArea, formatPlace, formatUSD } from "@/lib/format";
import { OPERATION, REPORT_REASON, ROLE, propertyCode } from "@/lib/labels";

export const metadata = { title: "Moderación" };

export default async function ModerationPage() {
  await requireSection("moderacion");
  const [queue, reports] = await Promise.all([
    db.property.findMany({
      where: { status: "EN_REVISION" },
      orderBy: { updatedAt: "asc" },
      take: 50,
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        operation: true,
        price: true,
        landArea: true,
        builtArea: true,
        updatedAt: true,
        latitude: true,
        type: { select: { singular: true } },
        canton: { select: { name: true } },
        province: { select: { name: true } },
        publisher: { select: { fullName: true, email: true, role: true, createdAt: true, _count: { select: { properties: true } } } },
        media: { orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 4, select: { url: true } },
        _count: { select: { media: true } },
      },
    }),
    db.report.findMany({
      where: { status: "PENDIENTE" },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: { property: { select: { id: true, code: true, title: true, slug: true, status: true } }, reporter: { select: { fullName: true, email: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader title="Moderación" description="Revisa los avisos antes de publicarlos y atiende las denuncias." />

      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
        <ShieldCheck className="size-5 text-brand-orange" /> Avisos por revisar <span className="text-muted-foreground">({queue.length})</span>
      </h2>
      {queue.length === 0 ? (
        <p className="mb-10 rounded-2xl border border-dashed border-border bg-white p-10 text-center text-muted-foreground">No hay avisos pendientes. ¡Todo al día!</p>
      ) : (
        <div className="mb-10 grid gap-4 lg:grid-cols-2">
          {queue.map((p) => {
            // Señales para el moderador: datos que suelen faltar en avisos de baja calidad o fraudulentos.
            const warnings = [
              p._count.media < 3 && `Solo ${p._count.media} foto${p._count.media === 1 ? "" : "s"}`,
              p.latitude == null && "Sin ubicación en el mapa",
              p.description.length < 120 && "Descripción muy corta",
              p.publisher._count.properties <= 1 && "Anunciante nuevo",
            ].filter(Boolean) as string[];
            const area = p.landArea ?? p.builtArea;
            return (
              <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-white">
                <div className="grid h-40 grid-cols-4 gap-0.5 bg-muted">
                  {p.media.length ? (
                    p.media.map((m, i) => (
                      <div key={i} className={i === 0 ? "relative col-span-2 row-span-2" : "relative"}>
                        <Image src={m.url} alt="" fill sizes="200px" className="object-cover" />
                      </div>
                    ))
                  ) : (
                    <div className="col-span-4 grid place-items-center text-muted-foreground">
                      <ImageOff className="size-8" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{propertyCode(p.code)}</span> · {p.type.singular} en {OPERATION[p.operation].toLowerCase()} · {formatPlace(p.canton.name, p.province.name)}
                    </p>
                    <h3 className="mt-1 font-semibold">{p.title}</h3>
                    <p className="mt-1 text-sm">
                      <strong>{formatUSD(Number(p.price))}</strong>
                      {area && <span className="text-muted-foreground"> · {formatArea(Number(area))}</span>}
                    </p>
                    <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.description}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {p.publisher.fullName ?? p.publisher.email} ({ROLE[p.publisher.role]}) · enviado {timeAgo(p.updatedAt)}
                  </p>
                  {warnings.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {warnings.map((w) => (
                        <li key={w} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          {w}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto flex items-center gap-2 pt-2">
                    <Link href={`/admin/propiedades/${p.id}`} aria-label="Revisar y editar" className="grid size-10 shrink-0 place-items-center rounded-full border border-border hover:bg-muted">
                      <Pencil className="size-4" />
                    </Link>
                    <div className="flex-1">
                      <ReviewActions id={p.id} />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
        <Flag className="size-5 text-brand-orange" /> Denuncias <span className="text-muted-foreground">({reports.length})</span>
      </h2>
      {reports.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-muted-foreground">No hay denuncias pendientes.</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-white p-5">
              <div className="min-w-0">
                <p className="font-semibold">{REPORT_REASON[r.reason]}</p>
                <p className="text-sm">
                  <Link href={`/admin/propiedades/${r.property.id}`} className="hover:text-brand-orange">
                    {propertyCode(r.property.code)} · {r.property.title}
                  </Link>
                </p>
                {r.details && <p className="mt-1 text-sm text-muted-foreground">“{r.details}”</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  {r.reporter?.fullName ?? r.reporter?.email ?? r.reporterEmail ?? "Anónimo"} · {timeAgo(r.createdAt)}
                </p>
              </div>
              <ReportActions id={r.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
