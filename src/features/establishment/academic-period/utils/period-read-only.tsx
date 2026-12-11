import { createContext, useContext, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { InfoIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

// Regla 16: un período Cerrado (o abierto con "Ver") se muestra en solo
// lectura con todas sus pestañas. La página lo decide y cada pestaña lo lee.
// Sección 8: también sin permiso de guardado, por rol territorial ("rol") o
// porque la asignación no permite Guardar en esa Sede y Jornada ("sede_jornada").
export type PeriodReadOnlyReason = "cerrado" | "ver" | "rol" | "sede_jornada" | null

/** El motivo que ve la persona: primero el permiso, luego "Ver" y el estado. */
export function resolvePeriodReadOnlyReason(
  viewOnly: boolean,
  status: string | undefined,
  permiso: { puedeGuardar: boolean; motivo: "ROL" | "SEDE_JORNADA" | null } | undefined,
): PeriodReadOnlyReason {
  if (permiso && !permiso.puedeGuardar) return permiso.motivo === "ROL" ? "rol" : "sede_jornada"
  if (viewOnly) return "ver"
  if (status === "C") return "cerrado"
  return null
}

/**
 * Valores de `?ver` en el grado y el grupo: consulta desde el "Ver" del período, o
 * desde la edición (ahí, volver lleva otra vez a editar el período).
 */
export const VER_PERIODO = 1
export const VER_DESDE_EDICION = 2

export const isViewOnlySearch = (ver: number | undefined) => ver === VER_PERIODO || ver === VER_DESDE_EDICION

// Textos fijos del informe (Sección 8): el motivo es el rol o la asignación.
export const SOLO_CONSULTA_ROL = "Solo consulta: su rol no permite modificar este registro."
export const SIN_PERMISO_SEDE_JORNADA = "No tiene permiso de guardado en esta Sede y Jornada."

const PeriodReadOnlyContext = createContext<PeriodReadOnlyReason>(null)

export function PeriodReadOnlyProvider({
  reason,
  children,
}: {
  reason: PeriodReadOnlyReason
  children: ReactNode
}) {
  return <PeriodReadOnlyContext value={reason}>{children}</PeriodReadOnlyContext>
}

export function usePeriodReadOnly() {
  const reason = useContext(PeriodReadOnlyContext)
  return { readOnly: reason != null, reason }
}

/** Sin la columna de acciones ni la de selección: en solo lectura no hay qué hacer por fila. */
export function withoutRowActions<T>(columns: ColumnDef<T>[], readOnly: boolean): ColumnDef<T>[] {
  if (!readOnly) return columns
  return columns.filter((c) => c.id !== "actions" && c.id !== "select")
}

/** Aviso general de la pantalla (no uno por pestaña): por qué no se puede modificar. */
export function PeriodReadOnlyNotice({
  what,
  plural = false,
  className,
}: {
  what: string
  plural?: boolean
  className?: string
}) {
  const { reason } = usePeriodReadOnly()
  if (reason == null) return null
  const verb = plural ? "son" : "es"
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm",
        className,
      )}
    >
      <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
      {reason === "rol"
        ? SOLO_CONSULTA_ROL
        : reason === "sede_jornada"
          ? SIN_PERMISO_SEDE_JORNADA
          : reason === "cerrado"
            ? `El período está cerrado: ${what} ${verb} de solo lectura.`
            : `Vista de consulta: ${what} ${verb} de solo lectura.`}
    </p>
  )
}
