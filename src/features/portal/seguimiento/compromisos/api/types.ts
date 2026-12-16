export type TipoCompromiso = "ACADEMICO" | "CONVIVENCIA"
export type EstadoCompromiso = "PENDIENTE_ACEPTACION" | "VIGENTE" | "CUMPLIDO" | "INCUMPLIDO"
export type ResponsableCompromiso = "Estudiante" | "Acudiente" | "Institución"

export interface ItemCompromiso {
  orden: number
  descripcion: string
  responsable: ResponsableCompromiso
  plazo: string | null
}

/** Un compromiso del estudiante con sus ítems (W.11). */
export interface Compromiso {
  id: number
  tipo: TipoCompromiso
  estado: EstadoCompromiso
  fecha: string
  fechaRevision: string | null
  puedeAceptar: boolean
  items: ItemCompromiso[]
}
