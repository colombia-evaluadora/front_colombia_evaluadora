import type { Jornada } from "@/features/establishment/academic-period/api/types/jornada"

// Catálogo de jornadas. Simula lo que en producción entrega el backend, para
// que el front no hardcodee las opciones del select. Ids 1 a 3 se conservan
// (otros mocks los usan); el orden de pantalla del prototipo (Completa, Mañana,
// Tarde, Nocturna, Fin de semana, Única) lo da `JORNADAS_ORDEN`.
export const jornadasDb: Jornada[] = [
  { id: 1, name: "Mañana" },
  { id: 2, name: "Tarde" },
  { id: 3, name: "Nocturna" },
  { id: 4, name: "Fin de semana" },
  { id: 5, name: "Única" },
  { id: 6, name: "Completa" },
]

/** Orden en que el prototipo lista las jornadas (ids de `jornadasDb`). */
export const JORNADAS_ORDEN = [6, 1, 2, 3, 4, 5]
