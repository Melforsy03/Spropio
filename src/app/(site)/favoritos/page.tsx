import type { Metadata } from "next";
import { FavoritesView } from "@/components/property/saved-listings";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Mis favoritos", robots: { index: false } };

export default async function FavoritesPage() {
  const user = await getCurrentUser();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <h1 className="mb-8 font-display text-3xl font-extrabold">Mis favoritos</h1>
      <FavoritesView loggedIn={!!user} />
    </div>
  );
}
