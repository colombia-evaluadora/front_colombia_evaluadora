import type { InformesSearch } from "@/features/coverage/informes-reportes/api/schema"

// Estudiantes fuera de matrícula (C.4.FUE; Sección 3.9).

export const SITUACIONES_FUERA = [
  { value: "RETIRADO", label: "Retirado" },
  { value: "SIN_CONTINUIDAD", label: "Sin continuidad" },
  { value: "SIN_CUPO_PLATAFORMA", label: "Sin cupo en la plataforma" },
]

/** Una situación del estudiante, con su fecha y su motivo (de retiro o de liberación). */
export interface SituacionFuera {
  situacion: string
  fecha: string | null
  motivo: string | null
  liberadaPorRetiro: boolean
}

/** Una fila por estudiante, con una etiqueta por situación (Sección 3.9). */
export interface FueraMatricula {
  clave: string
  situaciones: SituacionFuera[]
  /** Resumen de las situaciones en texto (el export lo usa como columna). */
  situacion: string
  estudiante: string
  grado: string | null
  municipio: string | null
  establecimientoId: number | null
  origen: string | null
  fecha: string | null
  motivo: string | null
  matriculaId: number | null
  reservaId: number | null
  inscripcionId: number | null
}

/** Fila de la agrupación por Establecimiento (C.4.FUE.1e). */
export interface FueraPorEstablecimiento {
  establecimientoId: number
  establecimiento: string
  estudiantes: number
  matriculados: number
  /** null sin matriculados en el año. */
  porcentaje: number | null
}

/** Filtros del informe; los reusa el export. */
export const filtrosFuera = (s: InformesSearch) => ({
  ANIO: s.anio ?? null,
  GRADO: s.grado ?? null,
  MUNICIPIO: s.municipio ?? null,
  ESTABLECIMIENTO: s.establecimiento ?? null,
  SITUACION: s.situacionFuera ?? null,
})
