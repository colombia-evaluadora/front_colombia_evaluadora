export type TipoAnotacion = "ANOTACION" | "RECONOCIMIENTO"
export type Valoracion = "POSITIVO" | "NEGATIVO"
export type SituacionAnotacion = "TIPO_I" | "TIPO_II" | "TIPO_III"

/** Una anotación o un reconocimiento del estudiante (W.8). En Tipo II y III `detalle` y `registradoPor` no vienen. */
export interface Anotacion {
  id: number
  tipo: TipoAnotacion
  fecha: string
  codigo: string | null
  titulo: string
  detalle: string | null
  valoracion: Valoracion | null
  situacion: SituacionAnotacion | null
  registradoPor: string | null
}
