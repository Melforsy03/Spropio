"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";

/** Ejecuta una server action desde un botón y guarda el error que devuelva. */
export function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (fn: () => Promise<ActionResult | void>) =>
    start(async () => {
      setError(undefined);
      const r = await fn();
      if (r && r.error) setError(r.error);
    });
  return { pending, error, run, setError };
}
