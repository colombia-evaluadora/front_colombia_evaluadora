import type { ReactNode } from "react"

/** Bloque de una pantalla de Seguimiento: título con su chip, acción a la derecha y cuerpo. */
export function TarjetaSeguimiento({
  titulo,
  chip,
  accion,
  descripcion,
  children,
}: {
  titulo: ReactNode
  chip?: ReactNode
  accion?: ReactNode
  descripcion?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-md border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">{titulo}</h2>
          {chip}
        </div>
        {accion}
      </header>
      <div className="flex flex-col gap-3 p-4">
        {descripcion ? <p className="text-sm text-muted-foreground">{descripcion}</p> : null}
        {children}
      </div>
    </section>
  )
}
