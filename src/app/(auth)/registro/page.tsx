import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Crear cuenta", robots: { index: false } };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/cuenta");

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold">Crea tu cuenta</h1>
      <p className="mt-2 text-muted-foreground">Guarda favoritos, recibe alertas y publica tus propiedades.</p>
      <div className="mt-8">
        <SignUpForm next={next} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href={next ? `/ingresar?next=${encodeURIComponent(next)}` : "/ingresar"} className="font-semibold text-brand-orange hover:underline">
          Ingresa
        </Link>
      </p>
    </>
  );
}
