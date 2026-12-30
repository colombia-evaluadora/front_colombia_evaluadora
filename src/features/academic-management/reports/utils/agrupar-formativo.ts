import type {
  AreaFormativa,
  EstudianteFormativo,
  FilaFormativa,
  ObjetivoObservacion,
  RegistroFormativo,
} from "@/features/academic-management/reports/api/types/formativo"

export const AREA_TRANSVERSAL = "Dimensión transversal"
export const OBS_DEFINIDA = "Definida"
export const OBS_DESACTUALIZADA = "Desactualizada"
export const OBS_PENDIENTE = "Pendiente por definir"

const clave = (a: number, b: number) => `${a}:${b}`

/** Normaliza lo que manda el back (`Definida` / `Desactualizada` / `Pendiente por definir`); lo desconocido es pendiente. */
function textoEstado(valor: string | null | undefined): string {
  return valor === OBS_DEFINIDA || valor === OBS_DESACTUALIZADA ? valor : OBS_PENDIENTE
}

/** Con áreas manda lo peor de ellas (una desactualizada o pendiente pesa más que las definidas); sin áreas, el estado transversal. */
export function estadoObservacionDelEstudiante(areas: AreaFormativa[], transversal: string | null): string {
  if (areas.length === 0) return textoEstado(transversal)
  if (areas.some((a) => a.estadoObservacion === OBS_DESACTUALIZADA)) return OBS_DESACTUALIZADA
  if (areas.every((a) => a.estadoObservacion === OBS_DEFINIDA)) return OBS_DEFINIDA
  return OBS_PENDIENTE
}

/** Una entrada por estudiante × período, con sus áreas y, en cada área, sus actividades sin repetir. */
export function agruparFormativo(filas: FilaFormativa[]): EstudianteFormativo[] {
  const estudiantes = new Map<string, EstudianteFormativo & { transversal: string | null }>()
  const areasPorEstudiante = new Map<string, Map<string, AreaFormativa>>()
  const vistas = new Set<string>()

  for (const fila of filas) {
    const k = clave(fila.matriculaId, fila.periodoId)
    let estudiante = estudiantes.get(k)
    if (!estudiante) {
      estudiante = {
        matriculaId: fila.matriculaId,
        nombre: fila.estudiante,
        documento: fila.documento,
        periodoId: fila.periodoId,
        periodoNombre: fila.periodoNombre,
        estadoPeriodo: fila.estadoPeriodo,
        evidencias: fila.evidenciasPeriodo,
        ultimaActualizacion: fila.ultimaActualizacionPeriodo,
        estadoMatricula: fila.estadoMatricula,
        estadoObservacion: OBS_PENDIENTE,
        transversal: fila.estadoObservacion,
        areas: [],
      }
      estudiantes.set(k, estudiante)
      areasPorEstudiante.set(k, new Map())
    }
    if (fila.actividadId == null) continue

    const areas = areasPorEstudiante.get(k)!
    const claveArea = String(fila.asignaturaId ?? "transversal")
    let area = areas.get(claveArea)
    if (!area) {
      area = {
        asignaturaId: fila.asignaturaId,
        nombre: fila.asignatura ?? AREA_TRANSVERSAL,
        estadoObservacion: textoEstado(fila.estadoObservacionAsignatura),
        registros: [],
      }
      areas.set(claveArea, area)
      estudiante.areas.push(area)
    }
    const vista = `${k}:${claveArea}:${fila.actividadId}`
    if (vistas.has(vista)) continue
    vistas.add(vista)
    const registro: RegistroFormativo = {
      actividadId: fila.actividadId,
      actividad: fila.actividad ?? "",
      unidad: fila.unidad,
      observacion: fila.observacion,
      momento: fila.momento,
      momentoNombre: fila.momentoNombre,
      evidencias: fila.evidencias,
      archivos: fila.archivos,
      enlace: fila.enlace,
      actualizadoEn: fila.actualizadoEn,
    }
    area.registros.push(registro)
  }

  return [...estudiantes.values()].map(({ transversal, ...estudiante }) => ({
    ...estudiante,
    estadoObservacion: estadoObservacionDelEstudiante(estudiante.areas, transversal),
  }))
}

export interface EstudiantesDelPeriodo {
  periodoId: number
  periodoNombre: string
  estudiantes: EstudianteFormativo[]
}

/** Una sección por período, en el orden en que llegaron. */
export function agruparPorPeriodo(estudiantes: EstudianteFormativo[]): EstudiantesDelPeriodo[] {
  const periodos = new Map<number, EstudiantesDelPeriodo>()
  for (const estudiante of estudiantes) {
    const periodo = periodos.get(estudiante.periodoId) ?? {
      periodoId: estudiante.periodoId,
      periodoNombre: estudiante.periodoNombre,
      estudiantes: [],
    }
    periodo.estudiantes.push(estudiante)
    periodos.set(estudiante.periodoId, periodo)
  }
  return [...periodos.values()]
}

/** El back da el estado por estudiante (Sin registros / Abierto / Cerrado); el del período es el de quien lo tiene. */
export function estadoDelPeriodo(estudiantes: EstudianteFormativo[]): string {
  if (estudiantes.some((e) => e.estadoPeriodo === "Cerrado")) return "Cerrado"
  if (estudiantes.some((e) => e.estadoPeriodo === "Abierto")) return "Abierto"
  return "Sin registros"
}

/** Lo que se pide a la IA por estudiante: una propuesta por área; sin registros, la dimensión transversal. */
export function objetivosObservacion(estudiante: EstudianteFormativo): ObjetivoObservacion[] {
  if (estudiante.areas.length === 0) {
    return [
      {
        matriculaId: estudiante.matriculaId,
        asignaturaId: null,
        estudiante: estudiante.nombre,
        area: AREA_TRANSVERSAL,
        registros: [],
      },
    ]
  }
  return estudiante.areas.map((area) => ({
    matriculaId: estudiante.matriculaId,
    asignaturaId: area.asignaturaId,
    estudiante: estudiante.nombre,
    area: area.nombre,
    registros: area.registros,
  }))
}

export function objetivosDeSeleccion(
  estudiantes: EstudianteFormativo[],
  seleccionados: ReadonlySet<number>,
): ObjetivoObservacion[] {
  return estudiantes.filter((e) => seleccionados.has(e.matriculaId)).flatMap(objetivosObservacion)
}

export type EstadoSeleccion = "ninguno" | "parcial" | "todos"

export function estadoSeleccion(total: number, seleccionados: number): EstadoSeleccion {
  if (total === 0 || seleccionados === 0) return "ninguno"
  return seleccionados >= total ? "todos" : "parcial"
}

export interface AvisoDesactualizada {
  estudiante: string
  area: string
  periodo: string
}

/** INF.2: una línea por estudiante × área cuya observación quedó atrás de un cambio en las actividades. */
export function avisosDesactualizadas(estudiantes: EstudianteFormativo[]): AvisoDesactualizada[] {
  return estudiantes.flatMap((e) => {
    const areas = e.areas.filter((a) => a.estadoObservacion === OBS_DESACTUALIZADA)
    if (areas.length === 0) {
      return e.areas.length === 0 && e.estadoObservacion === OBS_DESACTUALIZADA
        ? [{ estudiante: e.nombre, area: AREA_TRANSVERSAL, periodo: e.periodoNombre }]
        : []
    }
    return areas.map((a) => ({ estudiante: e.nombre, area: a.nombre, periodo: e.periodoNombre }))
  })
}
