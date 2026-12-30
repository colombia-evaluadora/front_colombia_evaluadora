import { evalCol } from "@/lib/eval-col-client"
import { downloadReport } from "@/lib/report-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { subirSoporteReintegracion } from "@/features/gestion-estudiantil/reintegracion/api/mutations/intervenciones"
import type { CasoDatosInput } from "@/features/gestion-estudiantil/convivencia/api/types"
import { desenvolver } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { BASE_REINTEGRACION } from "@/features/gestion-estudiantil/reintegracion/api/query/use-casos-query"
import {
  useReintegracionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/reintegracion/api/mutations/use-reintegracion-mutation"
import type {
  AbrirCasoInput,
  AsignarCasoInput,
  CambiarEstadoInput,
  CerrarCasoInput,
  CerrarCasoResultado,
  MarcarSimpadeInput,
  ModificarCasoInput,
  ResultadoEscritura,
  ValidarCasoInput,
} from "@/features/gestion-estudiantil/reintegracion/api/types"

const casoUrl = (id: number, accion = "") => `${BASE_REINTEGRACION}/casos/${id}${accion}`

/** `POST /casos`: apertura manual; 409 si el estudiante ya tiene un caso abierto. */
const abrirCaso = ({ MOTIVO, ...resto }: AbrirCasoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_REINTEGRACION}/casos`, { ...resto, MOTIVO: MOTIVO.trim() }, req)

export const useAbrirCaso = ({ mutationConfig }: MutationCfg<typeof abrirCasoCola> = {}) =>
  useReintegracionMutation(abrirCasoCola, mutationConfig)

/** `PUT /casos/:ID`: alta complejidad, razones del abandono y observaciones del profesional. */
const modificarCaso = ({ id, ...body }: ModificarCasoInput, req?: AxiosRequestConfig) => evalCol.putRow<ResultadoEscritura>(casoUrl(id), body, req)

export const useModificarCaso = ({ mutationConfig }: MutationCfg<typeof modificarCasoCola> = {}) =>
  useReintegracionMutation(modificarCasoCola, mutationConfig)

/** `POST /casos/:ID/asignar`: asigna o reasigna al Profesional de trabajo social. */
const asignarCaso = ({ id, FK_PROFESIONAL }: AsignarCasoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(casoUrl(id, "/asignar"), { FK_PROFESIONAL }, req)

export const useAsignarCaso = ({ mutationConfig }: MutationCfg<typeof asignarCasoCola> = {}) =>
  useReintegracionMutation(asignarCasoCola, mutationConfig)

/** `POST /casos/:ID/estado`: solo entre `estados_siguientes`; Diagnóstico exige razones. */
const cambiarEstado = ({ id, ...body }: CambiarEstadoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(casoUrl(id, "/estado"), body, req)

export const useCambiarEstado = ({ mutationConfig }: MutationCfg<typeof cambiarEstadoCola> = {}) =>
  useReintegracionMutation(cambiarEstadoCola, mutationConfig)

/** `POST /casos/:ID/validar`: VALIDAR pasa a Intervención; DEVOLVER exige observación de 10 a 500. */
const validarCaso = ({ id, DECISION, OBSERVACION }: ValidarCasoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(casoUrl(id, "/validar"), { DECISION, OBSERVACION: OBSERVACION?.trim() || null }, req)

export const useValidarCaso = ({ mutationConfig }: MutationCfg<typeof validarCasoCola> = {}) =>
  useReintegracionMutation(validarCasoCola, mutationConfig)

/** `POST /casos/:ID/aprobar-reingreso`: solo autoriza el regreso; no matricula. */
const aprobarReingreso = ({ id }: { id: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(casoUrl(id, "/aprobar-reingreso"), {}, req)

export const useAprobarReingreso = ({ mutationConfig }: MutationCfg<typeof aprobarReingresoCola> = {}) =>
  useReintegracionMutation(aprobarReingresoCola, mutationConfig)

/** `POST /casos/:ID/cerrar` → `datos` `{id, fk_caso_nuevo}`; con Reevaluación abre un caso nuevo vinculado. */
const cerrarCaso = async ({ id, FK_MOTIVO }: CerrarCasoInput, req?: AxiosRequestConfig) =>
  desenvolver<CerrarCasoResultado>(
    await evalCol.postRow<Record<string, unknown>>(casoUrl(id, "/cerrar"), { FK_MOTIVO: FK_MOTIVO ?? null }, req),
    "datos",
    "No se pudo cerrar el caso.",
  )

export const useCerrarCaso = ({ mutationConfig }: MutationCfg<typeof cerrarCasoCola> = {}) =>
  useReintegracionMutation(cerrarCasoCola, mutationConfig)

export interface AbrirConvivenciaInput {
  casoId: number
  /** Los mismos datos que `POST /convivencia/casos` (sin estudiantes). */
  datos: CasoDatosInput
  tipoId: number
  /** pk de `ROL_SITUACION` del estudiante del caso. */
  rolId: number
  soporte: File | null
}

/**
 * `POST /casos/:ID/caso-convivencia`: mismos campos que `POST /convivencia/casos`; el soporte, si hay, se sube
 * primero a file-service y viaja como `FK_ARCHIVO_SOPORTE`. Responde el id del caso de convivencia.
 */
const abrirConvivencia = async ({ casoId, datos, tipoId, rolId, soporte }: AbrirConvivenciaInput, req?: AxiosRequestConfig) => {
  // La subida de Convivencia exige CONVIVENCIA/CREAR, que Trabajo social no tiene.
  const archivo = soporte ? await subirSoporteReintegracion(soporte) : datos.FK_ARCHIVO_SOPORTE
  return evalCol.postRow<ResultadoEscritura>(casoUrl(casoId, "/caso-convivencia"), {
    ...datos,
    FK_ARCHIVO_SOPORTE: archivo,
    FK_TLV_TIPO: tipoId,
    FK_TLV_ROL: rolId,
    INVOLUCRADOS: [],
  }, req)
}

export const useAbrirConvivencia = ({ mutationConfig }: MutationCfg<typeof abrirConvivenciaCola> = {}) =>
  useReintegracionMutation(abrirConvivenciaCola, mutationConfig)

/** Genera el acta (asigna su número la primera vez) y descarga el PDF: `POST /reportes/reintegracion-acta-retiro`. */
const descargarActa = async ({ id }: { id: number }) => {
  const r = await downloadReport("reintegracion-acta-retiro", { format: "pdf", filters: { FK_CASO: id } })
  if (r.status === "error") throw new Error(r.message)
  return r
}

export const useDescargarActa = ({ mutationConfig }: MutationCfg<typeof descargarActa> = {}) =>
  useReintegracionMutation(descargarActa, mutationConfig)

/** `POST /casos/:ID/simpade`: fecha de ingreso (no posterior a hoy) y quién digitó (por defecto, quien marca). */
const marcarSimpade = ({ id, FECHA, FK_DIGITADO_POR }: MarcarSimpadeInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(casoUrl(id, "/simpade"), { FECHA, FK_DIGITADO_POR: FK_DIGITADO_POR ?? null }, req)

export const useMarcarSimpade = ({ mutationConfig }: MutationCfg<typeof marcarSimpadeCola> = {}) =>
  useReintegracionMutation(marcarSimpadeCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const abrirCasoCola = encolable({
  kind: "reintegracion.abrirCaso",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Abrir caso", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: abrirCaso,
})

const modificarCasoCola = encolable({
  kind: "reintegracion.modificarCaso",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Modificar caso", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: modificarCaso,
})

const asignarCasoCola = encolable({
  kind: "reintegracion.asignarCaso",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Asignar caso", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: asignarCaso,
})

const cambiarEstadoCola = encolable({
  kind: "reintegracion.cambiarEstado",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Cambiar estado", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: cambiarEstado,
})

const validarCasoCola = encolable({
  kind: "reintegracion.validarCaso",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Validar caso", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: validarCaso,
})

const aprobarReingresoCola = encolable({
  kind: "reintegracion.aprobarReingreso",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Aprobar reingreso", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: aprobarReingreso,
})

const cerrarCasoCola = encolable({
  kind: "reintegracion.cerrarCaso",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Cerrar caso", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: cerrarCaso,
})

const abrirConvivenciaCola = encolable({
  kind: "reintegracion.abrirConvivencia",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Abrir convivencia", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: abrirConvivencia,
})


const marcarSimpadeCola = encolable({
  kind: "reintegracion.marcarSimpade",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Marcar ingreso al SIMPADE", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: marcarSimpade,
})
