"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase/client";

/** Nombre del usuario con sesión (o null). Se lee en el navegador para no volver dinámicas las páginas públicas. */
export function useSessionName() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const supabase = getSupabaseBrowser();
    const pick = (u?: { email?: string; user_metadata?: { full_name?: string } } | null) =>
      setName(u ? (u.user_metadata?.full_name?.split(" ")[0] ?? u.email?.split("@")[0] ?? "Mi cuenta") : null);
    supabase.auth.getSession().then(({ data }) => pick(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => pick(session?.user));
    return () => data.subscription.unsubscribe();
  }, []);
  return name;
}
