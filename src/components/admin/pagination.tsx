import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Paginación por query string. `href(page)` construye la URL de cada página. */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const btn = "grid size-9 place-items-center rounded-lg border border-border bg-white text-sm transition hover:border-foreground/30";
  return (
    <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Paginación">
      {page > 1 ? (
        <Link href={href(page - 1)} className={btn} aria-label="Página anterior">
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(btn, "opacity-40")}>
          <ChevronLeft className="size-4" />
        </span>
      )}
      <span className="px-3 text-sm text-muted-foreground">
        Página <strong className="text-foreground">{page}</strong> de {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={btn} aria-label="Página siguiente">
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(btn, "opacity-40")}>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
