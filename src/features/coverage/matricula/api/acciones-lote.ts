import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { downloadReport } from "@/lib/report-client"
import { fetchSedeJornadasActivas } from "@/features/establishment/employees/api/query/use-sede-jornadas"
import { invalidarMatriculas, matriculaKeys } from "@/features/coverage/matricula/api/query-keys"

// Acciones de la fila y de la barra de lote (C.1.LOT.1–8): la misma acción
// recibe una o varias matrículas. Pendiente en el back
// (docs/matricula/pendientes-back.md, tarea 10).

const BASE = "/cobertura-academica/matricula/lote"

/** Resultado por matrícula: el lote no se detiene si una falla. */
export interface ResultadoLote {
  matriculaId: string
  ok: boolean
  mensaje: string
}

interface ResultadoRow {
  pk_matricula: number
  ok: boolean
  mensaje: string | null
}

const toResultados = (rows: ResultadoRow[]): ResultadoLote[] =>
  rows.map((r) => ({ matriculaId: String(r.pk_matricula), ok: r.ok, mensaje: r.mensaje ?? "" }))

export const resumirLote = (resultados: ResultadoLote[]) => ({
  ok: resultados.filter((r) => r.ok).length,
  fallidas: resultados.filter((r) => !r.ok),
})

const ids = (matriculaIds: string[]) => matriculaIds.map(Number)

function useMutacionLote<V>(fn: (v: V) => Promise<ResultadoLote[]>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => invalidarMatriculas(queryClient) })
}

/* ───────────── Complementaria (avisos de retirar, reingresar, cambiar) ───────────── */

export interface Complementaria {
  sede: string
  jornada: string
  especialidad: string
}

/* ───────────── Retirar (C.1.LOT.1) ───────────── */

export interface PreviaRetiro {
  matriculaId: string
  complementaria: Complementaria | null
  /** Inicio del período académico: la fecha de retiro no puede ser anterior. */
  inicioPeriodo: string | null
}

export function usePreviaRetiroQuery(matriculaIds: string[]) {
  return useQuery({
    queryKey: [...matriculaKeys.loteAll, "retiro", matriculaIds],
    queryFn: async (): Promise<PreviaRetiro[]> => {
      const rows = await evalCol.postRows<{
        pk_matricula: number
        complementaria: Complementaria | null
        inicio_periodo: string | null
      }>(`${BASE}/retirar/previa`, { IDS: ids(matriculaIds) })
      return rows.map((r) => ({
        matriculaId: String(r.pk_matricula),
        complementaria: r.complementaria,
        inicioPeriodo: r.inicio_periodo ? r.inicio_periodo.slice(0, 10) : null,
      }))
    },
    staleTime: 0,
  })
}

export interface RetirarLoteInput {
  matriculaIds: string[]
  /** yyyy-MM-dd */
  fecha: string
  motivoRetiroId: number
  motivoNovedad: string
  observacion: string
  /** Solo con motivo «Traslado a otro establecimiento»; opcional. */
  institucionDestino?: string
}

export function useRetirarLote() {
  return useMutacionLote(async (v: RetirarLoteInput) =>
    toResultados(
      await evalCol.postWriteRows<ResultadoRow>(`${BASE}/retirar`, {
        IDS: ids(v.matriculaIds),
        FECHA_RETIRO: v.fecha,
        FK_TLV_MOTIVO_RETIRO: v.motivoRetiroId,
        MOTIVO_NOVEDAD: v.motivoNovedad,
        OBSERVACION: v.observacion || null,
        INSTITUCION_DESTINO: v.institucionDestino?.trim() || null,
      }),
    ),
  )
}

/* ───────────── Reingresar (C.1.LOT.2 y 3, también sin cupo) ───────────── */

export interface GrupoDestino {
  id: number
  codigo: string
  ocupados: number
  capacidad: number
}

export interface PreviaReingreso {
  matriculaId: string
  /** yyyy-MM-dd */
  fechaRetiro: string
  grupoActual: string
  /** Cupos libres en su grupo: el lote no puede pasarse (C.1.LOT.3). */
  cuposLibres: number
  periodoAbierto: boolean
  /** El grupo de origen ya no tiene cupo: se elige otro del mismo grado. */
  sinCupo: boolean
  gruposConCupo: GrupoDestino[]
  /** Períodos de evaluación que transcurrieron durante el retiro: quedan Pendiente por nivelación. */
  periodosDuranteRetiro: string[]
  /** Estado del caso de reintegración abierto (Gestión estudiantil), en cualquier etapa. */
  casoReintegracion: string | null
  casoReingresoAprobado: boolean
  /** La complementaria no tiene cupo para volver: el reingreso se bloquea. */
  complementariaSinCupo: string | null
  /** Especialidad de la complementaria que no reingresa porque su convenio está Finalizado (Regla 12). */
  complementariaConvenioFinalizado: string | null
}

