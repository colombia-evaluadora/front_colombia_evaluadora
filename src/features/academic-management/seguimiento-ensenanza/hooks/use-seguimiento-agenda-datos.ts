import type { DocenteGrupo } from "@/features/planeador/api/query/use-docente-grupos-query"
import type { PlaneadorCalendarioDatos } from "@/features/planeador/hooks/use-planeador-calendario-datos"
import type { PlaneadorCalendarioVista } from "@/features/planeador/hooks/use-planeador-calendario-vista"

import {
  useSeguimientoAgendaActividadesQuery,
  useSeguimientoAgendaClasesQuery,
  useSeguimientoAgendaResumenQuery,
} from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-agenda-query"
import type {
  AgendaActividadDto,
  AgendaClaseDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"
import {
  acotarRangoAgenda,
  areasDeAgenda,
  clasesDeAgenda,
  diasInhabilesDeAgenda,
  filtrarAgenda,
  toActividadAgenda,
  toConteos,
} from "@/features/academic-management/seguimiento-ensenanza/lib/agenda-adaptadores"
import { pluralComunDeAgenda } from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

const SIN_FILAS: never[] = []

/** Grupos que aparecen en la agenda, para el filtro «Grado y grupo» (el backend no filtra la agenda). */
function gruposDeAgenda(actividades: AgendaActividadDto[], clases: AgendaClaseDto[]): DocenteGrupo[] {
  const grupos = new Map<number, DocenteGrupo>()
  for (const { fk_tgrupo, grupo, grado_grupo } of [...actividades, ...clases]) {
    if (fk_tgrupo == null || !grupo || grupos.has(fk_tgrupo)) continue
    const grado = grado_grupo?.endsWith(grupo) ? grado_grupo.slice(0, grado_grupo.length - grupo.length) : ""
    grupos.set(fk_tgrupo, {
      grupoId: fk_tgrupo,
      grupoCodigo: grupo,
      grupoNombre: grupo,
      gradoId: 0,
      gradoCodigo: grado,
      gradoNombre: grado,
      nivelEnsenanzaId: 0,
      nivelEnsenanzaNombre: "",
      etiqueta: grado_grupo || undefined,
    })
  }
  return [...grupos.values()].sort((a, b) =>
    `${a.gradoCodigo}${a.grupoCodigo}`.localeCompare(`${b.gradoCodigo}${b.grupoCodigo}`, "es", { numeric: true }),
  )
}

/** Lo que la agenda añade al calendario del Planeador: quién es el Responsable, el período efectivo y si aún carga. */
export interface SeguimientoAgendaDatos extends PlaneadorCalendarioDatos {
  docenteNombre: string
  /** Nombre del período que aplicó el backend (el elegido o el vigente por omisión); vacío mientras no llega. */
  periodoNombre: string
  /** Primera carga de actividades o clases: sin datos previos que mostrar. */
  cargando: boolean
}

/** Misma forma que `usePlaneadorCalendarioDatos`, con los datos de la agenda de un Responsable de enseñanza. */
export function useSeguimientoAgendaDatos(funcionario: number, vista: PlaneadorCalendarioVista): SeguimientoAgendaDatos {
  const { grupoId, asignaturaId, periodoId } = vista.filtros
  const params = { funcionario, ...acotarRangoAgenda(vista.rango.desde, vista.rango.hasta), periodo: periodoId }
  const actividadesQuery = useSeguimientoAgendaActividadesQuery(params)
  const clasesQuery = useSeguimientoAgendaClasesQuery(params)
  const resumenQuery = useSeguimientoAgendaResumenQuery(params)

  const actividadesRaw = actividadesQuery.data ?? SIN_FILAS
  const clasesRaw = clasesQuery.data ?? SIN_FILAS
  const filtro = { grupoId, asignaturaId }
  const actividades = filtrarAgenda(actividadesRaw, filtro)
  const areas = areasDeAgenda([...actividadesRaw, ...clasesRaw])

  return {
    tabs: [],
    // El calendario toma las opciones del filtro «Área» de las pestañas visibles: una sola con las áreas de la agenda.
    tabsVisibles: [{ rotulo: "", referenteId: null, grados: [], asignaturas: areas, gradoIds: [], pares: [] }],
    tabActiva: undefined,
    nivelId: undefined,
    sede: undefined,
    pares: undefined,
    unidadTabs: undefined,
    rotulosUnidadPlural: "",
    rotuloUnidad: "",
    errorTabs: null,
    errores: [actividadesQuery.error, clasesQuery.error, resumenQuery.error],
    niveles: [],
    referentes: [],
    hayVariosNiveles: false,
    conteos: toConteos(resumenQuery.data),
    actividades: actividades.map(toActividadAgenda),
    clases: clasesDeAgenda(filtrarAgenda(clasesRaw, filtro)),
    diasInhabiles: diasInhabilesDeAgenda(clasesRaw),
    grupos: gruposDeAgenda(actividadesRaw, clasesRaw),
    rotulosPlural: pluralComunDeAgenda(actividades.map((a) => a.rotulo_ejecucion)) ?? "",
    docenteNombre: resumenQuery.data?.docente_nombre ?? "",
    periodoNombre: resumenQuery.data?.periodo_nombre ?? "",
    cargando: actividadesQuery.isPending || clasesQuery.isPending,
  }
}
