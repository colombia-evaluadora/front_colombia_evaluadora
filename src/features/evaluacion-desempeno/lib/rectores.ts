import type { EstadoEvaluacion, EvaluacionRector } from "@/features/evaluacion-desempeno/api/types"

const ASIGNABLES: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA"]
const REASIGNABLES: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO"]

/** Asignar solo llena las evaluaciones sin evaluador: cambiarlo es una reasignación (informe, Secciones 3.3 y 7.1). */
export const pendienteDeEvaluador = (r: EvaluacionRector) => r.evaluadorId == null && ASIGNABLES.includes(r.estado)

export function accionEvaluador(r: EvaluacionRector) {
  const reasignar = r.evaluadorId != null
  return { reasignar, habilitada: (reasignar ? REASIGNABLES : ASIGNABLES).includes(r.estado) }
}

/** Aviso según lo que el servidor cambió de verdad. */
export function avisoAsignacion(actualizadas: number, elegidos: number): { mensaje: string; variant: "success" | "warning" | "error" } {
  if (actualizadas === 0) {
    return { mensaje: "No se pudo asignar el evaluador: los rectores elegidos ya tienen uno. Para cambiarlo, use «Reasignar evaluador».", variant: "error" }
  }
  if (actualizadas < elegidos) {
    return { mensaje: `Evaluador asignado a ${actualizadas} de ${elegidos} rectores; los demás no estaban pendientes de evaluador.`, variant: "warning" }
  }
  return { mensaje: actualizadas === 1 ? "Evaluador de rectores asignado." : `Evaluador asignado a ${actualizadas} rectores.`, variant: "success" }
}
