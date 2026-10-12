"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCog,
  UsersRound,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Logo } from "@/components/brand/logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type NavKey = "dashboard" | "propiedades" | "moderacion" | "leads" | "usuarios" | "configuracion" | "auditoria";

const NAV: { key: NavKey; href: string; label: string; icon: typeof Building2; badge?: "moderation" | "leads" }[] = [
  { key: "dashboard", href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { key: "propiedades", href: "/admin/propiedades", label: "Propiedades", icon: Building2 },
  { key: "moderacion", href: "/admin/moderacion", label: "Moderación", icon: ShieldCheck, badge: "moderation" },
  { key: "leads", href: "/admin/leads", label: "Leads (CRM)", icon: UsersRound, badge: "leads" },
  { key: "usuarios", href: "/admin/usuarios", label: "Usuarios", icon: UserCog },
  { key: "configuracion", href: "/admin/configuracion", label: "Configuración", icon: Settings },
  { key: "auditoria", href: "/admin/auditoria", label: "Auditoría", icon: ScrollText },
];

export type AdminShellProps = {
  user: { name: string; email: string; roleLabel: string };
  allowed: NavKey[];
  counts: { moderation: number; leads: number };
  children: React.ReactNode;
};

function Nav({ allowed, counts, onNavigate }: Pick<AdminShellProps, "allowed" | "counts"> & { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1" aria-label="Panel">
      {NAV.filter((n) => allowed.includes(n.key)).map(({ key, href, label, icon: Icon, badge }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        const count = badge ? counts[badge] : 0;
        return (
          <Link
            key={key}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              active ? "bg-brand-orange text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-4.5 shrink-0" />
            <span className="flex-1">{label}</span>
            {count > 0 && (
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", active ? "bg-white text-brand-orange" : "bg-brand-orange text-white")}>
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function UserBox({ user }: Pick<AdminShellProps, "user">) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="space-y-2 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-1">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-bold text-white">{initials || "?"}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-white/50">{user.roleLabel}</p>
        </div>
      </div>
      <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/60 hover:bg-white/10 hover:text-white">
        <ExternalLink className="size-4" /> Ver sitio
      </Link>
      <form action={signOut}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/60 hover:bg-white/10 hover:text-white">
          <LogOut className="size-4" /> Cerrar sesión
        </button>
      </form>
    </div>
  );
}

export function AdminShell({ user, allowed, counts, children }: AdminShellProps) {
  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-8 overflow-y-auto bg-brand-black p-5 lg:flex">
        <Link href="/admin" aria-label="Panel Spropio" className="px-1 text-white">
          <Logo className="h-8" />
        </Link>
        <div className="flex-1">
          <Nav allowed={allowed} counts={counts} />
        </div>
        <UserBox user={user} />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-brand-black px-4 lg:hidden">
          <Link href="/admin" aria-label="Panel Spropio" className="text-white">
            <Logo className="h-7" />
          </Link>
          <Sheet>
            <SheetTrigger asChild>
              <button className="grid size-10 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Abrir menú del panel">
                <Menu className="size-6" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-r-white/10 bg-brand-black p-5 text-white">
              <SheetTitle className="sr-only">Menú del panel</SheetTitle>
              <div className="flex h-full flex-col gap-8">
                <Logo className="h-8 text-white" />
                <div className="flex-1">
                  <Nav allowed={allowed} counts={counts} />
                </div>
                <UserBox user={user} />
              </div>
            </SheetContent>
          </Sheet>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
