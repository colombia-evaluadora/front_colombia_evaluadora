import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import { toPaginated } from "@/lib/pagination"
import type { MutationConfig } from "@/lib/react-query"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { useMutacion } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { EncuestasCicloParams } from "@/features/evaluacion-desempeno/api/types"

// Etapa 2 (informe §2.1): pauta de observación (D.7.OBS.1) y encuestas (D.7.ENC.1 a 5a).

export type ResultadoPauta = "SE_OBSERVO" | "PARCIAL" | "NO_SE_OBSERVO" | "NO_APLICA"
export type DestinatarioEncuesta = "ESTUDIANTES" | "ACUDIENTES"
export type RespuestaEncuesta = "SIEMPRE" | "CASI_SIEMPRE" | "A_VECES" | "NUNCA"

export interface Opcion {
  id: number
  nombre: string
}

export interface PautaFormulario {
  evaluado: string
  observador: string
  fechaDesde: string
  fechaHasta: string
  grupos: (Opcion & { areas: Opcion[] })[]
  criterios: { id: number; criterio: string; referencia: string }[]
}

export interface Pauta {
  id: number
  fkEvidencia: number
  fecha: string
  grupo: string
  area: string
  observador: string
  observaciones: string | null
  resultados: { criterio: string; resultado: ResultadoPauta; comentario: string | null }[]
}

export interface PautaValores {
  fecha: string
  grupo: number
  area: number
  resultados: { criterio: number; resultado: ResultadoPauta; comentario: string }[]
  observaciones: string
}

export interface EncuestaCiclo {
  id: number
  encuesta: string
  dirigidaA: DestinatarioEncuesta
  evaluacionId: number
  docente: string
  abre: string
  cierra: string
  respuestas: number
  destinatarios: number
  menosDeCinco: boolean
  estado: "ABIERTO" | "CERRADO"
}

export interface OpcionesEncuesta {
  encuestas: Opcion[]
  docentes: (Opcion & { estudiantes: number; acudientes: number })[]
}

export interface AplicarEncuestaValores {
  encuesta: number
  dirigidaA: DestinatarioEncuesta
  evaluaciones: number[]
  abre: string
  cierra: string
}

export interface ResultadoEncuesta {
  dirigidaA: DestinatarioEncuesta
  aplicada: boolean
  reservado: boolean
  respuestas: number | null
  destinatarios: number | null
  cierra: string | null
  afirmaciones: { id: number; afirmacion: string; porcentajes: Record<RespuestaEncuesta, number> }[]
}

export interface EncuestaPortal {
  id: number
  estudianteId: number
  titulo: string
  docente: string
  estudiante: string | null
  abre: string
  cierra: string
  respondida: boolean
  puedeResponder: boolean
}

// --- Filas del back ---------------------------------------------------------------------------------------------

interface PautaFormularioRow {
  evaluado: string
  observador: string
  fecha_desde: string
  fecha_hasta: string
  grupos: PautaFormulario["grupos"] | null
  criterios: PautaFormulario["criterios"] | null
}

interface PautaRow {
  id: number
  fk_evidencia: number
  fecha: string
  grupo: string
  area: string
  observador: string
  observaciones: string | null
  resultados: Pauta["resultados"] | null
}

interface EncuestaCicloRow {
  id: number
  encuesta: string
  dirigida_a: DestinatarioEncuesta
  fk_evaluacion: number
  docente: string
  abre: string
  cierra: string
  respuestas: number
  destinatarios: number
  menos_de_cinco: boolean
  estado: EncuestaCiclo["estado"]
  total_count: number
}

interface ResultadoEncuestaRow {
  dirigida_a: DestinatarioEncuesta
  aplicada: boolean
  reservado: boolean
  respuestas: number | null
  destinatarios: number | null
  cierra: string | null
  afirmaciones: ResultadoEncuesta["afirmaciones"] | null
}