interface PreviaReingresoRow {
  pk_matricula: number
  fecha_retiro: string
  grupo_actual: string
  sin_cupo: boolean
  cupos_libres: number
  periodo_abierto: boolean
  grupos_con_cupo: { pk_grupo: number; codigo: string; ocupados: number; capacidad: number }[]
  periodos_durante_retiro: string[]
  caso_reintegracion: string | null
  caso_reingreso_aprobado?: boolean | null
  complementaria_sin_cupo: string | null
  complementaria_convenio_finalizado?: string | null
}

export function usePreviaReingresoQuery(matriculaIds: string[]) {
  return useQuery({
    queryKey: [...matriculaKeys.loteAll, "reingreso", matriculaIds],
    queryFn: async (): Promise<PreviaReingreso[]> => {
      const rows = await evalCol.postRows<PreviaReingresoRow>(`${BASE}/reingresar/previa`, { IDS: ids(matriculaIds) })
      return rows.map((r) => ({
        matriculaId: String(r.pk_matricula),
        // Timestamp en el back: se recorta a yyyy-MM-dd para mostrarla y compararla con la fecha de reingreso.
        fechaRetiro: r.fecha_retiro?.slice(0, 10) ?? "",
        grupoActual: r.grupo_actual,
        sinCupo: r.sin_cupo,
        cuposLibres: r.cupos_libres,
        periodoAbierto: r.periodo_abierto,
        gruposConCupo: (r.grupos_con_cupo ?? []).map((g) => ({
          id: g.pk_grupo,
          codigo: g.codigo,
          ocupados: g.ocupados,
          capacidad: g.capacidad,
        })),
        periodosDuranteRetiro: r.periodos_durante_retiro ?? [],
        casoReintegracion: r.caso_reintegracion,
        casoReingresoAprobado: r.caso_reingreso_aprobado === true,
        complementariaSinCupo: r.complementaria_sin_cupo,
        complementariaConvenioFinalizado: r.complementaria_convenio_finalizado ?? null,
      }))
    },
    staleTime: 0,
  })
}

export interface ReingresarLoteInput {
  /** yyyy-MM-dd */
  fecha: string
  observacion: string
  /** Una entrada por matrícula; `grupoId` solo si su grupo ya no tiene cupo. */
  matriculas: { matriculaId: string; grupoId: number | null }[]
}

export function useReingresarLote() {
  return useMutacionLote(async (v: ReingresarLoteInput) =>
    toResultados(
      await evalCol.postWriteRows<ResultadoRow>(`${BASE}/reingresar`, {
        FECHA_REINGRESO: v.fecha,
        OBSERVACION: v.observacion || null,
        MATRICULAS: v.matriculas.map((m) => ({ ID: Number(m.matriculaId), FK_TGRUPO: m.grupoId })),
      }),
    ),
  )
}

/* ───────────── Grupos destino con cupo ───────────── */

export function useGruposDestinoQuery(params: { sedeId: string; jornada: string; grado: number | null; periodoId?: number | null; matriculaId?: string }) {
  const enabled = Boolean(params.sedeId && params.jornada && params.grado != null)
  return useQuery({
    queryKey: [...matriculaKeys.loteAll, "grupos-destino", params],
    queryFn: async (): Promise<GrupoDestino[]> => {
      // El back pide la jornada por id; la fila y el modal la traen por nombre.
      const jornadaId = /^\d+$/.test(params.jornada)
        ? params.jornada
        : (await fetchSedeJornadasActivas(Number(params.sedeId))).find((j) => j.nombre === params.jornada)?.id
      if (jornadaId == null) return []
      const q = new URLSearchParams({
        FK_SEDE: params.sedeId,
        JORNADA: String(jornadaId),
        GRADO: String(params.grado),
        ...(params.periodoId ? { FK_PERIODO: String(params.periodoId) } : {}),
        // Regla 44: solo grupos de la misma modalidad y ciclo que la matrícula.
        ...(params.matriculaId ? { FK_MATRICULA: params.matriculaId } : {}),
      })
      const rows = await evalCol.getRows<{ pk_grupo: number; codigo: string; ocupados: number; capacidad: number }>(
        `${BASE}/grupos-destino?${q}`,
      )
      return rows.map((g) => ({ id: g.pk_grupo, codigo: g.codigo, ocupados: g.ocupados, capacidad: g.capacidad }))
    },
    enabled,
    staleTime: 30_000,
  })
}

