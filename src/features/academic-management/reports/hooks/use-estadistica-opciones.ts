import { useOpcionesEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { EstadisticaSearch } from "@/features/academic-management/reports/api/schema"
import type {
  OpcionEstadistica,
  RotulosEstadistica,
  TipoOpcionEstadistica,
} from "@/features/academic-management/reports/api/types/estadistica"
import { abreviarPeriodo, etiquetarOpciones }from "@/features/academic-management/reports/utils/estadistica-titulo"
import { nivelesEfectivos, nivelesMaximos } from "@/features/academic-management/reports/utils/estadistica-tabla"

const FORMA_TABLA = "TABLA"

const porTipo = (opciones: OpcionEstadistica[], tipo: TipoOpcionEstadistica) =>
  opciones.filter((o) => o.tipo === tipo).sort((a, b) => a.orden - b.orden)

const rotulosDe = (extra: Record<string, unknown> | undefined): RotulosEstadistica | null =>
  extra && typeof extra.rotulo_area === "string"
    ? {
        area: String(extra.rotulo_area),
        ejecucion: String(extra.rotulo_ejecucion ?? ""),
        ejecucionPlural: String(extra.rotulo_ejecucion_plural ?? ""),
        instrumento: String(extra.rotulo_instrumento ?? ""),
      }
    : null

/** Todo lo que el formulario ofrece sale de `opciones`; aquí se reparte por filtro y se resuelven los valores por defecto. */
export function useEstadisticaOpciones(search: EstadisticaSearch) {
  const query = useOpcionesEstadisticaQuery({
    establecimientos: search.establecimientos ?? [],
    sedes: search.sedes ?? [],
    anio: search.anio ?? null,
    jornadas: search.jornadas ?? [],
    periodosAcademicos: search.academicos ?? [],
    grupos: search.grupos ?? [],
  })
  const opciones = query.data ?? []

  const establecimientos = porTipo(opciones, "ESTABLECIMIENTO")
  const marcados = new Set(search.establecimientos)
  // Mientras llega la respuesta nueva se ven las opciones anteriores: no se ofrecen sedes de otro establecimiento.
  const sedes = porTipo(opciones, "SEDE").filter(
    (s) => marcados.size === 0 || s.padreId == null || marcados.has(s.padreId),
  )
  const anios = porTipo(opciones, "ANIO")
  const jornadas = porTipo(opciones, "JORNADA")
  const academicos = etiquetarOpciones(porTipo(opciones, "PERIODO_ACADEMICO"), ["sede", "jornada"])
  const nombreAcademico = new Map(academicos.map((a) => [a.id, a.nombre]))
  // Con varios períodos académicos, «PE1» se repite: se antepone de cuál es.
  const periodos = etiquetarOpciones(
    porTipo(opciones, "PERIODO_EVALUACION").map((p) => ({
      ...p,
      extra: { ...p.extra, academico: p.padreId == null ? undefined : nombreAcademico.get(p.padreId) },
    })),
    ["academico"],
  )
  const grupos = etiquetarOpciones(porTipo(opciones, "GRUPO"), ["sede", "jornada"])
  const agruparPor = porTipo(opciones, "AGRUPAR_POR")
  const mostrar = porTipo(opciones, "MOSTRAR")

  // Sin sedes en la respuesta (Responsable de grupo) la pantalla no ofrece contexto.
  const hayContexto = sedes.length > 0
  const gruposPreseleccionados = grupos.filter((g) => g.extra.preseleccionado === true).map((g) => g.id)

  const gruposElegidos = search.grupos ?? gruposPreseleccionados
  const periodosElegidos = search.periodos ?? []
  const agrupar = agruparPor.find((o) => o.valor === search.agrupar) ?? agruparPor[0]
  const forma = mostrar.find((o) => o.valor === search.mostrar) ?? mostrar.find((o) => o.valor === FORMA_TABLA) ?? mostrar[0]

  const nivelesMax = nivelesMaximos(agrupar?.extra)
  const desglosar = Boolean(search.desglosar) && nivelesMax > 1
  const niveles = nivelesEfectivos(search.niveles, nivelesMax)

  return {
    cargando: query.isPending,
    error: query.error,
    hayContexto,
    establecimientos,
    sedes,
    anios,
    jornadas,
    academicos,
    periodos,
    grupos,
    agruparPor,
    mostrar,
    gruposElegidos,
    periodosElegidos,
    agrupar,
    forma,
    nivelesMax,
    niveles,
    desglosar,
    rotulos: rotulosDe(agrupar?.extra),
    nombrePeriodo: (id: number) => periodos.find((p) => p.id === id)?.nombre ?? String(id),
    abreviarPeriodo: (nombre: string) => abreviarPeriodo(periodos, nombre),
  }
}

export type OpcionesEstadistica = ReturnType<typeof useEstadisticaOpciones>
