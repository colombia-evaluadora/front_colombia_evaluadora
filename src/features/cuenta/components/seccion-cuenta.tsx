import type { ReactNode } from "react"

/** Bloque de Mi cuenta (S.8.CTA.1): título con línea, siempre abierto, y la acción a la derecha del título. */
export function SeccionCuenta({ titulo, accion, children }: { titulo: ReactNode; accion?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <h2 className="text-base font-medium">{titulo}</h2>
        <span aria-hidden className="h-px flex-1 bg-border" />
        {accion}
      </div>
      {children}
    </section>
  )
}
