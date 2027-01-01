import type { NotificacionEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { fechaHora } from "@/features/evaluacion-desempeno/lib/formato"

/** Por qué «Asistió» está o no disponible (D.2.FIC.7). `vigente`: el formulario muestra la citación registrada, sin cambios. */
export function ayudaAsistio(n: Pick<NotificacionEvaluacion, "registrada" | "puedeRegistrarAsistencia">, vigente: boolean): string {
  const r = n.registrada
  if (r?.tipo !== "PERSONAL") return "Primero registre la citación con «Notificar»."
  if (!vigente) return "Cambió la citación: regístrela con «Notificar»."
  if (r.asistio != null) return r.asistio ? "Ya se registró que asistió." : "Ya se registró que no asistió."
  return n.puedeRegistrarAsistencia ? "Indique si asistió a la citación." : `Disponible desde el ${fechaHora(r.fechaHora)}.`
}
