import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionKeys } from "@/features/coverage/inscripcion-reservas/api/query/use-configuracion-query"
import {
  INSCRIPCIONES_BASE,
  datos,
  inscripcionesKeys,
} from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import type {
  ModificarGrupoInput,
  ModificarPeriodoInput,
  ResultadoCopia,
} from "@/features/coverage/inscripcion-reservas/api/types/configuracion"

const CONFIG = `${INSCRIPCIONES_BASE}/configuracion`

function modificarGrupo({
  id,
  fechaCierre,
  modoAdmision,
  criterios,
  desempate,
  documentosRequeridos,
}: ModificarGrupoInput, req?: AxiosRequestConfig) {
  return evalCol.put(`${CONFIG}/grupos/${id}`, {
    FECHA_CIERRE: fechaCierre,
    MODO_ADMISION: modoAdmision,
    CRITERIOS: criterios.map(Number),
    DESEMPATE: desempate,
    DOCUMENTOS: documentosRequeridos.map(Number),
  }, req)
}

export function useModificarGrupoAdmision() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: modificarGrupoCola,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: configuracionKeys.all })
      // La lista de inscripciones lee el desempate y la fecha de sorteo del grupo.
      queryClient.invalidateQueries({ queryKey: inscripcionesKeys.all })
    },
  })
}

type ItemCopia = { id: number; periodo: string; motivo?: string }

async function copiarPeriodo({
  id,
  destinos,
}: {
  id: string
  destinos: string[]
}, req?: AxiosRequestConfig): Promise<ResultadoCopia> {
  const r = datos(
    await evalCol.postRow<{ datos: { copiados: ItemCopia[]; noCopiados: ItemCopia[] } }>(
      `${CONFIG}/periodos/${id}/copiar`,
      {
        DESTINOS: destinos.map(Number),
      }, req),
  )
  return {
    copiados: r.copiados.map((c) => ({ id: String(c.id), periodo: c.periodo })),
    noCopiados: r.noCopiados.map((c) => ({
      id: String(c.id),
      periodo: c.periodo,
      motivo: c.motivo ?? "",
    })),
  }
}

/** Copia liberación, traslados, plazo y confirmación del período origen a los destinos. */
export function useCopiarConfigPeriodo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: copiarPeriodoCola,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: configuracionKeys.all }),
  })
}

function modificarPeriodo({
  id,
  fechaLiberacionReservas,
  modoTraslado,
  plazoRespuestaTraslado,
  requiereConfirmacionAcudiente,
}: ModificarPeriodoInput, req?: AxiosRequestConfig) {
  return evalCol.put(`${CONFIG}/periodos/${id}`, {
    FECHA_LIBERACION_RESERVAS: fechaLiberacionReservas,
    MODO_TRASLADO: modoTraslado,
    PLAZO_RESPUESTA_TRASLADO: plazoRespuestaTraslado,
    REQUIERE_CONFIRMACION_ACUDIENTE: requiereConfirmacionAcudiente,
  }, req)
}

export function useModificarPeriodoInscripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: modificarPeriodoCola,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: configuracionKeys.all }),
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const modificarGrupoCola = encolable({
  kind: "cobertura.modificarGrupo",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Modificar grupo", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [configuracionKeys.all, inscripcionesKeys.all],
  send: modificarGrupo,
})

const copiarPeriodoCola = encolable({
  kind: "cobertura.copiarPeriodo",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Copiar periodo", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [configuracionKeys.all, inscripcionesKeys.all],
  send: copiarPeriodo,
})

const modificarPeriodoCola = encolable({
  kind: "cobertura.modificarPeriodo",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Modificar periodo", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [configuracionKeys.all, inscripcionesKeys.all],
  send: modificarPeriodo,
})
