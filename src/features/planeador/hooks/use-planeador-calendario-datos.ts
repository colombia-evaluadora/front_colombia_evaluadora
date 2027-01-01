import { useSedesOpcionesQuery } from "@/features/academic-management/asistencia/api/query/use-sedes-opciones-query"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import type { DiaInhabil } from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import {
  useActividadesCalendarioQuery,
  type ActividadCalendario,
} from "@/features/planeador/api/query/use-actividades-calendario-query"
import {
  useActividadesStatsQuery,
  type ActividadesStatsCounts,
} from "@/features/planeador/api/query/use-actividades-stats-query"
import type { ActividadTab, ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"
import type { UnidadTab } from "@/features/planeador/api/query/use-unidades-tabs-query"
import { useClasesSedesQuery } from "@/features/planeador/api/query/use-clases-sedes-query"
import { useDiasInhabilesSedesQuery } from "@/features/planeador/api/query/use-dias-inhabiles-meses-query"
import { usePlaneadorPeriodosEvaluacionQuery } from "@/features/planeador/api/query/use-planeador-periodos-evaluacion-query"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { clasesDelNivel } from "@/features/planeador/lib/calendario-clases"
import type { DocenteGrupo } from "@/features/planeador/api/query/use-docente-grupos-query"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import type { PlaneadorCalendarioVista } from "@/features/planeador/hooks/use-planeador-calendario-vista"
import { usePlaneadorNiveles } from "@/features/planeador/hooks/use-planeador-niveles"
import type { NivelCalendario } from "@/features/planeador/lib/calendario-niveles"
import type { ReferentePestanas } from "@/features/planeador/lib/planeador-pestana"

interface Params {
  vista: PlaneadorCalendarioVista
  /** `?rotulo=` de una URL vieja. */
  rotulo: string | undefined
  /** `?nivelEnsenanza=`. */
  nivel: number | undefined
  /** `?referente=`. */
  referente: number | undefined
  buscar: string | undefined
  instrumento: number | undefined
  /** Clave de estado de `?estado=` ya normalizada, en su forma de backend. */
  estadosQuery: string | undefined
}

export interface PlaneadorCalendarioDatos {
  tabs: ActividadTab[]
  /** Pestañas de rótulo que cubre el nivel elegido (todas con «Todos los niveles»). */
  tabsVisibles: ActividadTab[]
  tabActiva: ActividadTab | undefined
  /** Nivel efectivo (`referenteId`); `undefined` = «Todos los niveles». */
  nivelId: number | undefined
  /** Sede de las clases: la planilla de asistencia la exige. */
  sede: number | undefined
  /** Pares grado:asignatura del nivel elegido, para filtrar rail, calendario y contadores. */
  pares: ActividadTabPair[] | undefined
  unidadTabs: UnidadTab[] | undefined
  /** Rótulo de la secuencia en plural y minúscula: «unidades temáticas». */
  rotulosUnidadPlural: string
  /** Rótulo de Área de lo que se ve. */
  rotuloArea: string
  /** Rótulo de la secuencia en singular de lo que se ve: encabezado de la columna. */
  rotuloUnidad: string
  errorTabs: unknown
  errores: unknown[]
  niveles: NivelCalendario[]
  referentes: ReferentePestanas[]
  /** Con más de un referente aparece el selector de nivel. */
  hayVariosNiveles: boolean
  conteos: ActividadesStatsCounts | undefined
  actividades: ActividadCalendario[]
  clases: SesionCalendario[]
  diasInhabiles: DiaInhabil[]
  grupos: DocenteGrupo[]
  /** Rótulos de lo que se ve, en plural y minúscula: «actividades y experiencias». */
  rotulosPlural: string
}

/** Todo lo que consulta el calendario: rango visible, pestaña activa, contadores, actividades, clases e inhábiles. */
export function usePlaneadorCalendarioDatos({
  vista,
  rotulo,
  nivel,
  referente,
  buscar,
  instrumento,
  estadosQuery,
}: Params): PlaneadorCalendarioDatos {
  const scope = usePlaneadorDocenteScope()
  const {
    tabs,
    unidadTabs,
    grupos,
    errorTabs,
    niveles,
    referentes,
    hayVariosNiveles,
    nivelId,
    tabsVisibles,
    tabActiva,
    pares,
    rotulosPlural,
    rotulosUnidadPlural,
    rotuloUnidad,
    rotuloArea,
  } = usePlaneadorNiveles({ nivel, rotulo, referente })

  // Los contadores cuentan lo mismo que filtra el calendario: grupo, área y período.
  const { data: periodos } = usePlaneadorPeriodosEvaluacionQuery()
  const periodo = periodos?.find((p) => p.id === vista.filtros.periodoId)
  const { data: conteos, error: errorStats } = useActividadesStatsQuery({
    search: buscar,
    instrumento,
    gradoAsignaturaPares: pares,
    grupo: vista.filtros.grupoId,
    asignatura: vista.filtros.asignaturaId,
    fechaDesde: periodo?.startDate,
    fechaHasta: periodo?.endDate,
  })
  const { data: actividades = [], error: errorCalendario } = useActividadesCalendarioQuery({
    fechaDesde: vista.rango.desde,
    fechaHasta: vista.rango.hasta,
    search: buscar,
    estados: estadosQuery,
    instrumento,
    grupo: vista.filtros.grupoId,
    asignatura: vista.filtros.asignaturaId,
    gradoAsignaturaPares: pares,
  })

  const { data: sedes } = useSedesOpcionesQuery()
  const sede = scope.sedeId ?? sedes?.[0]?.pk_sede
  // El docente ve las clases de todas sus sedes (Regla 56), aunque además coordine.
  const { planea } = usePlaneadorSoloLectura()
  const agendaPropia = !scope.puedeElegirDocente || (planea && !scope.esSuperAdmin && scope.funcionario == null)
  const sedeIds =
    scope.sedeId == null && agendaPropia ? (sedes ?? []).map((s) => s.pk_sede) : sede == null ? [] : [sede]
  const todasLasClases = useClasesSedesQuery(
    { GRUPO: vista.filtros.grupoId, ASIGNATURA: vista.filtros.asignaturaId, MIAS: agendaPropia },
    sedeIds,
    vista.meses,
  )
  const clases = clasesDelNivel(todasLasClases, pares, new Map(grupos.map((g) => [g.grupoId, g.gradoId])))
  const diasInhabiles = useDiasInhabilesSedesQuery(sedeIds, vista.meses)

  return {
    tabs,
    tabsVisibles,
    tabActiva,
    nivelId,
    sede,
    pares,
    unidadTabs,
    rotulosUnidadPlural,
    rotuloArea,
    rotuloUnidad,
    errorTabs,
    errores: [errorTabs, errorStats, errorCalendario],
    niveles,
    referentes,
    hayVariosNiveles,
    conteos,
    actividades,
    clases,
    diasInhabiles,
    grupos,
    rotulosPlural,
  }
}
