import type { AxiosRequestConfig } from "axios"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { altaNueva, encolable, subirArchivos } from "@/lib/offline/outbox/encolable"

import { desenvolver } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"
import { BASE_ACTIVIDADES } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-actividades-query"
import {
  useActividadesMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/use-actividades-mutation"
import type {
  ActividadInput,
  AnularSesionInput,
  CambiarEstadoActividadInput,
  CorregirSesionInput,
  InscribirInput,
  ModificarActividadInput,
  NuevaSesionInput,
  NuevaSesionResultado,
  ResultadoEscritura,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"

// Fase 2 offline: toda escritura se encola sin red y se envía sola al reconectar (`encolable`).
const RUTA = "/app/gestion-estudiantil/actividades-extracurriculares"
const comun = { invalidates: () => clavesAfectadas("actividades") }
const describir = (titulo: string) => () => ({ titulo, detalle: "", ruta: RUTA })

/** `POST /actividades`: crea la actividad y sus grados; devuelve el id. */
const crearActividad = encolable({
  ...comun,
  kind: "actividades.crearActividad",
  entityKey: (p) => altaNueva("actividades", p),
  describe: describir("Nueva actividad extracurricular"),
  send: ({ NOMBRE, ...resto }: ActividadInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(BASE_ACTIVIDADES, { ...resto, NOMBRE: NOMBRE.trim() }, req),
})

export const useCrearActividad = ({ mutationConfig }: MutationCfg<typeof crearActividad> = {}) =>
  useActividadesMutation(crearActividad, mutationConfig)

/** `PUT /actividades/:ID`: sede, jornada, período y estado no cambian. */
const modificarActividad = encolable({
  ...comun,
  kind: "actividades.modificarActividad",
  entityKey: (p) => `actividades:${p.id}`,
  coalesce: (_prev, next) => next,
  describe: describir("Modificar actividad extracurricular"),
  send: ({ id, NOMBRE, ...resto }: ModificarActividadInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_ACTIVIDADES}/${id}`, { ...resto, NOMBRE: NOMBRE.trim() }, req),
})

export const useModificarActividad = ({ mutationConfig }: MutationCfg<typeof modificarActividad> = {}) =>
  useActividadesMutation(modificarActividad, mutationConfig)

/** `PUT /actividades/:ID/estado`: Activar o Inactivar. */
const cambiarEstadoActividad = encolable({
  ...comun,
  kind: "actividades.cambiarEstadoActividad",
  entityKey: (p) => `actividades:${p.id}`,
  describe: describir("Activar o inactivar actividad"),
  send: ({ id, ESTADO }: CambiarEstadoActividadInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_ACTIVIDADES}/${id}/estado`, { ESTADO }, req),
})

export const useCambiarEstadoActividad = ({ mutationConfig }: MutationCfg<typeof cambiarEstadoActividad> = {}) =>
  useActividadesMutation(cambiarEstadoActividad, mutationConfig)

/** `POST /actividades/:ID/participantes`: inscribe una matrícula (409 si el cupo está completo). */
const inscribirEstudiante = encolable({
  ...comun,
  kind: "actividades.inscribirEstudiante",
  entityKey: (p) => `actividades:${p.id}`,
  describe: describir("Inscribir estudiante en actividad"),
  send: ({ id, ...body }: InscribirInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_ACTIVIDADES}/${id}/participantes`, body, req),
})

export const useInscribirEstudiante = ({ mutationConfig }: MutationCfg<typeof inscribirEstudiante> = {}) =>
  useActividadesMutation(inscribirEstudiante, mutationConfig)

/** `PUT /actividades/participantes/:ID/retirar`. */
const retirarParticipante = encolable({
  ...comun,
  kind: "actividades.retirarParticipante",
  entityKey: (p) => `actividades-participante:${p.id}`,
  describe: describir("Retirar participante"),
  send: ({ id }: { id: number }, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_ACTIVIDADES}/participantes/${id}/retirar`, {}, req),
})

export const useRetirarParticipante = ({ mutationConfig }: MutationCfg<typeof retirarParticipante> = {}) =>
  useActividadesMutation(retirarParticipante, mutationConfig)

/** `POST /actividades/:ID/sesiones`: registra la sesión con sus asistentes; en servicio social suma horas. */
const registrarSesion = encolable({
  ...comun,
  kind: "actividades.registrarSesion",
  entityKey: (p) => altaNueva(`actividades:${p.id}:sesion`, p),
  describe: describir("Registrar sesión de actividad"),
  send: async ({ id, OBSERVACION, ...resto }: NuevaSesionInput, req?: AxiosRequestConfig) =>
    // El JSONB llega en la columna `resultado` ({id, asistentes, servicio_social}).
    desenvolver<NuevaSesionResultado>(
      await evalCol.postRow<Record<string, unknown>>(
        `${BASE_ACTIVIDADES}/${id}/sesiones`,
        await subirArchivos({ ...resto, OBSERVACION: OBSERVACION?.trim() || null }, subirSoporteActividad),
        req,
      ),
      "resultado",
      "No se pudo registrar la sesión.",
    ),
})

export const useRegistrarSesion = ({ mutationConfig }: MutationCfg<typeof registrarSesion> = {}) =>
  useActividadesMutation(registrarSesion, mutationConfig)

/** `PUT /actividades/sesiones/:ID`: corrige la sesión con la lista completa de asistentes. */
const corregirSesion = encolable({
  ...comun,
  kind: "actividades.corregirSesion",
  entityKey: (p) => `actividades-sesion:${p.id}`,
  describe: describir("Corregir sesión de actividad"),
  send: async ({ id, OBSERVACION, ...resto }: CorregirSesionInput, req?: AxiosRequestConfig) =>
    desenvolver<NuevaSesionResultado>(
      await evalCol.putRow<Record<string, unknown>>(
        `${BASE_ACTIVIDADES}/sesiones/${id}`,
        await subirArchivos({ ...resto, OBSERVACION: OBSERVACION?.trim() || null }, subirSoporteActividad),
        req,
      ),
      "resultado",
      "No se pudo corregir la sesión.",
    ),
})

export const useCorregirSesion = ({ mutationConfig }: MutationCfg<typeof corregirSesion> = {}) =>
  useActividadesMutation(corregirSesion, mutationConfig)

/** `PUT /actividades/sesiones/:ID/anular`: definitivo; la sesión deja de sumar horas al servicio social. */
const anularSesion = encolable({
  ...comun,
  kind: "actividades.anularSesion",
  entityKey: (p) => `actividades-sesion:${p.id}`,
  describe: describir("Anular sesión de actividad"),
  send: ({ id, MOTIVO }: AnularSesionInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_ACTIVIDADES}/sesiones/${id}/anular`, { MOTIVO: MOTIVO.trim() }, req),
})

export const useAnularSesion = ({ mutationConfig }: MutationCfg<typeof anularSesion> = {}) =>
  useActividadesMutation(anularSesion, mutationConfig)

/** `POST /files/eval-col/.../actividades/soporte` (file-service): devuelve el `pk_tarchivo` del soporte. */
export async function subirSoporteActividad(file: File): Promise<number> {
  const raw = await postMultipart<{ rows?: Record<string, unknown>[] } | Record<string, unknown>>(
    `/eval-col${BASE_ACTIVIDADES}/soporte`,
    {},
    { SOPORTE: file },
  )
  const fila = (raw && "rows" in raw && Array.isArray(raw.rows) ? raw.rows[0] : raw) as Record<string, unknown>
  const pk = fila?.pk_tarchivo ?? Object.values(fila ?? {}).find((v) => typeof v === "number")
  if (typeof pk !== "number") throw new Error("No se pudo cargar el soporte.")
  return pk
}
