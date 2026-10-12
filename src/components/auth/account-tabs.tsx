"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/cuenta", label: "Mis datos" },
  { href: "/cuenta/favoritos", label: "Favoritos" },
  { href: "/cuenta/alertas", label: "Alertas" },
  { href: "/cuenta/consultas", label: "Mis consultas" },
  { href: "/cuenta/notificaciones", label: "Notificaciones", badge: true },
];

export function AccountTabs({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Mi cuenta" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-1 border-b border-border">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-semibold whitespace-nowrap transition",
                  active ? "border-brand-orange text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                {t.badge && unread > 0 && <span className="rounded-full bg-brand-orange px-1.5 text-[11px] text-white">{unread}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