/* ───────────── Emparejamiento de notas (cambiar de grupo y de grado) ───────────── */

export type EstadoAsignatura = "EMPAREJADA" | "PENDIENTE_NIVELACION" | "SOLO_HISTORIAL"

export interface Emparejamiento {
  /** Etiqueta del tipo de cambio («Cambio de sede y jornada», «Mismo período · otro grado»). */
  tipo: string
  /** Mismo plan de estudio: no hay nada que emparejar. */
  mismoPlan: boolean
  /** `destino` null: el destino tiene menos períodos y este queda solo en el historial. */
  periodos: { origen: string; enCurso: number | null; opciones: string[]; destino: string | null }[]
  asignaturas: { origen: string | null; destino: string | null; opciones: string[]; estado: EstadoAsignatura }[]
  escalaDistinta: boolean
}

export interface EmparejamientoRow {
  tipo: string
  mismo_plan: boolean
  periodos: { origen: string; en_curso: number | null; opciones: string[]; destino: string | null }[]
  asignaturas: { origen: string | null; destino: string | null; opciones: string[]; estado: EstadoAsignatura }[]
  escala_distinta: boolean
}

export function toEmparejamiento(e: EmparejamientoRow): Emparejamiento {
  return {
    tipo: e.tipo,
    mismoPlan: e.mismo_plan,
    periodos: e.periodos.map((p) => ({ origen: p.origen, enCurso: p.en_curso, opciones: p.opciones, destino: p.destino })),
    asignaturas: e.asignaturas,
    escalaDistinta: e.escala_distinta,
  }
}

export function useEmparejamientoQuery(matriculaIds: string[], grupoId: number | null, periodoId: number | null = null) {
  return useQuery({
    queryKey: [...matriculaKeys.loteAll, "emparejamiento", matriculaIds, grupoId, periodoId],
    queryFn: async (): Promise<Emparejamiento> => {
      const row = await evalCol.postRow<{ emparejamiento: EmparejamientoRow }>(`${BASE}/emparejamiento`, {
        IDS: ids(matriculaIds),
        FK_TGRUPO: grupoId,
        FK_PERIODO: periodoId,
      })
      return toEmparejamiento(row.emparejamiento)
    },
    enabled: grupoId != null,
    staleTime: 0,
  })
}

/** Lo que la persona ajustó del emparejamiento: origen → destino. */
export interface EmparejamientoElegido {
  periodos: Record<string, string>
  asignaturas: Record<string, string>
}

export const toEmparejamientoBody = (e: EmparejamientoElegido | null) =>
  e
    ? {
        PERIODOS: Object.entries(e.periodos).map(([ORIGEN, DESTINO]) => ({ ORIGEN, DESTINO: DESTINO || null })),
        ASIGNATURAS: Object.entries(e.asignaturas).map(([ORIGEN, DESTINO]) => ({ ORIGEN, DESTINO })),
      }
    : null

/* ───────────── Cambiar de grupo (C.1.LOT.4) ───────────── */

export function useComplementariasQuery(matriculaIds: string[]) {
  return useQuery({
    queryKey: [...matriculaKeys.loteAll, "complementarias", matriculaIds],
    queryFn: async () => {
      const rows = await evalCol.postRows<{ pk_matricula: number; complementaria: Complementaria | null }>(
        `${BASE}/complementarias`,
        { IDS: ids(matriculaIds) },
      )
      return new Map(rows.map((r) => [String(r.pk_matricula), r.complementaria]))
    },
    staleTime: 0,
  })
}

export interface CambiarGrupoLoteInput {
  matriculaIds: string[]
  grupoId: number
  emparejamiento: EmparejamientoElegido | null
}

export function useCambiarGrupoLote() {
  return useMutacionLote(async (v: CambiarGrupoLoteInput) =>
    toResultados(
      await evalCol.postWriteRows<ResultadoRow>(`${BASE}/cambiar-grupo`, {
        IDS: ids(v.matriculaIds),
        FK_TGRUPO: v.grupoId,
        EMPAREJAMIENTO: toEmparejamientoBody(v.emparejamiento),
      }),
    ),
  )
}

/* ───────────── Cambiar o corregir grado (C.1.LOT.5) ───────────── */

