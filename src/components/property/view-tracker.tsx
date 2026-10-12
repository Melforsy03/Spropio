"use client";

import { useEffect } from "react";
import { track } from "@/components/property/contact-card";

/** Registra una visita a la ficha (una vez por sesión del navegador). */
export function ViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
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
