import type { CasoDetalle } from "@/features/gestion-estudiantil/reintegracion/api/types"

type Caso = Pick<CasoDetalle, "alta_complejidad" | "estado" | "pendiente_validacion"> & {
  validaciones: Pick<CasoDetalle["validaciones"][number], "decision" | "fecha">[]
}

/**
 * Un caso enviado a validación (pendiente o devuelto) no deja de ser de alta complejidad hasta que el Administrador
 * lo valide (Regla 14, V674 fn_reintegracion_validar_quitar_alta).
 */
export function altaComplejidadFija(c: Caso): boolean {
  if (!c.alta_complejidad || c.estado !== "DIAGNOSTICO") return false
  const ultima = [...(c.validaciones ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
  return c.pendiente_validacion || ultima?.decision === "DEVOLVER"
}
