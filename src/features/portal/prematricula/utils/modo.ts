import type { Prematricula } from "@/features/portal/prematricula/api/types"

/**
 * Qué ve el acudiente:
 * - `vista`: la prematrícula ya registrada (W.5.PRE.2, W.5.TRA.1): confirmada, traslado o retiro, o ya resuelta por
 *   el establecimiento. También pasado el plazo, en solo lectura.
 * - `formulario`: aún no decide (sin reserva, la de Reservar cupos sin confirmar —W.5.PRE.1a— o la que canceló), o
 *   eligió Cambiar prematrícula.
 * - `vencida`: pasó el plazo sin una prematrícula que mostrar.
 * - `sinHabilitar`: el establecimiento no habilitó la prematrícula en línea para el período siguiente.
 */
export type ModoPrematricula = "vista" | "formulario" | "vencida" | "sinHabilitar"

export function modoPrematricula(p: Prematricula, editando: boolean): ModoPrematricula {
  const r = p.reserva
  const cancelada = r?.motivoLiberacion === "FAMILIA_DESISTE"
  const registrada =
    r != null &&
    !cancelada &&
    (r.confirmadaAcudiente ||
      r.estado === "LIBERADA" ||
      r.estado === "MATRICULADA" ||
      r.traslado?.estado === "PENDIENTE")
  const abierta = p.enLinea && !p.plazoVencido
  if (registrada && (!editando || !abierta)) return "vista"
  if (abierta) return "formulario"
  return p.plazoVencido ? "vencida" : "sinHabilitar"
}
