"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export type SessionUser = { firstName: string; fullName: string; email: string };

/** Usuario con sesión (o null). Se lee en el navegador para no volver dinámicas las páginas públicas. */
export function useSessionUser() {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    const supabase = getSupabaseBrowser();
    const pick = (u?: { email?: string; user_metadata?: { full_name?: string } } | null) => {
      if (!u) return setUser(null);
      const fullName = u.user_metadata?.full_name ?? "";
      setUser({ fullName, firstName: fullName.split(" ")[0] || u.email?.split("@")[0] || "Mi cuenta", email: u.email ?? "" });
    };
    supabase.auth.getSession().then(({ data }) => pick(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => pick(session?.user));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

/** Primer nombre del usuario con sesión (o null). */
export function useSessionName() {
  return useSessionUser()?.firstName ?? null;
}
