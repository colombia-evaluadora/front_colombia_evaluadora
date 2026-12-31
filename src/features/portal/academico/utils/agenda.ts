import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import type { PlaneadorCalendarioDatos } from "@/features/planeador/hooks/use-planeador-calendario-datos"
import type { ActividadAgenda } from "@/features/portal/academico/api/types"

/** Con resultado, completada; dentro de su ventana, en curso; el resto, programada (el portal no marca retrasos). */
export function toActividadCalendarioPortal(a: ActividadAgenda, hoy: string): ActividadCalendario {
  const enCurso = a.fechaInicio <= hoy && hoy <= a.fechaCierre
  return {
    id: a.id,
    titulo: a.titulo,
    fecha: a.fechaInicio,
    fechaInicio: a.fechaInicio,
    fechaCierre: a.fechaCierre,
    status: a.conResultado ? "completada" : enCurso ? "en-curso" : "programada",
    asignatura: a.asignatura,
    area: a.asignatura,
  }
}

/** Lo que el calendario del Planeador pide además de las actividades: nada, la agenda del portal es de solo lectura. */
export function datosCalendarioPortal(
  actividades: ActividadCalendario[],
  error: unknown,
): PlaneadorCalendarioDatos {
  return {
    tabs: [],
    tabsVisibles: [],
    tabActiva: undefined,
    nivelId: undefined,
    sede: undefined,
    pares: undefined,
    unidadTabs: undefined,
    rotulosUnidadPlural: "",
    rotuloArea: "Asignatura",
    rotuloUnidad: "",
    errorTabs: null,
    errores: [error],
    niveles: [],
    referentes: [],
    hayVariosNiveles: false,
    conteos: undefined,
    actividades,
    clases: [],
    diasInhabiles: [],
    grupos: [],
    rotulosPlural: "",
  }
}
