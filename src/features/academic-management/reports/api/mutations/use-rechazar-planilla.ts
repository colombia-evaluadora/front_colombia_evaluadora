import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"

import { informeGrupoQueryKeyPrefix } from "@/features/academic-management/reports/api/query/use-informe-grupo-query"
import { planillaInformeQueryKeyPrefix } from "@/features/academic-management/reports/api/query/use-planilla-informe-query"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

interface SolicitudRow {
  pk_tsolicitud_aprobacion: number
  fk_tasignatura: number | null
  fk_tperiodo_evaluacion: number | null
}

interface ResultadoMasivo {
  resueltas: number[]
  fallidas: { id: number; codigo: string; error: string }[]
}

export interface RechazarPlanillaInput {
  grupoId: number
  asignaturaId: number
  periodoId: number
  motivo: string
}

/** Ids de las correcciones de nota y de observación pendientes (Regla 55) de una planilla:
 *  `GET /aprobaciones/pendientes` filtra por grupo y acá por asignatura y periodo. */
export async function idsSolicitudesPlanilla(
  input: Pick<RechazarPlanillaInput, "grupoId" | "asignaturaId" | "periodoId">,
): Promise<number[]> {
  // Notas y observaciones: las dos se resuelven desde la planilla.
  const porTipo = await Promise.all(
    ["CORRECCION_RESULTADO", "CORRECCION_OBSERVACION"].map((tipo) =>
      evalCol.getRows<SolicitudRow>(`/aprobaciones/pendientes?tipo=${tipo}&grupo=${input.grupoId}`),
    ),
  )
  return porTipo
    .flat()
    .filter((s) => s.fk_tasignatura === input.asignaturaId && s.fk_tperiodo_evaluacion === input.periodoId)
    .map((s) => s.pk_tsolicitud_aprobacion)
}

/** Rechaza esas solicitudes con `POST /aprobaciones/rechazar-masivo`, en una llamada. */
async function rechazarPlanilla(input: RechazarPlanillaInput, req?: AxiosRequestConfig): Promise<{ rechazadas: number; fallidas: number }> {
  const ids = await idsSolicitudesPlanilla(input)
  if (ids.length === 0) return { rechazadas: 0, fallidas: 0 }

  // Es escritura: `postWriteRows` lleva la Idempotency-Key (`postRows` va como lectura).
  const [fila] = await evalCol.postWriteRows<{ resultado: ResultadoMasivo }>("/aprobaciones/rechazar-masivo", {
    IDS: ids,
    MOTIVO: input.motivo.trim(),
  }, req)
  const { resueltas, fallidas } = fila?.resultado ?? { resueltas: [], fallidas: [] }
  if (resueltas.length === 0 && fallidas.length > 0) throw new Error(fallidas[0].error)
  return { rechazadas: resueltas.length, fallidas: fallidas.length }
}

export function useRechazarPlanillaMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: rechazarPlanillaCola,
    // También con fallidas: las que pasaron ya cambiaron.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: planillaInformeQueryKeyPrefix() })
      queryClient.invalidateQueries({ queryKey: informeGrupoQueryKeyPrefix() })
      queryClient.invalidateQueries({ queryKey: planeadorKeys.all })
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const rechazarPlanillaCola = encolable({
  kind: "reports.rechazarPlanilla",
  entityKey: porId("reports"),
  describe: () => ({ titulo: "Rechazar planilla", detalle: "", ruta: "/app" }),
  invalidates: () => [planeadorKeys.all],
  send: rechazarPlanilla,
})
