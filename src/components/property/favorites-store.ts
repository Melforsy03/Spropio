"use client";

import { useEffect, useSyncExternalStore } from "react";
import { setFavorite, syncFavorites } from "@/app/actions/favorites";
import { getSupabaseBrowser } from "@/lib/supabase/client";

// Favoritos: sin sesión viven en localStorage; con sesión, en la cuenta. Al iniciar sesión, los del
// navegador se suman a la cuenta y se limpia la lista local.
const KEY = "spropio:favoritos";
const listeners = new Set<() => void>();
let ids: string[] = [];
let mode: "local" | "account" = "local";
let started = false;

const emit = () => listeners.forEach((l) => l());

function readLocal(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(next: string[]) {
  try {
    if (next.length) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    // almacenamiento no disponible (modo privado): se ignora
  }
}

async function loadFromAccount() {
  const local = readLocal();
  // Sin sesión no hace falta consultar al servidor.
  const { data } = await getSupabaseBrowser().auth.getSession();
  const fromAccount = data.session ? await syncFavorites(local) : null;
  if (fromAccount) {
    mode = "account";
    ids = fromAccount;
    writeLocal([]);
  } else {
    mode = "local";
    ids = readLocal();
  }
  emit();
}

function start() {
  if (started) return;
  started = true;
  ids = readLocal();
  void loadFromAccount();
  // Al iniciar o cerrar sesión en otra pestaña o en esta, se vuelve a cargar.
  getSupabaseBrowser().auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT") void loadFromAccount();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && mode === "local") {
      ids = readLocal();
      emit();
    }
  });
}

export async function toggleFavorite(id: string) {
  const saved = !ids.includes(id);
  ids = saved ? [id, ...ids] : ids.filter((x) => x !== id);
  emit();
  if (mode === "local") return writeLocal(ids);
  const result = await setFavorite(id, saved);
  if (result === null) {
    // La sesión expiró: se pasa a modo local conservando la lista.
    mode = "local";
    writeLocal(ids);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const EMPTY: string[] = [];

/** Lista de ids favoritos (reactiva). */
export function useFavorites() {
  useEffect(start, []);
  return useSyncExternalStore(subscribe, () => ids, () => EMPTY);
}
