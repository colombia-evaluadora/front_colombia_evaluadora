import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { WarningIcon } from "@/components/ui/icons"

import type {
  AvisoEstadistica,
  TipoAvisoEstadistica,
} from "@/features/academic-management/reports/api/types/estadistica"

export const TEXTO_ESTADO_VACIO = "Elija los Períodos de Evaluación y los Grados/Grupos que desea consultar."

const TEXTOS: Partial<Record<TipoAvisoEstadistica, string>> = {
  GRUPO_FORMATIVO: "Los Grados/Grupos de enfoque formativo no tienen calificaciones y no entran en la estadística.",
  PERIODO_SIN_DEFINITIVAS: "El período elegido aún no tiene definitivas guardadas.",
}

/** Avisos de la selección con el texto fijo de la especificación; el resto de tipos se pintan en otro lugar. */
export function EstadisticaAvisos({ avisos, nombrePeriodo }: { avisos: AvisoEstadistica[]; nombrePeriodo: (id: number) => string }) {
  const visibles = avisos.filter((a) => TEXTOS[a.tipo])
  if (visibles.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      {visibles.map((a) => {
        const detalle = a.grupo ?? (a.periodoId != null ? nombrePeriodo(a.periodoId) : null)
        return (
          <Alert key={`${a.tipo}-${a.grupoId}-${a.periodoId}`} variant="warning">
            <WarningIcon />
            <AlertTitle>{detalle ? <strong>{detalle}</strong> : TEXTOS[a.tipo]}</AlertTitle>
            {detalle && <AlertDescription>{TEXTOS[a.tipo]}</AlertDescription>}
          </Alert>
        )
      })}
    </div>
  )
}