interface EncuestaPortalRow {
  id: number
  fk_estudiante: number
  titulo: string
  docente: string
  estudiante: string | null
  abre: string
  cierra: string
  respondida: boolean
  puede_responder: boolean
}

const toEncuestaCiclo = (r: EncuestaCicloRow): EncuestaCiclo => ({
  id: r.id,
  encuesta: r.encuesta,
  dirigidaA: r.dirigida_a,
  evaluacionId: r.fk_evaluacion,
  docente: r.docente,
  abre: r.abre,
  cierra: r.cierra,
  respuestas: r.respuestas,
  destinatarios: r.destinatarios,
  menosDeCinco: r.menos_de_cinco,
  estado: r.estado,
})

// --- Pauta ------------------------------------------------------------------------------------------------------

const urlEvaluacion = (id: number) => `${BASE_DESEMPENO}/evaluaciones/${id}`

export const fetchPautaFormulario = (id: number) =>
  evalCol.getRow<PautaFormularioRow>(`${urlEvaluacion(id)}/pauta`).then(
    (r): PautaFormulario => ({
      evaluado: r.evaluado,
      observador: r.observador,
      fechaDesde: r.fecha_desde,
      fechaHasta: r.fecha_hasta,
      grupos: r.grupos ?? [],
      criterios: r.criterios ?? [],
    }),
  )

export const usePautaFormularioQuery = (id: number) =>
  useQuery({ queryKey: desempenoKeys.evaluaciones.pautaFormulario(id), queryFn: () => fetchPautaFormulario(id) })

export const fetchPautas = (id: number) =>
  evalCol.getRows<PautaRow>(`${urlEvaluacion(id)}/pautas`).then((rows) =>
    rows.map(
      (r): Pauta => ({
        id: r.id,
        fkEvidencia: r.fk_evidencia,
        fecha: r.fecha,
        grupo: r.grupo,
        area: r.area,
        observador: r.observador,
        observaciones: r.observaciones,
        resultados: r.resultados ?? [],
      }),
    ),
  )

export const usePautasQuery = (id: number, enabled = true) =>
  useQuery({ queryKey: desempenoKeys.evaluaciones.pautas(id), queryFn: () => fetchPautas(id), enabled })

export const registrarPauta = ({ evaluacionId, valores }: { evaluacionId: number; valores: PautaValores }) =>
  evalCol.postRow<{ id: number }>(`${urlEvaluacion(evaluacionId)}/pauta`, {
    FECHA: valores.fecha,
    FK_GRUPO: valores.grupo,
    FK_AREA: valores.area,
    RESULTADOS: valores.resultados.map((r) => ({ CRITERIO: r.criterio, RESULTADO: r.resultado, COMENTARIO: r.comentario.trim() })),
    OBSERVACIONES: valores.observaciones.trim(),
  })

export const useRegistrarPauta = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof registrarPauta> } = {}) =>
  useMutacion(registrarPauta, desempenoKeys.evaluaciones.all, mutationConfig)

// --- Resultados de las encuestas ---------------------------------------------------------------------------------

export const fetchResultadosEncuesta = (id: number) =>
  evalCol.getRows<ResultadoEncuestaRow>(`${urlEvaluacion(id)}/encuestas`).then((rows) =>
    rows.map(
      (r): ResultadoEncuesta => ({
        dirigidaA: r.dirigida_a,
        aplicada: r.aplicada,
        reservado: r.reservado,
        respuestas: r.respuestas,
        destinatarios: r.destinatarios,
        cierra: r.cierra,
        afirmaciones: r.afirmaciones ?? [],
      }),
    ),
  )

export const useResultadosEncuestaQuery = (id: number) =>
  useQuery({ queryKey: desempenoKeys.evaluaciones.encuestas(id), queryFn: () => fetchResultadosEncuesta(id) })

// --- Encuestas del ciclo -----------------------------------------------------------------------------------------

const urlCiclo = (id: number) => `${BASE_DESEMPENO}/ciclos/${id}/encuestas`

