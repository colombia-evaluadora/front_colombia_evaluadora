import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"

import { idsSolicitudesPlanilla } from "@/features/academic-management/reports/api/mutations/use-rechazar-planilla"
import { informeGrupoQueryKeyPrefix } from "@/features/academic-management/reports/api/query/use-informe-grupo-query"
import { planillaInformeQueryKeyPrefix } from "@/features/academic-management/reports/api/query/use-planilla-informe-query"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

interface ResultadoMasivo {
  resueltas: number[]
  fallidas: { id: number; codigo: string; error: string }[]
}

export interface AprobarPlanillaInput {
  grupoId: number
  asignaturaId: number
  periodoId: number
}

/**
 * Aprueba las correcciones pendientes (Regla 55) de una planilla con
 * `POST /aprobaciones/aprobar-masivo`. El recálculo de las definitivas lo hace
 * el backend al aprobar; ya no hay un guardado de planilla aparte.
 */
async function aprobarPlanilla(input: AprobarPlanillaInput, req?: AxiosRequestConfig): Promise<{ aprobadas: number; fallidas: number }> {
  const ids = await idsSolicitudesPlanilla(input)
  if (ids.length === 0) return { aprobadas: 0, fallidas: 0 }

  const [fila] = await evalCol.postWriteRows<{ resultado: ResultadoMasivo }>("/aprobaciones/aprobar-masivo", { IDS: ids }, req)
  const { resueltas, fallidas } = fila?.resultado ?? { resueltas: [], fallidas: [] }
  if (resueltas.length === 0 && fallidas.length > 0) throw new Error(fallidas[0].error)
  return { aprobadas: resueltas.length, fallidas: fallidas.length }
}

export function useAprobarPlanillaMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: aprobarPlanillaCola,
    // También con fallidas: las que pasaron ya cambiaron.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: planillaInformeQueryKeyPrefix() })
      queryClient.invalidateQueries({ queryKey: informeGrupoQueryKeyPrefix() })
      queryClient.invalidateQueries({ queryKey: ["informes", "desactualizado"] })
      queryClient.invalidateQueries({ queryKey: planeadorKeys.all })
    },
  })
}

// Fase 2 offline: se encola sin red y se envía sola al reconectar (`encolable`).
const aprobarPlanillaCola = encolable({
  kind: "reports.aprobarPlanilla",
  entityKey: porId("reports"),
  describe: () => ({ titulo: "Aprobar planilla", detalle: "", ruta: "/app" }),
  invalidates: () => [planeadorKeys.all],
  send: aprobarPlanilla,
})
