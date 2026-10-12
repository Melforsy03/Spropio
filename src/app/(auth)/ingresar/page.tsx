import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { isAdvertiser } from "@/lib/advertiser";
import { getCurrentUser, isStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

const NOTICES: Record<string, string> = {
  enlace: "El enlace no es válido o ya venció. Ingresa o solicita uno nuevo.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const user = await getCurrentUser();
  if (user) {
    const home = isStaff(user.role) ? "/admin" : isAdvertiser(user.role) ? "/panel" : "/cuenta";
    redirect(next?.startsWith("/") && !next.startsWith("//") ? next : home);
  }

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold">Bienvenido de nuevo</h1>
      <p className="mt-2 text-muted-foreground">Ingresa para ver tus favoritos, avisos y consultas.</p>
      <div className="mt-8">
        <SignInForm next={next} notice={error ? NOTICES[error] : undefined} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link href={next ? `/registro?next=${encodeURIComponent(next)}` : "/registro"} className="font-semibold text-brand-orange hover:underline">
          Regístrate gratis
        </Link>
      </p>
    </>
  );
}
