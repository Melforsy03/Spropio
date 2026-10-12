import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { MarkAllRead } from "@/components/panel/mark-read";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const metadata = { title: "Notificaciones" };

export default async function NotificationsPage() {
  const user = await requireUser("/panel/notificaciones");
  const items = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = items.some((n) => !n.readAt);

  return (
    <>
      <PageHeader title="Notificaciones" actions={unread ? <MarkAllRead /> : undefined} />
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-muted-foreground">No tienes notificaciones.</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white">
          {items.map((n) => (
            <li key={n.id} className={cn(!n.readAt && "bg-brand-orange-soft/50")}>
              <Link href={n.url ?? "/panel"} className="flex gap-3 p-4 hover:bg-muted/40 sm:p-5">
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-brand-orange")} aria-label={n.readAt ? undefined : "Sin leer"} />
                <div className="min-w-0">
                  <p className="font-medium">{n.title}</p>
                  {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
