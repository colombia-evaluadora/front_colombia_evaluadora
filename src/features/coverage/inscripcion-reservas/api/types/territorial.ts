/** Alcance del Supervisor y del Administrador territorial. Su gestión (Cobertura Educativa, Sección 3.10) está en PIGSE. */
export interface ContextoTerritorial {
  /** "Supervisor territorial" o "Administrador territorial". */
  rol: string
  /** Establecimientos de su alcance. */
  establecimientos: {
    id: number
    nombre: string
    /** Oferente de cupo contratado (Regla 76). */
    oferente?: boolean
    /** Solo un establecimiento del sector No oficial puede ser oferente. */
    noOficial?: boolean
  }[]
  /** Solo el Administrador territorial publica y amplía el calendario de cobertura (3.10). */
  puedeGestionarCalendario: boolean
}

export type TipoCupo = "OFICIAL" | "CONTRATADO"
