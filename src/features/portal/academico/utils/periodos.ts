import type { PeriodoPortal } from "@/features/portal/academico/api/types"

/** El período pedido en la URL si existe; si no, el actual y, sin actual, el último. */
export function periodoInicial(periodos: PeriodoPortal[], pedido: number | undefined) {
  return (
    periodos.find((p) => p.id === pedido) ?? periodos.find((p) => p.actual) ?? periodos[periodos.length - 1]
  )?.id
}