export type TipoCambioGrado = "PROMOCION" | "REUBICACION" | "CORRECCION"

export interface PreviaCambioGrado {
  periodos: { id: number; label: string; sedeId: string; jornada: string }[]
  grados: { valor: number; nombre: string }[]
  /** Promoción anticipada: solo el grado siguiente. */
  gradoSiguiente: number | null
  /** Registros en Gestión Académica del grado actual (pide Homologar o Descartar al corregir). */
  registros: { actividades: number; definitivas: string[]; clases: number } | null
  /** Cuántas de la selección tienen registros (lote: «[N] de [M] estudiantes tienen registros»). */
  conRegistros: number
  /** La complementaria pasa a Retirado si el grado destino no tiene su especialidad en jornada contraria. */
  complementaria: (Complementaria & { gradosConEspecialidad: number[] }) | null
}

interface PreviaCambioGradoRow {
  periodos: { pk_periodo: number; label: string; fk_sede: number; jornada: string }[]
  grados: { valor: number; nombre: string }[]
  grado_siguiente: number | null
  registros: { actividades: number; definitivas: string[]; clases: number } | null
  con_registros: number
  complementaria:
    | (Complementaria & { grados_con_especialidad?: number[]; disponible_en_grado_siguiente?: boolean })
    | null
}

export function usePreviaCambioGradoQuery(matriculaIds: string[]) {
  return useQuery({
    queryKey: [...matriculaKeys.loteAll, "cambio-grado", matriculaIds],
    queryFn: async (): Promise<PreviaCambioGrado> => {
      const row = await evalCol.postRow<{ previa: PreviaCambioGradoRow }>(`${BASE}/cambiar-grado/previa`, {
        IDS: ids(matriculaIds),
      })
      const p = row.previa
      return {
        periodos: p.periodos.map((x) => ({ id: x.pk_periodo, label: x.label, sedeId: String(x.fk_sede), jornada: x.jornada })),
        grados: p.grados,
        gradoSiguiente: p.grado_siguiente,
        registros: p.registros,
        conRegistros: p.con_registros ?? 0,
        complementaria: p.complementaria
          ? {
              ...p.complementaria,
              // Mientras el back no mande grados_con_especialidad (V411 trae solo disponible_en_grado_siguiente).
              gradosConEspecialidad:
                p.complementaria.grados_con_especialidad ??
                (p.complementaria.disponible_en_grado_siguiente && p.grado_siguiente != null ? [p.grado_siguiente] : []),
            }
          : null,
      }
    },
    staleTime: 0,
  })
}

export interface CambiarGradoLoteInput {
  matriculaIds: string[]
  tipo: TipoCambioGrado
  periodoId: number
  grupoId: number
  motivo: string
  acta: File | null
  emparejamiento: EmparejamientoElegido | null
  /** Solo en corrección con registros existentes. */
  registros: "HOMOLOGAR" | "DESCARTAR" | null
}

export function useCambiarGradoLote() {
  return useMutacionLote(async (v: CambiarGradoLoteInput) => {
    const rows = await postMultipart<{ rows: ResultadoRow[] }>(
      `/eval-col${BASE}/cambiar-grado`,
      {
        IDS: JSON.stringify(ids(v.matriculaIds)),
        TIPO: v.tipo,
        FK_PERIODO: v.periodoId,
        FK_TGRUPO: v.grupoId,
        MOTIVO: v.motivo,
        REGISTROS: v.registros,
        EMPAREJAMIENTO: v.emparejamiento ? JSON.stringify(toEmparejamientoBody(v.emparejamiento)) : null,
      },
      v.acta ? { ACTA: v.acta } : {},
    )
    return toResultados(rows?.rows ?? [])
  })
}

/* ───────────── Reactivar (C.1.LOT.6) ───────────── */

export function useReactivarLote() {
  return useMutacionLote(
    async (v: { matriculaIds: string[]; motivo: string; soporte: File | null }) => {
      const rows = await postMultipart<{ rows: ResultadoRow[] }>(
        `/eval-col${BASE}/reactivar`,
        { IDS: JSON.stringify(ids(v.matriculaIds)), MOTIVO: v.motivo },
        v.soporte ? { SOPORTE: v.soporte } : {},
      )
      return toResultados(rows?.rows ?? [])
    },
  )
}

/* ───────────── Documentos PDF (C.1.LOT.7 y 8, Secciones 2.14, 2.17 y 3.6) ───────────── */

