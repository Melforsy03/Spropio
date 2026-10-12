"use client";

import { CheckCheck } from "lucide-react";
import { markMyNotificationsRead } from "@/app/actions/alerts";
import { useAction } from "@/components/admin/use-action";

export function MarkMineRead() {
  const { pending, run } = useAction();
  return (
    <button type="button" disabled={pending} onClick={() => run(markMyNotificationsRead)} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted disabled:opacity-60">
      <CheckCheck className="size-4" /> Marcar todo como leído
    </button>
  );
}
