import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import { MarkMineRead } from "@/components/auth/mark-read-mine";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notificaciones", robots: { index: false } };

export default async function MyNotificationsPage() {
  const user = await requireUser("/cuenta/notificaciones");
  const items = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-white p-12 text-center">
        <Bell className="mx-auto size-10 text-muted-foreground" />
        <p className="mt-4 font-semibold">No tienes notificaciones</p>
        <p className="mt-1 text-sm text-muted-foreground">Aquí verás los avisos nuevos de tus alertas.</p>
      </div>
    );
  }

  return (
    <>
      {items.some((n) => !n.readAt) && (
        <div className="mb-4 flex justify-end">
          <MarkMineRead />
        </div>
      )}
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white">
        {items.map((n) => (
          <li key={n.id} className={cn(!n.readAt && "bg-brand-orange-soft/50")}>
            <Link href={n.url ?? "/cuenta"} className="flex gap-3 p-4 hover:bg-muted/40 sm:p-5">
              <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-brand-orange")} />
              <div className="min-w-0">
                <p className="font-medium">{n.title}</p>
                {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
