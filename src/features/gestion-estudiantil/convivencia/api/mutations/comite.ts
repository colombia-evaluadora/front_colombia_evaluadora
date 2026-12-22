import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { ConvocatoriaInput, IntegranteInput, SesionInput } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { subirSoporteConvivencia } from "@/features/gestion-estudiantil/convivencia/api/mutations/casos"
import { comiteKeys, convivenciaKeys } from "@/features/gestion-estudiantil/convivencia/api/query-keys"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

const BASE = "/gestion-estudiantil/convivencia/comite"

export interface CrearComiteInput {
  FK_PERIODO: number
  FK_TLV_CRITERIO_QUORUM?: number | null
  COPIAR_DE_PERIODO?: number | null
  INTEGRANTES: IntegranteInput[]
}

const crearComite = (i: CrearComiteInput, req?: AxiosRequestConfig) => evalCol.postRow<{ id?: number } & Record<string, unknown>>(BASE, i, req)

/** `PUT /comite/:ID`: cambia el criterio de quórum (recalcula el de todas sus sesiones). */
const actualizarComite = ({ comiteId, ...body }: { comiteId: number; FK_TLV_CRITERIO_QUORUM: number }, req?: AxiosRequestConfig) =>
  evalCol.putRow(`${BASE}/${comiteId}`, body, req)

export interface AgregarIntegranteInput {
  comiteId: number
  FK_TLV_CARGO: number
  FK_FUNCIONARIO?: number | null
  FK_MATRICULA?: number | null
  NOMBRE?: string | null
  DESDE?: string | null
}

const agregarIntegrante = ({ comiteId, ...body }: AgregarIntegranteInput, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${BASE}/${comiteId}/integrantes`, body, req)

export interface ReemplazarIntegranteInput {
  integranteId: number
  FK_FUNCIONARIO?: number | null
  FK_MATRICULA?: number | null
  NOMBRE?: string | null
  DESDE: string
}

const reemplazarIntegrante = ({ integranteId, ...body }: ReemplazarIntegranteInput, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${BASE}/integrantes/${integranteId}/reemplazar`, body, req)

const quitarIntegrante = (i: { integranteId: number }, req?: AxiosRequestConfig) => evalCol.postRow(`${BASE}/integrantes/${i.integranteId}/quitar`, {}, req)

/** Los adjuntos nuevos se suben primero (file-service) y viajan como pk en `ADJUNTOS`, tras los ya guardados. */
type SesionConArchivos = SesionInput & { NUEVOS: File[] }

async function conAdjuntos({ NUEVOS, ...body }: SesionConArchivos): Promise<SesionInput> {
  const subidos = await Promise.all(NUEVOS.map(subirSoporteConvivencia))
  return { ...body, ADJUNTOS: [...(body.ADJUNTOS ?? []), ...subidos] }
}