export const fetchEncuestasCiclo = (cicloId: number, p: EncuestasCicloParams) =>
  evalCol
    .postRows<EncuestaCicloRow>(`${urlCiclo(cicloId)}/query`, {
      BUSCAR: p.buscar.trim(),
      ESTADO: p.estado,
      PAGE_INDEX: p.page,
      PAGE_SIZE: p.pageSize,
    })
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toEncuestaCiclo }))

export const useEncuestasCicloQuery = (cicloId: number | null, p: EncuestasCicloParams) =>
  useQuery({
    queryKey: desempenoKeys.encuestasCiclo.lista(cicloId ?? "none", p),
    queryFn: () => fetchEncuestasCiclo(cicloId!, p),
    enabled: cicloId != null,
  })

export const fetchOpcionesEncuesta = (cicloId: number) =>
  evalCol.getRow<OpcionesEncuesta>(`${urlCiclo(cicloId)}/opciones`).then((r) => ({ encuestas: r.encuestas ?? [], docentes: r.docentes ?? [] }))

export const useOpcionesEncuestaQuery = (cicloId: number) =>
  useQuery({ queryKey: desempenoKeys.encuestasCiclo.opciones(cicloId), queryFn: () => fetchOpcionesEncuesta(cicloId) })

export const aplicarEncuesta = ({ cicloId, valores }: { cicloId: number; valores: AplicarEncuestaValores }) =>
  evalCol.postWriteRows<{ id: number }>(urlCiclo(cicloId), {
    FK_ENCUESTA: valores.encuesta,
    DIRIGIDA_A: valores.dirigidaA,
    EVALUACIONES: valores.evaluaciones,
    ABRE: valores.abre,
    CIERRA: valores.cierra,
  })

export const useAplicarEncuesta = (cicloId: number, { mutationConfig }: { mutationConfig?: MutationConfig<typeof aplicarEncuesta> } = {}) =>
  useMutacion(aplicarEncuesta, desempenoKeys.encuestasCiclo.all(cicloId), mutationConfig)

// --- Portal del estudiante y del acudiente ---------------------------------------------------------------------

export const portalEncuestasKeys = {
  all: ["portal", "encuestas"] as const,
  afirmaciones: (id: number) => ["portal", "encuestas", "afirmaciones", id] as const,
}

export const fetchEncuestasPortal = () =>
  evalCol.getRows<EncuestaPortalRow>("/portal/encuestas").then((rows) =>
    rows.map(
      (r): EncuestaPortal => ({
        id: r.id,
        estudianteId: r.fk_estudiante,
        titulo: r.titulo,
        docente: r.docente,
        estudiante: r.estudiante,
        abre: r.abre,
        cierra: r.cierra,
        respondida: r.respondida,
        puedeResponder: r.puede_responder,
      }),
    ),
  )

export const useEncuestasPortalQuery = () => useQuery({ queryKey: portalEncuestasKeys.all, queryFn: fetchEncuestasPortal })

export const fetchAfirmaciones = (id: number) => evalCol.getRows<{ id: number; texto: string }>(`/portal/encuestas/${id}/afirmaciones`)

export const useAfirmacionesQuery = (id: number) =>
  useQuery({ queryKey: portalEncuestasKeys.afirmaciones(id), queryFn: () => fetchAfirmaciones(id) })

export const responderEncuesta = (v: {
  encuestaId: number
  estudianteId: number
  respuestas: { afirmacion: number; respuesta: RespuestaEncuesta }[]
  comentarios: string
}) =>
  evalCol.postRow<{ id: number }>(`/portal/encuestas/${v.encuestaId}/respuesta`, {
    FK_ESTUDIANTE: v.estudianteId,
    RESPUESTAS: v.respuestas.map((r) => ({ AFIRMACION: r.afirmacion, RESPUESTA: r.respuesta })),
    COMENTARIOS: v.comentarios.trim(),
  })

export const useResponderEncuesta = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof responderEncuesta> } = {}) =>
  useMutacion(responderEncuesta, portalEncuestasKeys.all, mutationConfig)
