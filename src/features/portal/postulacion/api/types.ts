export type FormaConvocatoria = "ABIERTA" | "ORIGEN"

export type EstadoConvocatoria =
  | "PROGRAMADA"
  | "EN_POSTULACION"
  | "EN_SELECCION"
  | "PUBLICADA"
  | "CERRADA"

export type EstadoPostulacion =
  | "INSCRITO"
  | "EN_LISTA_ESPERA"
  | "REGISTRADO"
  | "ADSCRITO"
  | "NO_SELECCIONADA"
  | "DESCARTADA"
  | "RETIRADA"
  | "ANULADA"

export type RegistradaPor = "ESTUDIANTE" | "ACUDIENTE" | "ESTABLECIMIENTO"

export interface ConvocatoriaPostulacion {
  id: number
  receptor: string
  forma: FormaConvocatoria
  estado: EstadoConvocatoria
  inicio: string
  cierre: string
  publicacion: string | null
  limiteMatricula: string
  listaEspera: boolean
}

export interface OpcionPostulacion {
  orden: number
  receptor: string
  esAdscripcion: boolean
  sede: string
  jornada: string
  grado: string
  especialidad: string
  cupoId: number
}

/** La postulación vigente; el estado ya viene filtrado por el back (Regla 52: antes de publicar, Inscrito). */
export interface PostulacionVigente {
  id: number
  numero: string
  estado: EstadoPostulacion
  registradaPor: RegistradaPor
  registro: string
  resultadoPublicado: boolean
  posicion: number | null
  limiteMatricula: string | null
  motivoAnulacion: string
  opcion: OpcionPostulacion
}

export interface FichaEspecialidad {
  descripcion: string
  actividades: string
}

export interface EspecialidadConvocatoria {
  id: number
  nombre: string
  ficha: FichaEspecialidad
}

export interface CupoConvocatoria {
  id: number
  label: string
  especialidadId: number
  cupo: number
  disponibles: number
  enEspera: number
}

export interface ConvocatoriaOpciones {
  id: number
  receptorId: number
  receptor: string
  cierre: string
  limiteMatricula: string
  especialidades: EspecialidadConvocatoria[]
  cupos: CupoConvocatoria[]
}

export interface OpcionesPostulacion {
  especialidadPrincipalId: number | null
  convocatorias: ConvocatoriaOpciones[]
}

export interface Postulacion {
  anio: number
  grado: string
  grupo: string
  jornada: string
  establecimiento: string
  convocatoria: ConvocatoriaPostulacion | null
  postulacion: PostulacionVigente | null
  puedePostular: boolean
  puedeModificar: boolean
  puedeAnular: boolean
  opciones: OpcionesPostulacion | null
}
