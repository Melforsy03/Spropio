"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Eye, Loader2, MoreHorizontal, Pause, Pencil, Play, RotateCcw, Star, Trash2 } from "lucide-react";
import { changeListingStatus, deleteListing, setListingFeatured } from "@/app/panel/avisos/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useAction } from "@/components/admin/use-action";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FeaturedLevel, ListingStatus, Operation } from "@/generated/prisma/enums";

type Props = { id: string; slug: string; title: string; status: ListingStatus; featuredLevel: FeaturedLevel; operation: Operation };

export function ListingActions({ id, slug, title, status, featuredLevel, operation }: Props) {
  const { pending, error, run } = useAction();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const visible = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"].includes(status);
  const closed = operation === "VENTA" ? "VENDIDO" : "ALQUILADO";

  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger className="grid size-9 place-items-center rounded-lg border border-border bg-white hover:bg-muted" aria-label={`Acciones para ${title}`}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem asChild>
            <Link href={`/panel/avisos/${id}`}>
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
          {status === "PUBLICADO" && (
            <>
              <DropdownMenuItem onSelect={() => run(() => setListingFeatured(id, featuredLevel === "NINGUNO" ? "DESTACADO" : "NINGUNO"))}>
                <Star /> {featuredLevel === "NINGUNO" ? "Destacar" : "Quitar destacado"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => run(() => changeListingStatus(id, "RESERVADO"))}>
                <CheckCircle2 /> Marcar reservado
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => run(() => changeListingStatus(id, "PAUSADO"))}>
                <Pause /> Pausar
              </DropdownMenuItem>
            </>
          )}
          {(status === "PAUSADO" || status === "RESERVADO") && (
            <DropdownMenuItem onSelect={() => run(() => changeListingStatus(id, "PUBLICADO"))}>
              <Play /> Volver a publicar
            </DropdownMenuItem>
          )}
          {status === "VENCIDO" && (
            <DropdownMenuItem onSelect={() => run(() => changeListingStatus(id, "PUBLICADO"))}>
              <RotateCcw /> Renovar
            </DropdownMenuItem>
          )}
          {["PUBLICADO", "RESERVADO", "PAUSADO"].includes(status) && (
            <DropdownMenuItem onSelect={() => run(() => changeListingStatus(id, closed))}>
              <CheckCircle2 /> Marcar {closed === "VENDIDO" ? "vendido" : "alquilado"}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2 /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p role="alert" className="absolute top-full right-0 z-20 mt-1 w-64 rounded-lg bg-destructive px-3 py-2 text-xs text-white shadow-lg">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="¿Eliminar este aviso?"
        description={`Se borrarán "${title}", sus fotos y estadísticas. No se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => deleteListing(id)}
      />
    </div>
  );
}
