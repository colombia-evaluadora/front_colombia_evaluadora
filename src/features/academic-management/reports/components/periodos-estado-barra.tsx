import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FloppyDiskIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { EstadoPeriodo, FilaInforme } from "@/features/academic-management/reports/api/types"
import { etiquetaPeriodo } from "@/features/academic-management/reports/utils/agrupar-filas"

const ESTADOS: Record<EstadoPeriodo, { etiqueta: string; color: "success" | "warning" | "neutral" }> = {
  CON_DEFINITIVAS: { etiqueta: "Calificado con definitivas", color: "success" },
  SIN_DEFINITIVAS: { etiqueta: "Calificado sin definitivas", color: "warning" },
  NO_CALIFICADO: { etiqueta: "No calificado", color: "neutral" },
}

const MOTIVO_DESHABILITADO =
  "No puedes guardar las definitivas de este período: falta permiso de edición o el período no lo permite."

interface PeriodoEstado {
  periodoId: number
  etiqueta: string
  estado: EstadoPeriodo
  puedeGuardar: boolean
  esFinal: boolean
}

/** Un período por entrada, tomado de la primera fila de ese período (el estado es del grupo, no del estudiante). */
function periodosDeFilas(filas: FilaInforme[]): PeriodoEstado[] {
  const vistos = new Map<number, PeriodoEstado>()
  for (const fila of filas) {
    if (fila.estadoPeriodo == null || vistos.has(fila.periodoId)) continue
    vistos.set(fila.periodoId, {
      periodoId: fila.periodoId,
      etiqueta: etiquetaPeriodo(fila),
      estado: fila.estadoPeriodo,
      puedeGuardar: fila.puedeGuardarDefinitivas,
      esFinal: fila.modoPeriodo === "final",
    })
  }
  return [...vistos.values()]
}

interface Props {
  filas: FilaInforme[]
  onGuardarDefinitivas: (periodoId: number, etiqueta: string) => void
}

/** A.5.LIS.3: estado de cada período a la vista y, si falta, el botón para guardar sus definitivas. */
export function PeriodosEstadoBarra({ filas, onGuardarDefinitivas }: Props) {
  const periodos = React.useMemo(() => periodosDeFilas(filas), [filas])
  if (periodos.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {periodos.map((p) => (
        <div key={p.periodoId} className="flex items-center gap-2">
          <span className="text-sm font-semibold">{p.esFinal ? "Informe final" : p.etiqueta}</span>
          <Badge variant="soft" color={ESTADOS[p.estado].color}>
            {/* A.5.INF.1: el back solo da estado al Final si todos los períodos tienen definitivas. */}
            {p.esFinal ? "Todas las definitivas guardadas" : ESTADOS[p.estado].etiqueta}
          </Badge>
          {p.estado === "SIN_DEFINITIVAS" && (
            <Tooltip>
              <TooltipTrigger render={<span className="inline-flex" />}>
                <Button
                  type="button"
                  variant="outline"
                  color="primary"
                  size="sm"
                  disabled={!p.puedeGuardar}
                  onClick={() => onGuardarDefinitivas(p.periodoId, p.etiqueta)}
                >
                  <FloppyDiskIcon data-icon="inline-start" />
                  Guardar definitivas · {p.etiqueta}
                </Button>
              </TooltipTrigger>
              {!p.puedeGuardar && <TooltipContent>{MOTIVO_DESHABILITADO}</TooltipContent>}
            </Tooltip>
          )}
        </div>
      ))}
    </div>
  )
}
