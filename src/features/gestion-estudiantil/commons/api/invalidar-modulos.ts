import type { QueryClient, QueryKey } from "@tanstack/react-query"

import { actividadesKeys } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query-keys"
import { citacionesKeys } from "@/features/gestion-estudiantil/citaciones/api/query-keys"
import { convivenciaKeys } from "@/features/gestion-estudiantil/convivencia/api/query-keys"
import { orientacionKeys } from "@/features/gestion-estudiantil/inclusion/orientacion/api/query-keys"
import { piarKeys } from "@/features/gestion-estudiantil/inclusion/piar/api/query-keys"
import { observadorKeys } from "@/features/gestion-estudiantil/observador/api/query-keys"
import { prevencionKeys } from "@/features/gestion-estudiantil/prevencion/api/query-keys"
import { reconocimientosKeys } from "@/features/gestion-estudiantil/reconocimientos/api/query-keys"
import { reintegracionKeys } from "@/features/gestion-estudiantil/reintegracion/api/query-keys"

/** Historia escolar e informe de inclusión: sus claves cuelgan de estas raíces. */
const HISTORIA: QueryKey = ["historia-escolar"]
const INFORME: QueryKey = ["inclusion", "informe"]

/**
 * Lo que cambia en pantalla al escribir en cada módulo: el suyo y los que muestran sus datos. Va por
 * relación y no «todo Gestión estudiantil» porque lo invalidado se vuelve a descargar al preparar sin conexión.
 */
const AFECTADOS = {
  // Una anotación Tipo II o III abre un caso; «Preocupa la permanencia» alimenta las señales del tablero.
  observador: [observadorKeys.all, convivenciaKeys.all, prevencionKeys.all],
  // El Observador enlaza el caso y el proceso de cada anotación; abrir un proceso crea la citación a descargos.
  convivencia: [convivenciaKeys.all, observadorKeys.all, citacionesKeys.all, prevencionKeys.all, reintegracionKeys.all],
  citaciones: [citacionesKeys.all, convivenciaKeys.all],
  // «Mis reportes y remisiones» del Observador (Orientación) lista los reportes de consumo y de salud mental.
  prevencion: [prevencionKeys.all, orientacionKeys.all, convivenciaKeys.all, reintegracionKeys.all, citacionesKeys.all],
  reintegracion: [reintegracionKeys.all, convivenciaKeys.all, prevencionKeys.all, orientacionKeys.all],
  orientacion: [orientacionKeys.all, prevencionKeys.all, piarKeys.all],
  piar: [piarKeys.all, orientacionKeys.all, HISTORIA, INFORME],
  // Las sugerencias de reconocimiento salen de la participación en actividades.
  actividades: [actividadesKeys.all, reconocimientosKeys.all],
} as const satisfies Record<string, readonly QueryKey[]>

export type ModuloGe = keyof typeof AFECTADOS

/** Claves para `invalidates` de la cola sin conexión: las mismas que al guardar con red. */
export const clavesAfectadas = (modulo: ModuloGe): readonly QueryKey[] => AFECTADOS[modulo]

/** Invalida el módulo donde se escribió y los que muestran sus datos. */
export function invalidarModulos(queryClient: QueryClient, modulo: ModuloGe) {
  for (const queryKey of AFECTADOS[modulo]) queryClient.invalidateQueries({ queryKey })
}
