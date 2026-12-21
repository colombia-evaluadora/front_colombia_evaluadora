import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { useMutacion } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { subirSoporteDesempeno } from "@/features/evaluacion-desempeno/api/mutations/soporte"
import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toResultadoRegistro, type CompetenciaBorradorBody, type RegistroValoracionRow } from "@/features/evaluacion-desempeno/api/rows"
import type { EstadoAccionPlan, TipoNotificacion } from "@/features/evaluacion-desempeno/api/types"

/**
 * Escrituras de la parte 3b de la ficha (contrato §4.6 a §4.9). Todas invalidan `evaluaciones.all`: registrar la
 * valoración final o notificar cambian el estado, las pestañas, la etapa y los pendientes del listado y del resumen.
 */
const EVAL = `${BASE_DESEMPENO}/evaluaciones`
const TODO = desempenoKeys.evaluaciones.all

/** Lo que se escribe de una competencia (valoración o preliminar): el puntaje va vacío mientras no se escriba. */
export interface CompetenciaEscrita {
  competenciaId: number
  puntaje: string
  sustento: string
  evidencias: number[]
}

export const aCompetenciasBody = (competencias: CompetenciaEscrita[]): CompetenciaBorradorBody[] =>
  competencias.map((c) => ({
    FK_COMPETENCIA: c.competenciaId,
    PUNTAJE: c.puntaje === "" ? null : Number(c.puntaje),
    SUSTENTO: c.sustento.trim(),
    EVIDENCIAS: c.evidencias,
  }))

// --- Valoración (D.2.FIC.5, 6, 6a y 15) ------------------------------------------------------------------------

export interface BorradorValoracion {
  competencias: CompetenciaEscrita[]
  observaciones: string
}

const cuerpoBorrador = (b: BorradorValoracion) => ({
  COMPETENCIAS: aCompetenciasBody(b.competencias),
  OBSERVACIONES_GENERALES: b.observaciones.trim() || null,
})

/** Guarda el borrador de una valoración (solo lo ve el evaluador). El back devuelve lo recalculado. */
export const guardarBorradorValoracion = (v: { valoracionId: number; borrador: BorradorValoracion }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/valoraciones/${v.valoracionId}/borrador`, cuerpoBorrador(v.borrador))

export const useGuardarBorradorValoracion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarBorradorValoracion> } = {}) =>
  useMutacion(guardarBorradorValoracion, TODO, mutationConfig)

/**
 * Registra la valoración (D.2.FIC.6 y 6a). Si hay cambios sin guardar, primero guarda el borrador: lo que se registra
 * es lo que ve el evaluador en pantalla. Queda registrada y no se modifica (Regla 17).
 */
export async function registrarValoracion(v: { valoracionId: number; borrador: BorradorValoracion | null }) {
  if (v.borrador) await guardarBorradorValoracion({ valoracionId: v.valoracionId, borrador: v.borrador })
  return evalCol.postRow<RegistroValoracionRow>(`${BASE_DESEMPENO}/valoraciones/${v.valoracionId}/registrar`).then(toResultadoRegistro)
}

export const useRegistrarValoracion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof registrarValoracion> } = {}) =>
  useMutacion(registrarValoracion, TODO, mutationConfig)

/** Copia la preliminar del apoyo al borrador del evaluador (D.2.FIC.20c); reemplaza lo que hubiera. */
export const usarPreliminarComoBase = (valoracionId: number) =>
  evalCol.postRow<{ id: number; autor: string }>(`${BASE_DESEMPENO}/valoraciones/${valoracionId}/usar-preliminar`)

export const useUsarPreliminarComoBase = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof usarPreliminarComoBase> } = {}) =>
  useMutacion(usarPreliminarComoBase, TODO, mutationConfig)

/** Deshace la copia de la preliminar: restaura el borrador anterior (D.2.FIC.5a-bis y 5b). */
export const deshacerBasePreliminar = (valoracionId: number) =>
  evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/valoraciones/${valoracionId}/deshacer-base`)

export const useDeshacerBasePreliminar = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof deshacerBasePreliminar> } = {}) =>
  useMutacion(deshacerBasePreliminar, TODO, mutationConfig)

// --- Valoración preliminar del apoyo (D.2.FIC.20 y 20d) ---------------------------------------------------------

export const guardarPreliminar = (v: { evaluacionId: number; competencias: CompetenciaEscrita[] }) =>
  evalCol.putRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/valoracion-preliminar`, { COMPETENCIAS: aCompetenciasBody(v.competencias) })

export const useGuardarPreliminar = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarPreliminar> } = {}) =>
  useMutacion(guardarPreliminar, TODO, mutationConfig)

/** Envía la preliminar al evaluador (avisa sin puntajes). Con cambios sin guardar, primero los guarda. */
export async function enviarPreliminar(v: { evaluacionId: number; competencias: CompetenciaEscrita[] | null }) {
  if (v.competencias) await guardarPreliminar({ evaluacionId: v.evaluacionId, competencias: v.competencias })
  return evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/valoracion-preliminar/enviar`)
}

export const useEnviarPreliminar = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof enviarPreliminar> } = {}) =>
  useMutacion(enviarPreliminar, TODO, mutationConfig)

