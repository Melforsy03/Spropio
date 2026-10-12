"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Eye, Loader2, MoreHorizontal, Pause, Pencil, Play, Star, Trash2, XCircle } from "lucide-react";
import { deleteProperty, setPropertyFeatured, setPropertyStatus, setPropertyVerified } from "@/app/admin/propiedades/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useAction } from "@/components/admin/use-action";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FeaturedLevel, ListingStatus } from "@/generated/prisma/enums";

type Props = { id: string; slug: string; title: string; status: ListingStatus; featuredLevel: FeaturedLevel; verified: boolean };

export function PropertyRowActions({ id, slug, title, status, featuredLevel, verified }: Props) {
  const { pending, error, run } = useAction();
  const [dialog, setDialog] = useState<"delete" | "reject" | null>(null);
  const visible = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"].includes(status);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="grid size-9 place-items-center rounded-lg hover:bg-muted" aria-label={`Acciones para ${title}`}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem asChild>
            <Link href={`/admin/propiedades/${id}`}>
              <Pencil /> Editar
            </Link>
          </DropdownMenuItem>
          {visible && (
            <DropdownMenuItem asChild>
              <a href={`/inmueble/${slug}`} target="_blank" rel="noreferrer">
                <Eye /> Ver en el sitio
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {status !== "PUBLICADO" && (
            <DropdownMenuItem onSelect={() => run(() => setPropertyStatus(id, "PUBLICADO"))}>
              <Play /> Publicar
            </DropdownMenuItem>
          )}
          {status === "PUBLICADO" && (
            <DropdownMenuItem onSelect={() => run(() => setPropertyStatus(id, "PAUSADO"))}>
              <Pause /> Pausar
            </DropdownMenuItem>
          )}
          {status === "EN_REVISION" && (
            <DropdownMenuItem onSelect={() => setDialog("reject")}>
              <XCircle /> Rechazar
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => run(() => setPropertyFeatured(id, featuredLevel === "NINGUNO" ? "DESTACADO" : "NINGUNO"))}>
            <Star /> {featuredLevel === "NINGUNO" ? "Destacar" : "Quitar destacado"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => run(() => setPropertyVerified(id, !verified))}>
            <BadgeCheck /> {verified ? "Quitar verificado" : "Marcar verificado"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {error && (
        <p role="alert" className="absolute right-0 z-20 mt-1 max-w-64 rounded-lg bg-destructive px-3 py-2 text-xs text-white shadow-lg">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="¿Eliminar este inmueble?"
        description={`Se borrarán "${title}", sus fotos y estadísticas. Los leads se conservan sin el aviso. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => deleteProperty(id)}
      />
      <ConfirmDialog
        open={dialog === "reject"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Rechazar aviso"
        description="El anunciante verá el motivo y podrá corregirlo."
        reasonLabel="Motivo del rechazo"
        confirmLabel="Rechazar"
        destructive
        onConfirm={(reason) => setPropertyStatus(id, "RECHAZADO", reason)}
      />
    </>
  );
}
