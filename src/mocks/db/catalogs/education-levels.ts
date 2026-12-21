import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog";

/** Nivel educativo de enseñanza (NIVEL_ENSENANZA). */
export const EDUCATION_LEVELS: CatalogItem[] = [
  { id: 1, code: "PRESCHOOL", name: "Preescolar" },
  { id: 2, code: "PRIMARY", name: "Básica primaria" },
  { id: 3, code: "SECONDARY", name: "Básica secundaria" },
  { id: 4, code: "HIGH", name: "Media" },
  { id: 5, code: "NA", name: "No aplica" },
]

/** Nivel educativo alcanzado (ULT_NIVEL): categoría distinta de la de enseñanza. */
export const HIGHEST_EDUCATION_LEVELS: CatalogItem[] = [
  { id: 11, code: "BACHILLER", name: "Bachiller" },
  { id: 12, code: "NORMALISTA", name: "Normalista superior" },
  { id: 13, code: "TECNOLOGO", name: "Técnico o tecnólogo" },
  { id: 14, code: "LICENCIADO", name: "Licenciado" },
  { id: 15, code: "PROFESIONAL", name: "Profesional" },
  { id: 16, code: "ESPECIALIZACION", name: "Especialización" },
  { id: 17, code: "MAESTRIA", name: "Maestría" },
  { id: 18, code: "DOCTORADO", name: "Doctorado" },
]
