import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import type { MutationConfig } from "@/lib/react-query"

import { clavesAfectadas, invalidarModulos } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"
import type {
  AccionInput,
  CasoDatosInput,
  EstudianteInput,
  InvolucradoInput,
} from "@/features/gestion-estudiantil/convivencia/api/types"

const BASE = "/gestion-estudiantil/convivencia"
const caso = (id: number) => `${BASE}/casos/${id}`

/** `POST /soporte` (file-service): devuelve el `pk_tarchivo` que se manda como FK del soporte. */
export async function subirSoporteConvivencia(file: File): Promise<number> {
  const raw = await postMultipart<{ rows?: Record<string, unknown>[] } | Record<string, unknown>>(
    `/eval-col${BASE}/soporte`,
    {},
    { SOPORTE: file },
  )
  const fila = (raw && "rows" in raw && Array.isArray(raw.rows) ? raw.rows[0] : raw) as Record<string, unknown>
  const pk = fila?.pk_tarchivo ?? Object.values(fila ?? {}).find((v) => typeof v === "number")
  if (typeof pk !== "number") throw new Error("No se pudo cargar el soporte.")
  return pk
}

const subirTodos = (files: File[]) => Promise.all(files.map(subirSoporteConvivencia))

export interface CrearCasoInput {
  datos: CasoDatosInput
  tipoId: number
  soporte: File | null
  estudiantes: EstudianteInput[]
  involucrados: InvolucradoInput[]
}

async function crearCaso(input: CrearCasoInput, req?: AxiosRequestConfig) {
  const soporte = input.soporte ? await subirSoporteConvivencia(input.soporte) : input.datos.FK_ARCHIVO_SOPORTE
  return evalCol.postRow<{ id?: number } & Record<string, unknown>>(`${BASE}/casos`, {
    ...input.datos,
    FK_ARCHIVO_SOPORTE: soporte,
    FK_TLV_TIPO: input.tipoId,
    ESTUDIANTES: input.estudiantes,
    INVOLUCRADOS: input.involucrados,
  }, req)
}

export interface ActualizarCasoInput {
  casoId: number
  datos: CasoDatosInput
  soporte: File | null
  motivoCorreccion: string | null
  /** Cambios del constructor frente a lo guardado: van por sus endpoints propios. */
  estudiantesNuevos: EstudianteInput[]
  estudiantesQuitados: number[]
  rolesCambiados: { id: number; fk_tlv_rol: number }[]
  involucradosNuevos: InvolucradoInput[]
  involucradosQuitados: number[]
}

async function actualizarCaso(input: ActualizarCasoInput, req?: AxiosRequestConfig) {
  const soporte = input.soporte ? await subirSoporteConvivencia(input.soporte) : input.datos.FK_ARCHIVO_SOPORTE
  await evalCol.putRow(caso(input.casoId), {
    ...input.datos,
    FK_ARCHIVO_SOPORTE: soporte,
    MOTIVO_CORRECCION: input.motivoCorreccion,
  }, req)
  // Primero se agrega y luego se quita: el mínimo de involucrados (Regla 12) se valida en cada paso.
  for (const e of input.estudiantesNuevos)
    await evalCol.postRow(`${caso(input.casoId)}/estudiantes`, { FK_MATRICULA: e.fk_matricula, FK_TLV_ROL: e.fk_tlv_rol }, req)
  for (const r of input.rolesCambiados)
    await evalCol.patchRow(`${caso(input.casoId)}/estudiantes/${r.id}`, { FK_TLV_ROL: r.fk_tlv_rol }, req)
  for (const i of input.involucradosNuevos)
    await evalCol.postRow(`${caso(input.casoId)}/involucrados`, {
      FK_TLV_TIPO_INVOLUCRADO: i.fk_tlv_tipo_involucrado,
      FK_FUNCIONARIO: i.fk_funcionario,
      NOMBRE: i.nombre,
      FK_TLV_TIPO_DOCUMENTO: i.fk_tlv_tipo_documento,
      NUMERO_DOCUMENTO: i.numero_documento,
      FK_TLV_ROL: i.fk_tlv_rol,
    }, req)
  for (const id of input.estudiantesQuitados) await evalCol.postRow(`${caso(input.casoId)}/estudiantes/${id}/quitar`, {}, req)
  for (const id of input.involucradosQuitados) await evalCol.postRow(`${caso(input.casoId)}/involucrados/${id}/quitar`, {}, req)
  return input.casoId
}

async function registrarAccion({ casoId, soportes, ...body }: AccionInput & { soportes: File[] }, req?: AxiosRequestConfig) {
  const archivos = soportes.length ? await subirTodos(soportes) : null
  return evalCol.postRow(`${caso(casoId)}/acciones`, { ...body, FK_ARCHIVOS: archivos }, req)
}

export interface CorregirFechasInput {
  casoId: number
  FECHA_CONOCIMIENTO: string
  FECHA_HECHOS_CONOCIDA: boolean
  FECHA_HECHOS: string | null
  HORA_HECHOS_CONOCIDA: boolean | null
  HORA_HECHOS: string | null
  MOTIVO: string
}

