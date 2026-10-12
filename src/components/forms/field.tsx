import { cn } from "@/lib/utils";

export const inputClass =
  "h-11 w-full rounded-xl border border-input bg-white px-3.5 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15 disabled:bg-muted disabled:opacity-70";

export const textareaClass = cn(inputClass, "h-auto min-h-28 py-3 leading-relaxed");

/** Etiqueta + control + ayuda/error. El control recibe aria-invalid y aria-describedby desde quien lo usa. */
export function Field({
  id,
  label,
  error,
  hint,
  className,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: React.ReactNode;
  className?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between text-sm font-medium text-foreground">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">Opcional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Props de accesibilidad para un control dentro de <Field>. */
export const a11y = (id: string, error?: string) => ({
  id,
  name: id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : undefined,
});

export function FormAlert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        tone === "error" && "border-destructive/30 bg-destructive/5 text-destructive",
        tone === "success" && "border-green-600/30 bg-green-50 text-green-800",
        tone === "info" && "border-border bg-muted text-foreground",
      )}
    >
      {children}
    </div>
  );
}
