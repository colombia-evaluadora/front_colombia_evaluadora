export type MotivoNoDisponible = "SIN_MATRICULA" | "NO_HABILITADA" | "NIVEL"

export interface Constancia {
  estudiante: string
  establecimiento: string
  grado: string
  grupo: string
  jornada: string
  anio: number | null
  estado: string
  disponible: boolean
  motivo: MotivoNoDisponible | null
  dirigidaADefecto: string
}
