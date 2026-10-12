"use client";

import { useEffect } from "react";
import { track } from "@/components/property/contact-card";
import { pushRecent } from "@/components/property/local-list";

/** Registra una visita a la ficha (una vez por sesión del navegador). */
export function ViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    pushRecent(propertyId);
    const key = `spropio:visto:${propertyId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sin sessionStorage: se registra igual
    }
    track(propertyId, "view");
  }, [propertyId]);
  return null;
}
