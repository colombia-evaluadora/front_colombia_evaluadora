import type { EstablecimientoOpcionRow } from "@/features/configuracion-reportes/api/rows"

export interface DocumentoBaseMock {
  pk: number
  codigo: string
  nombre: string
  modulo: string
}

/** Muestra del catálogo de documentos configurables (informe, Sección 2): textos de módulo y documento de la especificación. */
export const documentosBaseDb: DocumentoBaseMock[] = [
  {
    pk: 1,
    codigo: "CONSTANCIA_ESTUDIO",
    nombre: "Constancia de estudio",
    modulo: "Cobertura Educativa",
  },
  {
    pk: 2,
    codigo: "CERTIFICADO_CALIFICACIONES",
    nombre: "Certificado de calificaciones",
    modulo: "Cobertura Educativa",
  },
  {
    pk: 3,
    codigo: "LIBRO_CALIFICACIONES_FINALES",
    nombre: "Libro de registro de calificaciones finales",
    modulo: "Cobertura Educativa",
  },
  {
    pk: 4,
    codigo: "CARNE_ESTUDIANTIL",
    nombre: "Carné estudiantil",
    modulo: "Cobertura Educativa",
  },
  {
    pk: 5,
    codigo: "INFORME_PERIODO",
    nombre: "Informe de período (boletín)",
    modulo: "Gestión Académica",
  },
  { pk: 6, codigo: "INFORME_FINAL", nombre: "Informe final", modulo: "Gestión Académica" },
  {
    pk: 7,
    codigo: "REPORTE_SECUENCIA_ACTIVIDADES",
    nombre: "Reporte de la Unidad temática o el Proyecto pedagógico",
    modulo: "Gestión Académica",
  },
  { pk: 8, codigo: "DIPLOMA", nombre: "Diploma", modulo: "Cobertura Educativa" },
  { pk: 9, codigo: "REMISION_EXTERNA", nombre: "Remisión externa", modulo: "Gestión Estudiantil" },
  {
    pk: 10,
    codigo: "EDICTO_NOTIFICACION",
    nombre: "Edicto de notificación",
    modulo: "Evaluación del Desempeño",
  },
]

export const establecimientosDocumentosDb: EstablecimientoOpcionRow[] = [
  { id: 1, nombre: "IE Central" },
  { id: 2, nombre: "IE Norte" },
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
