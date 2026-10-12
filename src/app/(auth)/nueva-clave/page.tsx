import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/auth/reset-forms";
import { isStaff, requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Nueva contraseña", robots: { index: false } };

// Se llega desde el enlace de recuperación (/auth/callback ya abrió la sesión).
export default async function NewPasswordPage() {
  const user = await requireUser("/nueva-clave");
  return (
    <>
      <h1 className="font-display text-3xl font-extrabold">Crea una nueva contraseña</h1>
      <p className="mt-2 text-muted-foreground">Para la cuenta {user.email}.</p>
      <div className="mt-8">
        <NewPasswordForm redirectTo={isStaff(user.role) ? "/admin" : "/cuenta"} />
      </div>
    </>
  );
}
