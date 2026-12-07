import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/actividades/configuracion?GRUPO=&ASIGNATURA=`
 * (`fn_actividad_configuracion_contexto`, V422/V440) — el único de los tres
 * endpoints de `campos_disponibles` (por contexto, por unidad, por
 * actividad) que además devuelve `programacion`: los topes reales de la
 * sección "Programación" del formulario (ventana del periodo académico del
 * grado, días hábiles del horario de ese grupo+asignatura, duración y
 * semana de cronograma admitidas).
 *
 * Hace falta consultarlo porque `fn_actividad_crear`/`fn_actividad_
 * actualizar` YA validan estos mismos límites al escribir
 * (`fn_actividad_programacion_assert`, V422) y responden 22023 si no se
 * cumplen — sin este query el formulario deja elegir cualquier fecha/
 * duración y el error solo aparece al guardar, sin decir por qué.
 *
 * `GRUPO`+`ASIGNATURA` son obligatorios (de ahí sale la ventana). `UNIDAD`
 * es OPCIONAL pero, si la actividad ya tiene una unidad elegida
 * ("Unidad temática asociada"/"Proyecto pedagógico"), hay que mandarlo: la
 * unidad puede acotar la ventana más todavía (su propia vigencia, dentro
 * del periodo académico del grado) — confirmado en vivo, sin `UNIDAD` la
 * respuesta sigue trayendo los topes genéricos de grado+asignatura, sin
 * angostarlos a la unidad puntual. `ES_EVALUATIVA`/`ES_SUMATIVO` sí siguen
 * sin pedirse acá: sirven para otros bloques de `campos_disponibles`
 * (evaluación/ponderación), que ya resuelven `useConfiguracionActividadQuery`
 * (con `ES_SUMATIVO`, ver su propio comentario)/`useReferenteCurricularQuery`
 * por su cuenta.
 */
interface DiaHabil {
  valor: number
  nombre: string
}

interface RangoFecha {
  min: string | null
  max: string | null
  diasHabiles: number[] | null
  motivo: string | null
}

interface RangoNumero {
  min: number | null
  max: number | null
  motivo: string | null
}

interface ProgramacionRaw {
  periodoAcademico: { pk: number; nombre: string; fechaInicio: string; fechaFin: string; semanas: number } | null
  intensidadHoraria: { bloquesPorSemana: number; diasHabiles: DiaHabil[] } | null
  fechaInicio: RangoFecha
  fechaCierre: RangoFecha
  /** Regla 108: rangos no hábiles del Calendario Académico y las excepciones que sí se trabajan. */
  diasInhabiles?: { inhabiles?: RangoInhabilRaw[]; excepcionesHabiles?: RangoInhabilRaw[] } | null
  semanaCronograma: RangoNumero & { calendarioInicio?: string | null }
  duracionEstimada: RangoNumero & {
    unidad: string | null
    unidades?: OpcionListaRaw[]
    maxGeneral?: number | null
    maxSesiones?: number | null
  }
}

interface RangoInhabilRaw {
  desde: string
  hasta: string
  motivo?: string | null
}

interface OpcionListaRaw {
  pk: number
  valor: string
  nombre: string
}

/** Listas de los selectores de los Bloques 3 y 4 (TLISTA_VALOR servidas por la configuración). */
interface ListasRaw {
  modalidades?: OpcionListaRaw[]
  unidadesDuracion?: OpcionListaRaw[]
  espaciosInteraccion?: OpcionListaRaw[]
  tiposFuente?: OpcionListaRaw[]
  herramientasEspacio?: { valor: string; nombre: string }[]
}

interface ConfiguracionContextoRow {
  configuracion: { programacion: ProgramacionRaw; listas?: ListasRaw }
}

export interface OpcionLista {
  id: number
  valor: string
  nombre: string
}

export interface ListasActividad {
  modalidades: OpcionLista[]
  unidadesDuracion: OpcionLista[]
  espaciosInteraccion: OpcionLista[]
  tiposFuente: OpcionLista[]
  herramientasEspacio: { valor: string; nombre: string }[]
}

const aOpciones = (raw: OpcionListaRaw[] | undefined): OpcionLista[] =>
  (raw ?? []).map((o) => ({ id: o.pk, valor: o.valor, nombre: o.nombre }))

function firstRow(body: unknown): ConfiguracionContextoRow | undefined {
  if (Array.isArray(body)) return body[0] as ConfiguracionContextoRow | undefined
  if (body != null && typeof body === "object" && "rows" in body) {
    const rows = (body as { rows?: unknown }).rows
    return Array.isArray(rows) ? (rows[0] as ConfiguracionContextoRow | undefined) : undefined
  }
  return body as ConfiguracionContextoRow | undefined
}

export interface ProgramacionActividad {
  periodoAcademico: {
    id: number
    nombre: string
    fechaInicio: Date | null
    fechaFin: Date | null
    semanas: number
  } | null
  intensidadHoraria: {
    bloquesPorSemana: number
    // Ya convertidos a la convención de `Date.getDay()`, mismo criterio
    // que `fechaInicio`/`fechaCierre.diasHabiles` — ver `toDiaSemanaJs`.
    diasHabiles: { valorJs: number; nombre: string }[]
  } | null
  fechaInicio: { min: Date | null; max: Date | null; diasHabiles: number[] | null; motivo: string | null }
  fechaCierre: { min: Date | null; max: Date | null; diasHabiles: number[] | null; motivo: string | null }
  /** Rangos en los que no se programa (festivos, vacaciones…): se deshabilitan en el calendario. */
  diasInhabiles: { from: Date; to: Date }[]
  semanaCronograma: {
    min: number | null
    max: number | null
    motivo: string | null
    /** Lunes de la semana 1: de ahí se calcula la semana de una fecha. */
    calendarioInicio: Date | null
  }
  duracionEstimada: {
    min: number | null
    max: number | null
    unidad: string | null
    motivo: string | null
    maxGeneral: number | null
    maxSesiones: number | null
  }
  listas: ListasActividad
}

/** `yyyy-MM-dd` → `Date` local, sin el corrimiento de zona de `new Date(iso)`. */
function toDateLocal(value: string | null | undefined): Date | null {
  if (!value) return null
  const [y, m, d] = value.slice(0, 10).split("-").map(Number)
  const date = new Date(y, (m ?? 1) - 1, d ?? 1)
  return Number.isNaN(date.getTime()) ? null : date
}

const DIA_MS = 86_400_000

/**
 * Rangos inhabiles menos las excepciones hábiles (días de un rango inhabil que sí se trabajan):
 * cada excepción parte el rango en dos.
 */
function rangosInhabiles(raw: ProgramacionRaw["diasInhabiles"]): { from: Date; to: Date }[] {
  const excepciones = (raw?.excepcionesHabiles ?? [])
    .flatMap((e) => {
      const desde = toDateLocal(e.desde)
      const hasta = toDateLocal(e.hasta)
      return desde && hasta ? [{ from: desde, to: hasta }] : []
    })
    .sort((a, b) => a.from.getTime() - b.from.getTime())
  const resultado: { from: Date; to: Date }[] = []
  for (const r of raw?.inhabiles ?? []) {
    const desde = toDateLocal(r.desde)
    const hasta = toDateLocal(r.hasta)
    if (!desde || !hasta) continue
    let inicio = desde
    for (const ex of excepciones) {
      if (ex.to < inicio || ex.from > hasta) continue
      if (ex.from > inicio) resultado.push({ from: inicio, to: new Date(ex.from.getTime() - DIA_MS) })
      inicio = new Date(ex.to.getTime() + DIA_MS)
    }
    if (inicio <= hasta) resultado.push({ from: inicio, to: hasta })
  }
  return resultado
}

function toDate(value: string | null): Date | null {
  if (!value) return null
  // `yyyy-MM-dd` pelado se lee local: `new Date("2026-01-21")` es UTC y en Colombia cae el día anterior.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return toDateLocal(value)
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * El backend numera los días 1-7 con DOMINGO = 1 (confirmado real: la
 * respuesta trae `intensidadHoraria.diasHabiles` con nombre, y `valor: 2`
 * viene etiquetado "Lunes", `valor: 4` "Miércoles" — 1 = domingo, no 0).
 * `DatePicker.enabledDaysOfWeek`/`date-fns` usan la convención de
 * `Date.getDay()` (0-6, DOMINGO = 0) — sin esta conversión, cada `valor`
 * del backend calzaba con el día siguiente en el calendario (Lunes real
 * bloqueado como si fuera Martes, etc.).
 */
function toDiaSemanaJs(valorBackend: number): number {
  return valorBackend - 1
}

function toRangoFecha(raw: RangoFecha | undefined): ProgramacionActividad["fechaInicio"] {
  return {
    min: toDate(raw?.min ?? null),
    max: toDate(raw?.max ?? null),
    diasHabiles: raw?.diasHabiles?.map(toDiaSemanaJs) ?? null,
    motivo: raw?.motivo ?? null,
  }
}

export async function fetchProgramacionActividad(
  grupoId: number,
  asignaturaId: number,
  unidadId: number | undefined,
): Promise<ProgramacionActividad | undefined> {
  const query = `GRUPO=${grupoId}&ASIGNATURA=${asignaturaId}${unidadId != null ? `&UNIDAD=${unidadId}` : ""}`
  const body = await api.get(`/eval-col/planeador/actividades/configuracion?${query}`)
  const configuracion = firstRow(body)?.configuracion
  const programacion = configuracion?.programacion
  const listas = configuracion?.listas
  if (!programacion) return undefined
  return {
    periodoAcademico: programacion.periodoAcademico
      ? {
          id: programacion.periodoAcademico.pk,
          nombre: programacion.periodoAcademico.nombre,
          fechaInicio: toDate(programacion.periodoAcademico.fechaInicio),
          fechaFin: toDate(programacion.periodoAcademico.fechaFin),
          semanas: programacion.periodoAcademico.semanas,
        }
      : null,
    intensidadHoraria: programacion.intensidadHoraria
      ? {
          bloquesPorSemana: programacion.intensidadHoraria.bloquesPorSemana,
          diasHabiles: programacion.intensidadHoraria.diasHabiles.map((dia) => ({
            valorJs: toDiaSemanaJs(dia.valor),
            nombre: dia.nombre,
          })),
        }
      : null,
    fechaInicio: toRangoFecha(programacion.fechaInicio),
    fechaCierre: toRangoFecha(programacion.fechaCierre),
    diasInhabiles: rangosInhabiles(programacion.diasInhabiles),
    semanaCronograma: {
      min: programacion.semanaCronograma?.min ?? null,
      max: programacion.semanaCronograma?.max ?? null,
      motivo: programacion.semanaCronograma?.motivo ?? null,
      calendarioInicio: toDateLocal(programacion.semanaCronograma?.calendarioInicio),
    },
    duracionEstimada: {
      min: programacion.duracionEstimada?.min ?? null,
      max: programacion.duracionEstimada?.max ?? null,
      unidad: programacion.duracionEstimada?.unidad ?? null,
      motivo: programacion.duracionEstimada?.motivo ?? null,
      maxGeneral: programacion.duracionEstimada?.maxGeneral ?? null,
      maxSesiones: programacion.duracionEstimada?.maxSesiones ?? null,
    },
    listas: {
      modalidades: aOpciones(listas?.modalidades),
      unidadesDuracion: aOpciones(listas?.unidadesDuracion),
      espaciosInteraccion: aOpciones(listas?.espaciosInteraccion),
      tiposFuente: aOpciones(listas?.tiposFuente),
      herramientasEspacio: listas?.herramientasEspacio ?? [],
    },
  }
}

/**
 * Topes reales de la sección "Programación", para bloquearlos en el
 * calendario/inputs en vez de dejar que el 22023 de `fn_actividad_crear`/
 * `_actualizar` sea la única señal de que una fecha o duración no aplica.
 *
 * `unidadId`: el `id` de "Unidad temática asociada" ya elegida en el form
 * (`0`/`undefined` = sin unidad, mismo sentinel que el resto del form —
 * ver `UnidadAsociadaSection`) — se manda como `UNIDAD` para que la ventana
 * venga acotada a esa unidad puntual, no solo a grado+asignatura.
 */
export function useProgramacionActividadQuery(
  grupoId: number | undefined,
  asignaturaId: number | undefined,
  unidadId?: number,
) {
  const enabled = grupoId != null && asignaturaId != null
  const unidadIdEfectivo = unidadId || undefined
  return useQuery({
    meta: offlineMeta(TTL_OFFLINE.detalle),
    queryKey: enabled
      ? planeadorKeys.actividades.programacion(grupoId, asignaturaId, unidadIdEfectivo)
      : planeadorKeys.actividades.programacion("none"),
    queryFn: () => fetchProgramacionActividad(grupoId!, asignaturaId!, unidadIdEfectivo),
    enabled,
    staleTime: 1000 * 60,
  })
}
