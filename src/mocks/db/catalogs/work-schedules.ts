import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog";

// Mismos ids y nombres que `jornadasDb` (lista JORNADA): los roles se asignan por sede y jornada.
export const WORK_SCHEDULES: CatalogItem[] = [
  { id: 1, code: "MORNING", name: "Mañana" },
  { id: 2, code: "AFTERNOON", name: "Tarde" },
  { id: 3, code: "NIGHT", name: "Nocturna" },
  { id: 4, code: "WEEKEND", name: "Fin de semana" },
  { id: 5, code: "SINGLE", name: "Única" },
  { id: 6, code: "FULL", name: "Completa" },
]