/** `POST /casos/:ID/fechas`: solo fechas, hora y motivo (no reenvía el resto del caso como el PUT). */
const corregirFechas = ({ casoId, ...body }: CorregirFechasInput, req?: AxiosRequestConfig) => evalCol.postRow(`${caso(casoId)}/fechas`, body, req)

const asignarGestor = (i: { casoId: number; funcionarioId: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${caso(i.casoId)}/gestor`, { FK_FUNCIONARIO: i.funcionarioId }, req)

export interface CambiarTipoInput {
  casoId: number
  FK_TLV_TIPO: number
  MOTIVO: string
  TIPOS_DANO: number[] | null
  FK_TLV_TIPO_AGRESION: number | null
  SITUACION_REPETITIVA: boolean | null
  SECUELAS_FISICAS: boolean | null
}

const cambiarTipo = ({ casoId, ...body }: CambiarTipoInput, req?: AxiosRequestConfig) => evalCol.postRow(`${caso(casoId)}/tipo`, body, req)

const cerrarCaso = (i: { casoId: number; resumen: string }, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${caso(i.casoId)}/cerrar`, { RESUMEN: i.resumen.trim() }, req)

const anularCaso = (i: { casoId: number; motivo: string }, req?: AxiosRequestConfig) =>
  evalCol.postRow(`${caso(i.casoId)}/anular`, { MOTIVO: i.motivo.trim() }, req)

/** Toda escritura invalida el feature entero: listado, detalle, pasos y gestores cuelgan de `convivenciaKeys.all`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function useConvivenciaMutation<F extends (input: any) => Promise<any>>(fn: F, mutationConfig?: MutationConfig<F>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  const { onSuccess, onError, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    ...rest,
    onError: (...args) => {
      // Modificar hace varias llamadas: si una falla, lo ya guardado tiene que verse antes de reintentar.
      invalidarModulos(queryClient, "convivencia")
      onError?.(...args)
    },
    onSuccess: (...args) => {
      invalidarModulos(queryClient, "convivencia")
      onSuccess?.(...args)
      avisarSiEncolado(args[0])
    },
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cfg<F extends (...args: any) => Promise<any>> = { mutationConfig?: MutationConfig<F> }


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const crearCasoCola = encolable({
  kind: "convivencia.crearCaso",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Crear caso", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: crearCaso,
})

const actualizarCasoCola = encolable({
  kind: "convivencia.actualizarCaso",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Actualizar caso", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: actualizarCaso,
})

const registrarAccionCola = encolable({
  kind: "convivencia.registrarAccion",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Registrar acción", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: registrarAccion,
})

const corregirFechasCola = encolable({
  kind: "convivencia.corregirFechas",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Corregir fechas", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: corregirFechas,
})

const asignarGestorCola = encolable({
  kind: "convivencia.asignarGestor",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Asignar gestor", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: asignarGestor,
})

const cambiarTipoCola = encolable({
  kind: "convivencia.cambiarTipo",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Cambiar tipo", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: cambiarTipo,
})

const cerrarCasoCola = encolable({
  kind: "convivencia.cerrarCaso",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Cerrar caso", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: cerrarCaso,
})

const anularCasoCola = encolable({
  kind: "convivencia.anularCaso",
  entityKey: porId("convivencia"),
  describe: () => ({ titulo: "Anular caso", detalle: "", ruta: "/app/gestion-estudiantil/convivencia" }),
  invalidates: () => clavesAfectadas("convivencia"),
  send: anularCaso,
})

export const useCrearCaso = ({ mutationConfig }: Cfg<typeof crearCasoCola> = {}) =>
  useConvivenciaMutation(crearCasoCola, mutationConfig)
export const useActualizarCaso = ({ mutationConfig }: Cfg<typeof actualizarCasoCola> = {}) =>
  useConvivenciaMutation(actualizarCasoCola, mutationConfig)
export const useRegistrarAccion = ({ mutationConfig }: Cfg<typeof registrarAccionCola> = {}) =>
  useConvivenciaMutation(registrarAccionCola, mutationConfig)
export const useCorregirFechasCaso = ({ mutationConfig }: Cfg<typeof corregirFechasCola> = {}) =>
  useConvivenciaMutation(corregirFechasCola, mutationConfig)
export const useAsignarGestor = ({ mutationConfig }: Cfg<typeof asignarGestorCola> = {}) =>
  useConvivenciaMutation(asignarGestorCola, mutationConfig)
export const useCambiarTipo = ({ mutationConfig }: Cfg<typeof cambiarTipoCola> = {}) =>
  useConvivenciaMutation(cambiarTipoCola, mutationConfig)
export const useCerrarCaso = ({ mutationConfig }: Cfg<typeof cerrarCasoCola> = {}) =>
  useConvivenciaMutation(cerrarCasoCola, mutationConfig)
export const useAnularCaso = ({ mutationConfig }: Cfg<typeof anularCasoCola> = {}) =>
  useConvivenciaMutation(anularCasoCola, mutationConfig)
