import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { formatUSD } from "@/lib/format";
import { propertyCode } from "@/lib/labels";

export const metadata: Metadata = { title: "Mis consultas", robots: { index: false } };

const VISIBLE = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"];

export default async function MyInquiriesPage() {
  const user = await requireUser("/cuenta/consultas");
  // Las enviadas con sesión y las que hizo antes con el mismo correo.
  const leads = await db.lead.findMany({
    where: { OR: [{ userId: user.id }, { email: { equals: user.email, mode: "insensitive" } }] },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      message: true,
      createdAt: true,
      property: {
        select: {
          code: true,
          slug: true,
          title: true,
          price: true,
          status: true,
          media: { where: { type: "FOTO" }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
        },
      },
      project: { select: { name: true, slug: true, coverUrl: true } },
      unit: { select: { code: true } },
    },
  });

  if (leads.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-white p-12 text-center">
        <MessageSquare className="mx-auto size-10 text-brand-orange" />
        <p className="mt-4 font-semibold">Aún no has enviado consultas</p>
        <p className="mt-1 text-sm text-muted-foreground">Cuando escribas a un anunciante desde un aviso, la verás aquí.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {leads.map((l) => {
        const p = l.property;
        const href = p ? (VISIBLE.includes(p.status) ? `/inmueble/${p.slug}` : null) : l.project ? `/proyectos/${l.project.slug}` : null;
        const image = p?.media[0]?.url ?? l.project?.coverUrl;
        const title = p ? p.title : l.project ? `${l.project.name}${l.unit ? ` · ${l.unit.code}` : ""}` : "Consulta";
        return (
          <li key={l.id} className="flex gap-4 rounded-2xl border border-border bg-white p-4">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">{image && <Image src={image} alt="" fill sizes="80px" className="object-cover" />}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Enviada el {formatDateTime(l.createdAt)}</p>
              {href ? (
                <Link href={href} className="line-clamp-1 font-semibold hover:text-brand-orange">
                  {title}
                </Link>
              ) : (
                <p className="line-clamp-1 font-semibold">
                  {title} <span className="text-xs font-normal text-muted-foreground">(ya no disponible)</span>
                </p>
              )}
              {p && (
                <p className="text-sm text-muted-foreground">
                  {propertyCode(p.code)} · {formatUSD(Number(p.price))}
                </p>
              )}
              {l.message && <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{l.message}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
