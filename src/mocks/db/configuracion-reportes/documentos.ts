import type { EstablecimientoOpcionRow } from "@/features/configuracion-reportes/api/rows"

export interface DocumentoBaseMock {
  pk: number
  codigo: string
  nombre: string
  modulo: string
}

/** Los 25 documentos configurables del prototipo (informe, Sección 2), en su orden; el pk no sigue el orden de la lista. */
export const documentosBaseDb: DocumentoBaseMock[] = [
  { pk: 1, codigo: "CONSTANCIA_ESTUDIO", nombre: "Constancia de estudio", modulo: "Cobertura Educativa" },
  { pk: 2, codigo: "CERTIFICADO_CALIFICACIONES", nombre: "Certificado de calificaciones", modulo: "Cobertura Educativa" },
  { pk: 3, codigo: "LIBRO_CALIFICACIONES_FINALES", nombre: "Libro de registro de calificaciones finales", modulo: "Cobertura Educativa" },
  { pk: 11, codigo: "CONSTANCIA_RESERVA_CUPO", nombre: "Constancia de reserva de cupo", modulo: "Cobertura Educativa" },
  { pk: 4, codigo: "CARNE_ESTUDIANTIL", nombre: "Carné estudiantil", modulo: "Cobertura Educativa" },
  { pk: 5, codigo: "INFORME_PERIODO", nombre: "Informe de período (boletín)", modulo: "Gestión Académica" },
  { pk: 6, codigo: "INFORME_FINAL", nombre: "Informe final", modulo: "Gestión Académica" },
  { pk: 7, codigo: "REPORTE_SECUENCIA_ACTIVIDADES", nombre: "Reporte de la Unidad temática o el Proyecto pedagógico", modulo: "Gestión Académica" },
  { pk: 8, codigo: "DIPLOMA", nombre: "Diploma", modulo: "Cobertura Educativa" },
  { pk: 12, codigo: "ACTA_GRADUACION", nombre: "Acta de graduación", modulo: "Cobertura Educativa" },
  { pk: 13, codigo: "CERTIFICADO_BACHILLERATO_BASICO", nombre: "Certificado de estudios del Bachillerato Básico", modulo: "Cobertura Educativa" },
  { pk: 14, codigo: "CERTIFICADO_PREESCOLAR", nombre: "Certificado de estudios de Preescolar", modulo: "Cobertura Educativa" },
  { pk: 15, codigo: "OBSERVADOR_ESTUDIANTE", nombre: "Observador del estudiante", modulo: "Gestión Estudiantil" },
  { pk: 16, codigo: "ACTA_COMITE_CONVIVENCIA", nombre: "Acta de la sesión del Comité Escolar de Convivencia", modulo: "Gestión Estudiantil" },
  { pk: 17, codigo: "CITACION_ACUDIENTE", nombre: "Citación al acudiente", modulo: "Gestión Estudiantil" },
  { pk: 18, codigo: "ACTA_COMPROMISO", nombre: "Acta de compromiso", modulo: "Gestión Estudiantil" },
  { pk: 19, codigo: "COMUNICACION_CARGOS", nombre: "Comunicación de cargos", modulo: "Gestión Estudiantil" },
  { pk: 20, codigo: "ACTA_DESCARGOS", nombre: "Acta de descargos", modulo: "Gestión Estudiantil" },
  { pk: 21, codigo: "RESOLUCION_DISCIPLINARIA", nombre: "Resolución del proceso disciplinario", modulo: "Gestión Estudiantil" },
  { pk: 22, codigo: "REMISION_ORIENTACION", nombre: "Remisión a orientación", modulo: "Gestión Estudiantil" },
  { pk: 9, codigo: "REMISION_EXTERNA", nombre: "Remisión externa", modulo: "Gestión Estudiantil" },
  { pk: 23, codigo: "MENCION_HONOR", nombre: "Mención de honor", modulo: "Gestión Estudiantil" },
  { pk: 24, codigo: "CERTIFICADO_SERVICIO_SOCIAL", nombre: "Certificado de servicio social", modulo: "Gestión Estudiantil" },
  { pk: 25, codigo: "PROTOCOLO_EVALUACION", nombre: "Protocolo de evaluación de desempeño", modulo: "Evaluación del Desempeño" },
  { pk: 10, codigo: "EDICTO_NOTIFICACION", nombre: "Edicto de notificación", modulo: "Evaluación del Desempeño" },
]

export const establecimientosDocumentosDb: EstablecimientoOpcionRow[] = [
  { id: 1, nombre: "IE Central" },
  { id: 2, nombre: "IE Norte" },
  { id: 3, nombre: "IE Sur" },
]

/** Documentos Ajustados por establecimiento: pk del documento → fecha de la última modificación. */
export const ajustesDb: Record<number, Record<number, string>> = {
  1: {
    1: "2027-10-12T09:30:00",
    4: "2027-01-20T14:05:00",
    5: "2027-02-01T08:15:00",
    8: "2027-11-15T16:40:00",
  },
  2: { 2: "2027-03-08T10:00:00" },
}
