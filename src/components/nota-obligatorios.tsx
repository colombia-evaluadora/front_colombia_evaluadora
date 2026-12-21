import { cn } from "@/lib/utils"

/** Nota de obligatorios de las pantallas de formulario: va encima de la primera sección, no en el encabezado. */
export function NotaObligatorios({ className }: { className?: string }) {
  return <p className={cn("text-xs text-muted-foreground", className)}>Los campos marcados con * son obligatorios</p>
}