async function reporte(key: "matricula-hoja" | "matricula-constancia" | "matricula-paquete-soporte", filters: Record<string, unknown>) {
  const r = await downloadReport(key, { format: "pdf", filters })
  if (r.status !== "ok") throw new Error(r.message)
}

/** Hoja de matrícula (Sección 3.6): un solo PDF con la hoja de cada estudiante. */
export function useGenerarHojas() {
  return useMutation({
    mutationFn: (matriculaIds: string[]) =>
      // Sale de reporting-service (V282: /matricula/hojas bajo FILTERS), como el carné.
      reporte("matricula-hoja", { IDS: ids(matriculaIds) }),
  })
}

export interface GenerarConstanciasInput {
  matriculaIds: string[]
  dirigidaA: string
  borrador: boolean
}

/** Constancia de estudio (Sección 2.17, Regla 58): un solo PDF, una por estudiante. */
export function useGenerarConstancias() {
  return useMutation({
    mutationFn: (v: GenerarConstanciasInput) =>
      reporte("matricula-constancia", {
        IDS: ids(v.matriculaIds),
        DIRIGIDA_A: v.dirigidaA,
        BORRADOR: v.borrador ? "S" : "N",
      }),
  })
}

/* Carné estudiantil (Sección 2.18, Regla 61): solo Cursando; individual o en lote. */

/** Cuántas de la selección no tienen foto: su carné sale con una silueta. */
/** Si el establecimiento numera la constancia de estudio (Configuración de Reportes): solo entonces hay borrador (C.1.DOC.2a). */
export function useConstanciaConfiguracionQuery() {
  return useQuery({
    queryKey: [...matriculaKeys.all, "constancias-configuracion"],
    queryFn: async () => {
      const [row] = await evalCol.getRows<{ numeracion: boolean }>(`${BASE}/constancias/configuracion`)
      return { numeracion: Boolean(row?.numeracion) }
    },
    staleTime: 5 * 60_000,
  })
}

export function usePreviaCarnesQuery(matriculaIds: string[]) {
  return useQuery({
    queryKey: [...matriculaKeys.all, "carnes-previa", matriculaIds],
    queryFn: async () => {
      const row = await evalCol.postRow<{ sin_foto: number }>(`${BASE}/carnes/previa`, { IDS: ids(matriculaIds) })
      return { sinFoto: Number(row.sin_foto ?? 0) }
    },
    staleTime: 0,
  })
}

/**
 * Un solo PDF con los carnés (frente y reverso, varios por hoja carta con marcas
 * de corte). Sale de reporting-service; deja Reemplazado el carné anterior de
 * cada matrícula y lo registra como documento emitido (QR).
 */
export function useGenerarCarnes() {
  return useMutation({
    mutationFn: async (matriculaIds: string[]) => {
      const r = await downloadReport("matricula-carne", { format: "pdf", filters: { IDS: ids(matriculaIds) } })
      if (r.status !== "ok") throw new Error(r.message)
    },
  })
}

/* Paquete de soporte (Regla 73): individual. */

export interface PreviaPaquete {
  documentoIdentidad: boolean
  /** Qué boletín entra (en Preescolar, el informe formativo); null si ningún período empezó. El certificado del año anterior no cuenta. */
  boletin: string | null
  hojaFirmada: boolean
}

export function usePreviaPaqueteQuery(matriculaId: string) {
  return useQuery({
    queryKey: [...matriculaKeys.detalle(matriculaId), "paquete-soporte"],
    queryFn: async (): Promise<PreviaPaquete> => {
      const row = await evalCol.getRow<{ documento_identidad: boolean; boletin: string | null; hoja_firmada: boolean }>(
        `/cobertura-academica/matricula/${matriculaId}/paquete-soporte/previa`,
      )
      return { documentoIdentidad: row.documento_identidad, boletin: row.boletin, hojaFirmada: row.hoja_firmada }
    },
    staleTime: 0,
  })
}

/** A quién se entrega el paquete; sale en la hoja de contenido (C.1.DOC.6). */
export type ParaPaquete = "SECRETARIA" | "AUDITORIA"

export function useGenerarPaquete() {
  return useMutation({
    mutationFn: (v: { matriculaId: string; para: ParaPaquete }) =>
      // reporting-service (V282: /matricula/paquete-soporte): hoja de contenido y detrás
      // el documento de identidad, el boletín del período (sin QR) y la hoja firmada.
      reporte("matricula-paquete-soporte", { IDS: [Number(v.matriculaId)], PARA: v.para }),
  })
}
