import { UserIcon } from "@/components/ui/icons"

/** Cabecera del estudiante de las pantallas de postulación: su nombre y la línea de contexto. */
export function TarjetaPostulacion({ estudiante, detalle }: { estudiante: string; detalle: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-muted/40 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-22 text-blue">
        <UserIcon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-medium">{estudiante}</p>
        <p className="text-sm text-muted-foreground">{detalle}</p>
      </div>
    </div>
  )
}
