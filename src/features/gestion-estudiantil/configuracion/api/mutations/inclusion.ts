import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"

import { evalCol } from "@/lib/eval-col-client"
import { encolable } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import type { PlazosInclusion } from "@/features/gestion-estudiantil/configuracion/api/inclusion-types"
import { RUTA_INCLUSION } from "@/features/gestion-estudiantil/configuracion/api/query/use-inclusion-query"
import { configuracionKeys } from "@/features/gestion-estudiantil/configuracion/api/query-keys"

const RUTA = "/app/gestion-estudiantil/configuracion"

const cuerpo = (p: PlazosInclusion) => ({
  DIAS_AVISO_PIAR: p.diasAvisoPiar,
  DIAS_ATENCION_ESCALADO: p.diasAtencionEscalado,
  DIAS_HISTORIA_SIN_ACTUALIZAR: p.diasHistoriaSinActualizar,
  DIAS_CONFIRMAR_RECEPCION: p.diasConfirmarRecepcion,
})

type Input = PlazosInclusion & { establecimiento: number }

const guardarInclusion = encolable({
  kind: "configuracion.inclusion",
  entityKey: (i: Input) => `configuracion-inclusion:${i.establecimiento}`,
  coalesce: (_prev, next) => next,
  describe: () => ({ titulo: "Parámetros de inclusión", detalle: "", ruta: RUTA }),
  invalidates: () => [configuracionKeys.all],
  send: (i: Input, req?: AxiosRequestConfig) => evalCol.putRow(RUTA_INCLUSION, { ESTABLECIMIENTO: i.establecimiento, ...cuerpo(i) }, req),
})

const guardarInclusionTerritorial = encolable({
  kind: "configuracion.inclusionTerritorial",
  entityKey: (_i: PlazosInclusion) => "configuracion-inclusion-territorial",
  coalesce: (_prev, next) => next,
  describe: () => ({ titulo: "Predeterminados de inclusión de la entidad territorial", detalle: "", ruta: RUTA }),
  invalidates: () => [configuracionKeys.all],
  send: (i: PlazosInclusion, req?: AxiosRequestConfig) => evalCol.putRow(`${RUTA_INCLUSION}/territorial`, cuerpo(i), req),
})

/** `PUT /parametros-inclusion`: los cuatro plazos; guardar deja el establecimiento «ajustado» aunque iguale a la entidad. */
export function useGuardarInclusion() {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: guardarInclusion,
    networkMode: "always",
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: configuracionKeys.all })
      avisarSiEncolado(r)
    },
  })
}

/** `PUT /parametros-inclusion/territorial`: rige de inmediato para los establecimientos sin ajuste propio. */
export function useGuardarInclusionTerritorial() {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: guardarInclusionTerritorial,
    networkMode: "always",
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: configuracionKeys.all })
      avisarSiEncolado(r)
    },
  })
}
