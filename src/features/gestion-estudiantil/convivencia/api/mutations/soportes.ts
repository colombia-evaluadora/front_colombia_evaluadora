import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { convivenciaKeys } from "@/features/gestion-estudiantil/convivencia/api/query-keys"
import { subirSoporteConvivencia } from "@/features/gestion-estudiantil/convivencia/api/mutations/casos"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

const BASE = "/gestion-estudiantil/convivencia"

export interface AgregarSoporteInput {
  accionId: number
  /** Sin archivo, solo vincula al caso un soporte ya existente. */
  archivo?: File
  /** También lo deja como soporte del caso. */
  vincularCaso?: boolean
}

async function agregarSoporte({ accionId, archivo, vincularCaso }: AgregarSoporteInput, req?: AxiosRequestConfig) {
  const fkArchivo = archivo ? await subirSoporteConvivencia(archivo) : null
  return evalCol.postRow(`${BASE}/acciones/${accionId}/soportes`, { FK_ARCHIVO: fkArchivo, VINCULAR_CASO: vincularCaso ?? false }, req)
}

export interface SustituirSoporteInput {
  soporteId: number
  archivo: File
  motivo: string
}

async function sustituirSoporte({ soporteId, archivo, motivo }: SustituirSoporteInput, req?: AxiosRequestConfig) {
  const fkArchivo = await subirSoporteConvivencia(archivo)
  return evalCol.postRow(`${BASE}/soportes/${soporteId}/sustituir`, { FK_ARCHIVO: fkArchivo, MOTIVO: motivo.trim() }, req)
}

const retirarSoporte = (i: { soporteId: number; motivo: string }, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${BASE}/soportes/${i.soporteId}/retirar`, { MOTIVO: i.motivo.trim() }, req)

/** Un soporte cambia el historial de la acción y el detalle del caso (soportes de cada acción), no el listado. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function useSoporteMutation<F extends (input: any) => Promise<any>>(fn: F, mutationConfig?: MutationConfig<F>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: [...convivenciaKeys.all, "soportes"] })
      queryClient.invalidateQueries({ queryKey: convivenciaKeys.detalles })
      onSuccess?.(...args)
      avisarSiEncolado(args[0])
    },
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cfg<F extends (...args: any) => Promise<any>> = { mutationConfig?: MutationConfig<F> }


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const agregarSoporteCola = encolable({
  kind: "convivencia.agregarSoporte",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Agregar soporte", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: agregarSoporte,
})

const sustituirSoporteCola = encolable({
  kind: "convivencia.sustituirSoporte",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Sustituir soporte", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: sustituirSoporte,
})

const retirarSoporteCola = encolable({
  kind: "convivencia.retirarSoporte",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Retirar soporte", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: retirarSoporte,
})

export const useAgregarSoporteMutation = ({ mutationConfig }: Cfg<typeof agregarSoporteCola> = {}) =>
  useSoporteMutation(agregarSoporteCola, mutationConfig)
export const useSustituirSoporteMutation = ({ mutationConfig }: Cfg<typeof sustituirSoporteCola> = {}) =>
  useSoporteMutation(sustituirSoporteCola, mutationConfig)
export const useRetirarSoporteMutation = ({ mutationConfig }: Cfg<typeof retirarSoporteCola> = {}) =>
  useSoporteMutation(retirarSoporteCola, mutationConfig)
