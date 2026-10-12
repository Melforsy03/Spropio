"use client";

import { useSyncExternalStore } from "react";

/**
 * Lista de ids guardada en localStorage y compartida entre componentes y pestañas
 * (comparador, vistos recientemente).
 */
export function createLocalList(key: string, max: number) {
  const listeners = new Set<() => void>();
  let cache: string[] | null = null;
  const EMPTY: string[] = [];

  const read = (): string[] => {
    if (cache) return cache;
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? "[]");
      cache = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max) : [];
    } catch {
      cache = [];
    }
    return cache;
  };

  const write = (next: string[]) => {
    cache = next.slice(0, max);
    try {
      localStorage.setItem(key, JSON.stringify(cache));
    } catch {
      // sin almacenamiento: queda solo en memoria
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        l();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };

  return {
    max,
    get: read,
    set: write,
    use: () => useSyncExternalStore(subscribe, read, () => EMPTY),
  };
}

/** Comparador: hasta 4 inmuebles. */
export const compareList = createLocalList("spropio:comparar", 4);

/** Vistos recientemente: los últimos 12. */
export const recentList = createLocalList("spropio:vistos", 12);

export function pushRecent(id: string) {
  recentList.set([id, ...recentList.get().filter((x) => x !== id)]);
}

/** Agrega o quita del comparador. Devuelve false si ya hay 4. */
export function toggleCompare(id: string) {
  const list = compareList.get();
  if (list.includes(id)) {
    compareList.set(list.filter((x) => x !== id));
    return true;
  }
  if (list.length >= compareList.max) return false;
  compareList.set([...list, id]);
  return true;
}
