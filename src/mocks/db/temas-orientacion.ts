import type { CatalogoMock } from "@/mocks/db/citaciones-compromisos"

/** Lista de Valores TEMA_ORIENTACION_TERRITORIAL (sso V430), como la siembra el backend. */
export const TEMAS_ORIENTACION_MOCK: CatalogoMock[] = [
  { pk: 9101, nombre: "Cobertura", valor: "COBERTURA" },
  { pk: 9102, nombre: "Extraedad", valor: "EXTRAEDAD" },
  { pk: 9103, nombre: "Permanencia", valor: "PERMANENCIA" },
  { pk: 9104, nombre: "Traslados", valor: "TRASLADOS" },
  { pk: 9105, nombre: "Matrícula", valor: "MATRICULA" },
  { pk: 9106, nombre: "Calendario", valor: "CALENDARIO" },
  { pk: 9107, nombre: "Otro", valor: "OTRO" },
  // Temas de las orientaciones del prototipo (E.1.ORI.3).
  { pk: 9108, nombre: "Inasistencia", valor: "INASISTENCIA" },
  { pk: 9109, nombre: "Inclusión", valor: "INCLUSION" },
]