const crearSesion = async ({ comiteId, ...input }: SesionConArchivos & { comiteId: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<{ id?: number } & Record<string, unknown>>(`${BASE}/${comiteId}/sesiones`, await conAdjuntos(input), req)

const actualizarSesion = async ({ sesionId, ...input }: SesionConArchivos & { sesionId: number }, req?: AxiosRequestConfig) =>
  evalCol.putRow(`${BASE}/sesiones/${sesionId}`, await conAdjuntos(input), req)

/** Convocatoria: convocar, modificar, cancelar y registrar la sesión. Avisan a los integrantes: no se encolan sin red. */
const convocar = ({ comiteId, ...body }: ConvocatoriaInput & { comiteId: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<{ id?: number } & Record<string, unknown>>(`${BASE}/${comiteId}/convocatorias`, body, req)

const actualizarConvocatoria = ({ sesionId, ...body }: ConvocatoriaInput & { sesionId: number }, req?: AxiosRequestConfig) =>
  evalCol.putRow(`${BASE}/convocatorias/${sesionId}`, body, req)

const cancelarConvocatoria = ({ sesionId, ...body }: { sesionId: number; MOTIVO: string }, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${BASE}/convocatorias/${sesionId}/cancelar`, body, req)

const registrarDesdeConvocatoria = async ({ sesionId, ...input }: SesionConArchivos & { sesionId: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<{ id?: number } & Record<string, unknown>>(`${BASE}/convocatorias/${sesionId}/sesion`, await conAdjuntos(input), req)

/**
 * Las del Comité invalidan solo su clave. Una sesión además cambia lo que muestran los casos
 * (`sesiones_comite`, `seguimiento_vencido`), así que refresca listados y detalles, no pasos ni gestores.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function useComiteMutation<F extends (input: any) => Promise<any>>(fn: F, tocaCasos: boolean, mutationConfig?: MutationConfig<F>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: comiteKeys.all })
      if (tocaCasos) {
        queryClient.invalidateQueries({ queryKey: convivenciaKeys.listas })
        queryClient.invalidateQueries({ queryKey: convivenciaKeys.detalles })
      }
      onSuccess?.(...args)
      avisarSiEncolado(args[0])
    },
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cfg<F extends (...args: any) => Promise<any>> = { mutationConfig?: MutationConfig<F> }


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const crearComiteCola = encolable({
  kind: "convivencia.crearComite",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Crear comité", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: crearComite,
})

const actualizarComiteCola = encolable({
  kind: "convivencia.actualizarComite",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Actualizar comité", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: actualizarComite,
})

const agregarIntegranteCola = encolable({
  kind: "convivencia.agregarIntegrante",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Agregar integrante", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: agregarIntegrante,
})

const reemplazarIntegranteCola = encolable({
  kind: "convivencia.reemplazarIntegrante",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Reemplazar integrante", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: reemplazarIntegrante,
})

const quitarIntegranteCola = encolable({
  kind: "convivencia.quitarIntegrante",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Quitar integrante", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: quitarIntegrante,
})

const crearSesionCola = encolable({
  kind: "convivencia.crearSesion",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Crear sesión", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: crearSesion,
})

const actualizarSesionCola = encolable({
  kind: "convivencia.actualizarSesion",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Actualizar sesión", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: actualizarSesion,
})

export const useCrearComiteMutation = ({ mutationConfig }: Cfg<typeof crearComiteCola> = {}) =>
  useComiteMutation(crearComiteCola, false, mutationConfig)
export const useActualizarComiteMutation = ({ mutationConfig }: Cfg<typeof actualizarComiteCola> = {}) =>
  useComiteMutation(actualizarComiteCola, false, mutationConfig)
export const useAgregarIntegranteMutation = ({ mutationConfig }: Cfg<typeof agregarIntegranteCola> = {}) =>
  useComiteMutation(agregarIntegranteCola, false, mutationConfig)
export const useReemplazarIntegranteMutation = ({ mutationConfig }: Cfg<typeof reemplazarIntegranteCola> = {}) =>
  useComiteMutation(reemplazarIntegranteCola, false, mutationConfig)
export const useQuitarIntegranteMutation = ({ mutationConfig }: Cfg<typeof quitarIntegranteCola> = {}) =>
  useComiteMutation(quitarIntegranteCola, false, mutationConfig)
export const useCrearSesionMutation = ({ mutationConfig }: Cfg<typeof crearSesionCola> = {}) =>
  useComiteMutation(crearSesionCola, true, mutationConfig)
export const useActualizarSesionMutation = ({ mutationConfig }: Cfg<typeof actualizarSesionCola> = {}) =>
  useComiteMutation(actualizarSesionCola, true, mutationConfig)
export const useConvocarMutation = ({ mutationConfig }: Cfg<typeof convocar> = {}) => useComiteMutation(convocar, false, mutationConfig)
export const useActualizarConvocatoriaMutation = ({ mutationConfig }: Cfg<typeof actualizarConvocatoria> = {}) =>
  useComiteMutation(actualizarConvocatoria, false, mutationConfig)
export const useCancelarConvocatoriaMutation = ({ mutationConfig }: Cfg<typeof cancelarConvocatoria> = {}) =>
  useComiteMutation(cancelarConvocatoria, false, mutationConfig)
export const useRegistrarDesdeConvocatoriaMutation = ({ mutationConfig }: Cfg<typeof registrarDesdeConvocatoria> = {}) =>
  useComiteMutation(registrarDesdeConvocatoria, true, mutationConfig)
