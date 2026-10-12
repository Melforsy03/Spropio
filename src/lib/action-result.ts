import { unstable_rethrow } from "next/navigation";

/**
 * Resultado de una server action llamada desde un botón. En producción Next oculta el mensaje
 * de los errores lanzados, así que los errores para el usuario se devuelven como dato.
 */
export type ActionResult = { error?: string };

export async function attempt(fn: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await fn();
    return {};
  } catch (e) {
    unstable_rethrow(e); // redirect(), notFound()… deben seguir su curso
    console.error(e);
    return { error: e instanceof Error && e.message ? e.message : "No se pudo completar la acción." };
  }
}
