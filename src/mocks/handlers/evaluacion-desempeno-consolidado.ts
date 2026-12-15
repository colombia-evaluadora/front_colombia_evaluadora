import { delay, http } from "msw"

import type { AvanceConsolidadoRow, ResultadoConsolidadoRow } from "@/features/evaluacion-desempeno/api/rows"
import type { AgruparConsolidado, EstadoEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { CELDAS_NIVEL, reservarFila, type CeldaNivel, type ConteoNiveles } from "@/features/evaluacion-desempeno/lib/consolidado"
import { calificacionFinal, nivelDe, type CompetenciaCalculo } from "@/features/evaluacion-desempeno/lib/valoracion"
import { ciclosDb, establecimiento } from "@/mocks/db/evaluacion-desempeno/ciclos"
import { parametrosDb } from "@/mocks/db/evaluacion-desempeno/configuracion"
import { sedeDe } from "@/mocks/db/evaluacion-desempeno/consolidado"
import { evaluacionesDb, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe } from "@/mocks/db/evaluacion-desempeno/ficha"
import { funcionActiva } from "@/mocks/db/evaluacion-desempeno/funciones"
import { LISTAS_DESEMPENO } from "@/mocks/db/evaluacion-desempeno/listas"
import { resultadoDe, valoracionesDe } from "@/mocks/db/evaluacion-desempeno/valoracion"
import { error, paginar, rows, sinTildes } from "@/mocks/handlers/evaluacion-desempeno-evaluaciones"

/**
 * Consolidado (D.4; contrato §6). Lo consultan el Administrador del establecimiento (solo el suyo) y los roles
 * territoriales (los establecimientos de su alcance: en el mock, todos); los demás reciben 403. Solo los ciclos de los
 * establecimientos: el ciclo de rectores no entra (pregunta al back).
 *
 * - Avance: cantidades por estado de cada ciclo, nunca nombres (Regla 11). Las anuladas no cuentan en ningún estado.
 * - Resultados agregados: solo En firme (sin En recurso, Anulada ni Excluida), con la calificación y el nivel vigentes
 *   (`resultadoDe`, sobre la versión vigente de la valoración). El back reserva las celdas con la regla de
 *   `lib/consolidado.ts` y el grupo mínimo de la Configuración: llegan en null con su motivo (Regla 31).
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"

interface Cuerpo {
  CICLO?: number | null
  BUSCAR?: string
  AGRUPAR_POR?: AgruparConsolidado
  PAGE_INDEX?: number
  PAGE_SIZE?: number
}

const etiqueta = (lista: string, codigo: string) => LISTAS_DESEMPENO[lista]?.find(([v]) => v === codigo)?.[1] ?? codigo

/** null si la función de «Ver como» puede consultar el consolidado; si no, la respuesta 403. */
function sinPermiso() {
  return funcionActiva().contexto.puede_ver_consolidado === "S"
    ? null
    : error("El consolidado lo consultan el Administrador del establecimiento y los roles territoriales.", 403)
}

/** Ciclos de los establecimientos del alcance, filtrados por año y por nombre del establecimiento. */
function ciclosDelAlcance(b: Cuerpo) {
  const c = funcionActiva().contexto
  const propio = c.nivel === "ESTABLECIMIENTO" ? (c.establecimiento?.id ?? -1) : null
  const texto = sinTildes(b.BUSCAR?.trim() ?? "")
  return ciclosDb
    .filter((x) => x.tipo === "ESTABLECIMIENTO" && x.establecimientoId != null)
    .filter((x) => propio == null || x.establecimientoId === propio)
    .filter((x) => !b.CICLO || x.anio === Number(b.CICLO))
    .filter((x) => !texto || sinTildes(establecimiento(x.establecimientoId)?.nombre ?? "").includes(texto))
    .sort((a, z) => z.anio - a.anio || (establecimiento(a.establecimientoId)?.nombre ?? "").localeCompare(establecimiento(z.establecimientoId)?.nombre ?? ""))
}

const anulada = (e: EvaluacionMock) => e.estado === "ANULADA" || Boolean(e.anulacion)

function filaAvance(cicloId: number): Omit<AvanceConsolidadoRow, "total_count"> {
  const ciclo = ciclosDb.find((x) => x.id === cicloId)!
  const ev = evaluacionesDb.filter((e) => e.cicloId === cicloId && !anulada(e))
  const cuenta = (estado: EstadoEvaluacion) => ev.filter((e) => e.estado === estado).length
  return {
    establecimiento_id: ciclo.establecimientoId!,
    establecimiento: establecimiento(ciclo.establecimientoId)?.nombre ?? "",
    ciclo_id: ciclo.id,
    ciclo: ciclo.anio,
    en_seguimiento: cuenta("EN_SEGUIMIENTO"),
    valoradas: cuenta("VALORADA"),
    notificadas: cuenta("NOTIFICADA"),
    en_recurso: cuenta("EN_RECURSO"),
    en_firme: cuenta("EN_FIRME"),
    excluidas: cuenta("EXCLUIDA"),
  }
}

const CELDA: Record<string, CeldaNivel> = { SOBRESALIENTE: "sobresaliente", SATISFACTORIO: "satisfactorio", NO_SATISFACTORIO: "no_satisfactorio" }

/**
 * Nivel de una evaluación en un área de gestión: las competencias del protocolo de esa área, ponderadas con su peso
 * relativo en cada valoración, y las valoraciones con los pesos del cronograma (la misma escala del nivel).
 */
function nivelEnArea(e: EvaluacionMock, area: string) {
  const delArea = competenciasDe(e).filter((c) => c.area_gestion === area)
  const final = calificacionFinal(
    valoracionesDe(e).map((v) => {
      const puntajes: CompetenciaCalculo[] = delArea.map((c) => ({
        tipo: c.tipo,
        peso: c.peso,
        puntaje: v.competencias.find((x) => x.competenciaId === c.id)?.puntaje ?? null,
      }))
      const pesos = puntajes.reduce((s, c) => s + (c.peso || 1), 0)
      const completa = puntajes.length > 0 && puntajes.every((c) => c.puntaje != null)
      return { peso: v.peso, calificacion: completa && pesos ? puntajes.reduce((s, c) => s + (c.peso || 1) * (c.puntaje as number), 0) / pesos : null }
    }),
  )
  return nivelDe(final)
}

/** Grupos (y nivel en cada uno) de una evaluación En firme según «Agrupar por». En Área de gestión cuenta en cada área que evalúa su protocolo. */
function gruposDe(e: EvaluacionMock, agrupar: AgruparConsolidado): { grupo: string; nivel: string | null }[] {
  const nombre = establecimiento(e.establecimientoId)?.nombre ?? ""
  const nivel = resultadoDe(e).nivel
  if (agrupar === "SEDE") return [{ grupo: `${nombre} · ${sedeDe(e)}`, nivel }]
  if (agrupar === "TIPO_EVALUADO") return [{ grupo: etiqueta("ED_TIPO_EVALUADO", e.tipoEvaluado), nivel }]
  if (agrupar === "AREA_GESTION") {
    const areas = [...new Set(competenciasDe(e).map((c) => c.area_gestion).filter((a): a is string => Boolean(a)))]
    return areas.map((a) => ({ grupo: etiqueta("ED_AREA_GESTION", a), nivel: nivelEnArea(e, a) }))
  }
  return [{ grupo: nombre, nivel }]
}

export function resultadosConsolidado(b: Cuerpo): Omit<ResultadoConsolidadoRow, "total_count">[] {
  const agrupar = b.AGRUPAR_POR ?? "ESTABLECIMIENTO"
  const ciclos = new Set(ciclosDelAlcance(b).map((c) => c.id))
  const grupos = new Map<string, ConteoNiveles & { en_firme: number }>()
  for (const e of evaluacionesDb) {
    if (!ciclos.has(e.cicloId) || e.estado !== "EN_FIRME" || anulada(e)) continue
    for (const { grupo, nivel } of gruposDe(e, agrupar)) {
      const celda = nivel ? CELDA[nivel] : null
      if (!celda) continue
      const g = grupos.get(grupo) ?? { en_firme: 0, sobresaliente: 0, satisfactorio: 0, no_satisfactorio: 0 }
      g.en_firme++
      g[celda]++
      grupos.set(grupo, g)
    }
  }
  const minimo = parametrosDb.grupo_minimo_resultados
  return [...grupos.entries()]
    .sort(([a], [z]) => a.localeCompare(z, "es"))
    .map(([grupo, g]) => {
      const conteos = Object.fromEntries(CELDAS_NIVEL.map((c) => [c, g[c]])) as ConteoNiveles
      const { valores, reservadas } = reservarFila(conteos, minimo)
      return { grupo, en_firme: g.en_firme, ...valores, reservadas, grupo_minimo: minimo }
    })
}

/** Exportación estructurada (D.8): solo el Administrador y el Supervisor territorial. */
function sinExportacion() {
  return sinPermiso() ?? (funcionActiva().contexto.nivel === "TERRITORIAL" ? null : error("La exportación estructurada es de la entidad territorial.", 403))
}

/** Una fila por establecimiento y agrupación, con las mismas celdas reservadas de los resultados. */
function filasExportacion(anio: number, ees: number[], agrupar: AgruparConsolidado) {
  const ids = [...new Set(ciclosDb.filter((c) => c.tipo === "ESTABLECIMIENTO" && c.anio === anio).map((c) => c.establecimientoId!))]
    .filter((id) => ees.length === 0 || ees.includes(id))
    .sort((a, z) => (establecimiento(a)?.nombre ?? "").localeCompare(establecimiento(z)?.nombre ?? "", "es"))
  return ids.flatMap((id) => {
    const nombre = establecimiento(id)?.nombre ?? ""
    return resultadosConsolidado({ CICLO: anio, BUSCAR: nombre, AGRUPAR_POR: agrupar })
      .filter((r) => agrupar !== "ESTABLECIMIENTO" || r.grupo === nombre)
      .map((r) => ({
        ...r,
        grupo: agrupar === "SEDE" ? r.grupo.slice(nombre.length + 3) : r.grupo,
        ciclo: anio,
        codigo_dane: `1680010001${id}`,
        establecimiento: nombre,
      }))
  })
}

/** Contrato: docs/evaluacion-desempeno/contrato-back.md §6. */
export const evaluacionDesempenoConsolidadoHandlers = [
  http.post(`${BASE}/consolidado/avance`, async ({ request }) => {
    await delay(250)
    const no = sinPermiso()
    if (no) return no
    const b = (await request.json()) as Cuerpo
    return rows(paginar(ciclosDelAlcance(b).map((c) => filaAvance(c.id)), b))
  }),

  http.get(`${BASE}/consolidado/exportacion/opciones`, async () => {
    await delay(150)
    const no = sinExportacion()
    if (no) return no
    const anios = new Set(
      evaluacionesDb.filter((e) => e.estado === "EN_FIRME" && !anulada(e)).map((e) => ciclosDb.find((c) => c.id === e.cicloId)?.anio),
    )
    const ciclos = [...anios].filter((a): a is number => a != null).sort((a, z) => z - a)
    const ids = new Set(ciclosDb.map((c) => c.establecimientoId).filter((id): id is number => id != null))
    const establecimientos = [...ids].map((id) => ({ id, nombre: establecimiento(id)?.nombre ?? "" })).sort((a, z) => a.nombre.localeCompare(z.nombre))
    return rows([{ ciclos, establecimientos, grupo_minimo: parametrosDb.grupo_minimo_resultados }])
  }),

  http.post(`${BASE}/consolidado/exportacion`, async ({ request }) => {
    await delay(250)
    const no = sinExportacion()
    if (no) return no
    const b = (await request.json()) as { CICLO?: number; ESTABLECIMIENTOS?: number[]; AGRUPAR_POR?: AgruparConsolidado }
    if (!b.CICLO) return error("Elija el ciclo.", 400)
    return rows(filasExportacion(Number(b.CICLO), b.ESTABLECIMIENTOS ?? [], b.AGRUPAR_POR ?? "ESTABLECIMIENTO"))
  }),

  http.post(`${BASE}/consolidado/resultados`, async ({ request }) => {
    await delay(250)
    const no = sinPermiso()
    if (no) return no
    const b = (await request.json()) as Cuerpo
    return rows(paginar(resultadosConsolidado(b), b))
  }),
]
