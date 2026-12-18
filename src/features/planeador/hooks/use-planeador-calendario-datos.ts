import { useSedesOpcionesQuery } from "@/features/academic-management/asistencia/api/query/use-sedes-opciones-query"
import { useAsistenciaCalendarioMesesQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-calendario-query"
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
import { useDiasInhabilesMesesQuery } from "@/features/planeador/api/query/use-dias-inhabiles-meses-query"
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
  } = usePlaneadorNiveles({ nivel, rotulo, referente })

  const { data: conteos, error: errorStats } = useActividadesStatsQuery({
    search: buscar,
    instrumento,
    gradoAsignaturaPares: pares,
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
  const mesesConSede = sede == null ? [] : vista.meses
  const clases = useAsistenciaCalendarioMesesQuery(
    {
      SEDE: sede ?? 0,
      GRUPO: vista.filtros.grupoId,
      ASIGNATURA: vista.filtros.asignaturaId,
      MIAS: !scope.puedeElegirDocente,
    },
    mesesConSede,
  )
  const diasInhabiles = useDiasInhabilesMesesQuery(sede, vista.meses)

  return {
    tabs,
    tabsVisibles,
    tabActiva,
    nivelId,
    sede,
    pares,
    unidadTabs,
    rotulosUnidadPlural,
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
