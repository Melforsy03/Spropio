"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Botón de envío con estado de carga (usa el estado del <form> padre). */
export function SubmitButton({
  children,
  pendingText,
  className,
  variant = "primary",
  ...props
}: React.ComponentProps<"button"> & { pendingText?: string; variant?: "primary" | "dark" | "outline" | "danger" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || props.disabled}
      {...props}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-brand-orange text-white hover:bg-brand-orange-hover",
        variant === "dark" && "bg-brand-black text-white hover:bg-brand-graphite",
        variant === "outline" && "border border-border bg-white hover:bg-muted",
        variant === "danger" && "bg-destructive text-white hover:bg-destructive/90",
        className,
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
