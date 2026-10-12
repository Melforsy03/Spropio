import type { Metadata } from "next";
import { FavoritesView } from "@/components/property/saved-listings";

export const metadata: Metadata = { title: "Mis favoritos", robots: { index: false } };

export default function AccountFavoritesPage() {
  return <FavoritesView loggedIn />;
}