// --- Notificación (D.2.FIC.7, 16 a 16b) -------------------------------------------------------------------------

export interface NotificarValores {
  tipo: TipoNotificacion
  /** Personal: `yyyy-MM-ddTHH:mm`. */
  fechaHora: string
  lugar: string
  /** Edicto. */
  fijacion: string
}

/** Notificar (D.2.FIC.16, 16a y 16b): cada tipo manda solo lo suyo. Ningún aviso ni correo lleva calificaciones. */
export const notificar = (v: { evaluacionId: number; valores: NotificarValores }) => {
  const { tipo, fechaHora, lugar, fijacion } = v.valores
  const cuerpo =
    tipo === "PERSONAL"
      ? { TIPO: tipo, FECHA_HORA: fechaHora, LUGAR: lugar.trim() }
      : tipo === "EDICTO"
        ? { TIPO: tipo, FIJACION: fijacion }
        : { TIPO: tipo }
  return evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/notificacion`, cuerpo)
}

export const useNotificar = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof notificar> } = {}) =>
  useMutacion(notificar, TODO, mutationConfig)

/** Registra si el evaluado asistió a la citación (después de la fecha); «Sí» la deja Notificada. */
export const registrarAsistencia = (v: { notificacionId: number; asistio: boolean }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/notificaciones/${v.notificacionId}/asistio`, { ASISTIO: v.asistio ? "S" : "N" })

export const useRegistrarAsistencia = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof registrarAsistencia> } = {}) =>
  useMutacion(registrarAsistencia, TODO, mutationConfig)

/** Carga el protocolo firmado (un PDF de 10 MB): lo sube con `POST /soporte` y manda su id en `ARCHIVO`. */
export const cargarProtocoloFirmado = async (v: { evaluacionId: number; archivo: File }) =>
  evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/protocolo-firmado`, { ARCHIVO: await subirSoporteDesempeno(v.archivo) })

export const useCargarProtocoloFirmado = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof cargarProtocoloFirmado> } = {}) =>
  useMutacion(cargarProtocoloFirmado, TODO, mutationConfig)

// --- Plan de desarrollo (D.2.FIC.17 a 19; D.6.MIE.10a y 13) -----------------------------------------------------

export interface ProponerAccionValores {
  competenciaId: number
  fechaLimite: string
  accion: string
  responsable: string
}

/** Proponer acción (D.2.FIC.17): la propone el evaluador; nace Pendiente y En concertación. */
export const proponerAccion = (v: { evaluacionId: number; valores: ProponerAccionValores }) =>
  evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/plan/acciones`, {
    FK_COMPETENCIA: v.valores.competenciaId,
    ACCION: v.valores.accion.trim(),
    RESPONSABLE: v.valores.responsable.trim(),
    FECHA_LIMITE: v.valores.fechaLimite,
  })

export const useProponerAccion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof proponerAccion> } = {}) =>
  useMutacion(proponerAccion, TODO, mutationConfig)

/** El evaluador ajusta una acción Devuelta y la vuelve a proponer (informe, Sección 6). */
export const reproponerAccion = (v: { id: number; valores: ProponerAccionValores }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/acciones/${v.id}`, {
    FK_COMPETENCIA: v.valores.competenciaId,
    ACCION: v.valores.accion.trim(),
    RESPONSABLE: v.valores.responsable.trim(),
    FECHA_LIMITE: v.valores.fechaLimite,
  })

export const useReproponerAccion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof reproponerAccion> } = {}) =>
  useMutacion(reproponerAccion, TODO, mutationConfig)

/** El evaluado acepta o devuelve una acción (D.6.MIE.10a, fase 4). El plan queda Concertado al aceptar todas. */
export const decidirAccion = (v: { id: number; decision: "ACEPTAR" | "DEVOLVER"; observaciones: string }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/acciones/${v.id}/decision`, {
    DECISION: v.decision,
    OBSERVACIONES: v.decision === "DEVOLVER" ? v.observaciones.trim() : null,
  })

export const useDecidirAccion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof decidirAccion> } = {}) =>
  useMutacion(decidirAccion, TODO, mutationConfig)

/** Registrar avance (D.2.FIC.18 y 18a): el evaluador en toda acción concertada; el evaluado en las suyas. */
export const registrarAvance = (v: { accionId: number; fecha: string; estado: EstadoAccionPlan; avance: string }) =>
  evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/acciones/${v.accionId}/avances`, {
    FECHA: v.fecha,
    ESTADO: v.estado,
    AVANCE: v.avance.trim(),
  })

export const useRegistrarAvance = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof registrarAvance> } = {}) =>
  useMutacion(registrarAvance, TODO, mutationConfig)

/** Cerrar el plan (D.2.FIC.19): solo con toda acción Cumplida o No cumplida; después no se registran avances. */
export const cerrarPlan = (evaluacionId: number) => evalCol.putRow<{ id: number }>(`${EVAL}/${evaluacionId}/plan/cerrar`)

export const useCerrarPlan = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof cerrarPlan> } = {}) =>
  useMutacion(cerrarPlan, TODO, mutationConfig)
