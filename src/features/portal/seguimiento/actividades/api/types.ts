export type EstadoInscripcion = "INSCRITO" | "RETIRADO" | "FINALIZO"
export type EstadoServicioSocial = "CUMPLIDO" | "EN_CURSO"

export interface ActividadExtracurricular {
  id: number
  nombre: string
  horario: string
  estado: EstadoInscripcion
}

export interface ServicioSocial {
  horas: number
  horasRequeridas: number
  estado: EstadoServicioSocial
  gradosTexto: string
}

export interface AvisoServicioSocial {
  horasFaltan: number
  finAnio: string
}

/** Actividades y servicio social del estudiante (W.14); `aplica` false: no es de Media. */
export interface ActividadesServicioSocial {
  aplica: boolean
  estudiante: string
  actividades: ActividadExtracurricular[]
  servicioSocial: ServicioSocial | null
  aviso: AvisoServicioSocial | null
}

/** Estrategia de permanencia de la que el estudiante es o fue beneficiario (V657); solo la ve el acudiente. */
export interface EstrategiaPermanencia {
  id: number
  nombre: string
  fechaIngreso: string | null
  fechaSalida: string | null
}
