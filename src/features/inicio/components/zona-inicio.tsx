import type { ReactNode } from "react"

/** Una zona del área principal del Inicio (Requiere su atención, Indicadores y gráficas, cada estudiante a cargo). */
export function ZonaInicio({ titulo, id, children }: { titulo: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-base font-semibold">
        {titulo}
      </h2>
      {children}
    </section>
  )
}
