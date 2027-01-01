export type ModoAsistencia = "CLASE" | "DIARIA"

export interface PeriodoPortal {
  id: number
  nombre: string
  desde: string
  hasta: string
  actual: boolean
}

export interface ContextoAcademico {
  estudiante: string
  establecimiento: string
  grado: string
  grupo: string
  grupoId: number
  jornada: string
  anio: number | null
  formativo: boolean
  notaMaxima: number
  decimales: number
  asignaturasPlan: number
  modoAsistencia: ModoAsistencia
  periodos: PeriodoPortal[]
  /** Rótulos del referente del grado (Reglas 13 y 14). */
  rotuloArea: string
  rotuloEjecucion: string
}

export interface ActividadAgenda {
  id: number
  titulo: string
  asignatura: string
  fechaInicio: string
  fechaCierre: string
  conResultado: boolean
}

export interface RecursoActividad {
  tipo: "ARCHIVO" | "URL"
  nombre: string
  archivoId: number | null
  url: string | null
}

export interface ActividadProxima {
  id: number
  titulo: string
  descripcion: string
  asignatura: string
  fechaInicio: string
  fechaCierre: string
  recursos: RecursoActividad[]
}

export interface ResultadoAgenda {
  id: number
  titulo: string
  asignatura: string
  fechaCierre: string
  resultado: number | null
  resultadoOriginal: number | null
  valoracion: string | null
  momento: string | null
  registradoAt: string | null
}

export interface EvidenciaActividad {
  archivoId: number
  nombre: string
}

export interface ResultadoActividad {
  nota: number | null
  notaOriginal: number | null
  valoracion: string | null
  momento: string | null
  registradoAt: string | null
  enlace: string | null
  evidencias: EvidenciaActividad[]
}

export interface DetalleActividad extends ActividadProxima {
  formativo: boolean
  resultado: ResultadoActividad | null
}

export type RegistroAsistencia = "FALLA" | "RETRASO"
export type EstadoAviso = "POR_REVISAR" | "ACEPTADA" | "RECHAZADA"

export interface RegistroAsistenciaFila {
  fecha: string
  asignaturaId: number | null
  asignatura: string | null
  registro: RegistroAsistencia
  justificada: boolean
  avisoId: number | null
  avisoEstado: EstadoAviso | null
  avisoMotivo: string | null
}

export interface AusenciaPorInformar {
  fecha: string
  asignaturaId: number | null
  asignatura: string | null
  fechaLimite: string | null
}

export interface FilaHorario {
  orden: number
  tipo: "BLOQUE" | "RECESO"
  franja: string
  leyenda: string
  /** Lunes a sábado (índices 0 a 5). */
  dias: Array<{ asignatura: string; docente: string }>
  jornada: string
  responsable: string
}

export type ReporteInforme =
  | "boletin"
  | "informes-narrativo-periodo"
  | "informes-final-documento"
  | "informes-narrativo-final"

export interface InformePortal {
  tipo: "PERIODO" | "FINAL"
  periodoId: number | null
  nombre: string
  desde: string | null
  hasta: string | null
  disponible: boolean
  reporte: ReporteInforme
  nivel: string | null
}

export interface PerfilTipoActividad {
  tipo: string
  promedio: number
  actividades: number
}
