import type { ReactNode } from "react"

import { SeccionPlegable } from "@/components/seccion-plegable"

/**
 * Bloque 0 a 6 del formulario de actividad: encabezado gris plegable «Bloque N · Título» como en el
 * prototipo. Plegado no desmonta (los campos siguen registrados y validándose); `abierto` y
 * `onAlternar` lo controlan cuando otra parte del form necesita abrirlo (p. ej. al saltar a un error).
 */
export function BloquePlegable({
  numero,
  titulo,
  defaultAbierto = true,
  abierto,
  onAlternar,
  accion,
  children,
}: {
  numero: number
  titulo: string
  defaultAbierto?: boolean
  abierto?: boolean
  onAlternar?: () => void
  /** Botón a la derecha del encabezado (p. ej. «Agregar adaptación» del Bloque 6). */
  accion?: ReactNode
  children: ReactNode
}) {
  return (
    <SeccionPlegable
      titulo={`Bloque ${numero} · ${titulo}`}
      defaultAbierto={defaultAbierto}
      abierto={abierto}
      onAlternar={onAlternar}
      accion={accion}
    >
      {children}
    </SeccionPlegable>
  )
}
