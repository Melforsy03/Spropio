import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RequestResetForm } from "@/components/auth/reset-forms";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false } };

export default function ResetPage() {
  return (
    <>
      <Link href="/ingresar" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Volver a ingresar
      </Link>
      <h1 className="font-display text-3xl font-extrabold">¿Olvidaste tu contraseña?</h1>
      <p className="mt-2 text-muted-foreground">Escribe tu correo y te enviaremos un enlace para crear una nueva.</p>
      <div className="mt-8">
        <RequestResetForm />
      </div>
    </>
  );
}
