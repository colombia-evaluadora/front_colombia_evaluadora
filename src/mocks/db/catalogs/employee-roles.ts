import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog";

// Roles del prototipo (E.3.ROL.2, E.2.ESP.3); ids y códigos se conservan.
export const EMPLOYEE_ROLES: CatalogItem[] = [
  { id: 1, code: "RECTOR", name: "Administrador del establecimiento" },
  { id: 2, code: "SECRETARY", name: "Gestor administrativo del establecimiento" },
  { id: 3, code: "TEACHER", name: "Responsable de enseñanza" },
  { id: 4, code: "ADMIN", name: "Supervisor de sede" },
  { id: 5, code: "COORDINATOR", name: "Coordinador" },
]
