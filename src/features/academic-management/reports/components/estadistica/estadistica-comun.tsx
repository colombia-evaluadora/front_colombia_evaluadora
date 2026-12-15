import type { ReactNode } from "react"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { TableHead } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

export const NUMERICA = "text-center tabular-nums"

export function Mensaje({ children }: { children: string }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>
}

export function Cabecera({ titulo, ayuda }: { titulo: string; ayuda?: string }) {
  return (
    <TableHead className={NUMERICA}>
      {ayuda ? (
        <span className="inline-flex justify-center">
          <TituloConAyuda titulo={titulo} ayuda={ayuda} />
        </span>
      ) : (
        titulo
      )}
    </TableHead>
  )
}

interface Consulta<T> {
  data?: T[]
  error: unknown
  isPending: boolean
}

/** Error, carga y vacío comunes a todas las vistas; `children` solo recibe filas. */
export function ConDatos<T>({
  consulta,
  vacio = "No hay resultados para la selección.",
  className,
  children,
}: {
  consulta: Consulta<T>
  vacio?: string | null
  className?: string
  children: (filas: T[]) => ReactNode
}) {
  if (consulta.error) return <Mensaje>{getErrorMessage(consulta.error)}</Mensaje>
  if (consulta.isPending) return <Mensaje>Cargando…</Mensaje>
  const filas = consulta.data ?? []
  if (filas.length === 0) return vacio ? <Mensaje>{vacio}</Mensaje> : null
  return <div className={cn(className)}>{children(filas)}</div>
}
