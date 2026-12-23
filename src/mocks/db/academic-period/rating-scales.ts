import { iconosDb } from "@/mocks/db/listas-valor"
import type { TeachingLevel } from "@/features/establishment/academic-period/api/types/rating-scales"

export const teachingLevelsDb: TeachingLevel[] = [
  { id: 1, nombre: "Preescolar", grados: ["Prejardín", "Jardín", "Transición"] },
  {
    id: 2,
    nombre: "Básica primaria",
    grados: ["Primero", "Segundo", "Tercero", "Cuarto", "Quinto"],
  },
  {
    id: 3,
    nombre: "Básica secundaria",
    grados: ["Sexto", "Séptimo", "Octavo", "Noveno"],
  },
  { id: 4, nombre: "Media", grados: ["Décimo", "Undécimo"] },
  { id: 5, nombre: "Educación superior", grados: [] },
]

export function resolveTeachingLevels(ids: number[]): TeachingLevel[] {
  return teachingLevelsDb.filter((level) => ids.includes(level.id))
}

// Una fila = una valoración en UN nivel (igual que `TESCALA_VALORACION` real
// — una escala con varios niveles son varias filas con el mismo
// nombre/abreviacion/tipoId, una por nivel). `tipoId`/`iconoId`/
// `iconoCategoria` son los pk sintéticos que arma `select-catalog.ts` para
// TIPO_VALORACION/GRAFICA_CARITA/GRAFICA_SIMBOLO — se resuelven a
// valor/nombre al leer, igual que el backend real resuelve por TLISTA_VALOR.
export interface RatingScaleRow {
  id: number
  nombre: string
  abreviacion: string
  tipoId: number | null
  iconoId: number | null
  iconoCategoria: "ICONOGRAFIA" | "GRAFICA_CARITA" | "GRAFICA_SIMBOLO" | null
  teachingLevelId: number
  notaMinima: number
  notaMaxima: number
  notaEquivalente: number
  academicPeriodId: number
}

// Íconos de la Iconografía (lista ICONOGRAFIA), la misma que ofrece el diálogo: con las caritas
// de GRAFICA_CARITA, Modificar abría con la Iconografía vacía.
// Escala de 0 a 10 del período 1 (Básica primaria y Secundaria), contigua con
// paso 0,1 como pide la Regla 51. tipoId: 1 Aprobatoria, 2 No aprobatoria (E.4.ESC.2).
const SEED_SCALE = [
  { nombre: "Superior", abreviacion: "S", tipoId: 1, icono: "Muy feliz", min: 9, max: 10, eq: 9.5 },
  { nombre: "Alto", abreviacion: "A", tipoId: 1, icono: "Feliz", min: 8, max: 8.9, eq: 8.5 },
  { nombre: "Básico", abreviacion: "B", tipoId: 1, icono: "Neutral", min: 6, max: 7.9, eq: 7 },
  { nombre: "Bajo", abreviacion: "BJ", tipoId: 2, icono: "Triste", min: 0, max: 5.9, eq: 3 },
]

// E.4.ESC.4: Básica secundaria con un hueco (7,6 a 7,9) y un cruce (Bajo y Básico, 6,0 a 6,2).
const SEED_SECUNDARIA = SEED_SCALE.map((v) => ({ ...v, max: { B: 7.5, BJ: 6.2 }[v.abreviacion] ?? v.max }))

export const ratingScalesDb: RatingScaleRow[] = [2, 3].flatMap((teachingLevelId, l) =>
  (teachingLevelId === 3 ? SEED_SECUNDARIA : SEED_SCALE).map((v, i) => ({
    id: l * SEED_SCALE.length + i + 1,
    nombre: v.nombre,
    abreviacion: v.abreviacion,
    tipoId: v.tipoId,
    iconoId: iconosDb.find((i) => i.nombre === v.icono)?.pkIcono ?? null,
    iconoCategoria: "ICONOGRAFIA" as const,
    teachingLevelId,
    notaMinima: v.min,
    notaMaxima: v.max,
    notaEquivalente: v.eq,
    descripcion: null,
    academicPeriodId: 1,
  })),
)

export function nextRatingScaleId(): number {
  return ratingScalesDb.reduce((max, row) => Math.max(max, row.id), 0) + 1
}
