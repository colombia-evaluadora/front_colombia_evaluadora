import type { QueryClient } from "@tanstack/react-query"

/**
 * Todo lo de Informes (`["informes", ...]`): la tabla del grupo, la planilla,
 * el historial, las alertas, los pendientes y el cierre. Lo llama quien cambia
 * algo de lo que sale la nota de una asignatura —calificar, observar, editar o
 * eliminar actividades, ponderaciones, unidades, asistencia— o resuelve una
 * solicitud de corrección: cualquiera de esos cambios puede crear o resolver un
 * "cambio pendiente" o una evaluación pendiente. Sin esto la pantalla de
 * Informes muestra el conteo viejo hasta que la consulta vence.
 */
export function invalidarInformes(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["informes"] })
}
