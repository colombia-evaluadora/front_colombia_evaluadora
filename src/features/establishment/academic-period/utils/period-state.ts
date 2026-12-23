import { LockIcon, LockOpenIcon } from "@/components/ui/icons"

export type PeriodStateKind = "reabrir" | "cerrar"

// Regla 16: Cerrado → Reabrir; reabierto → Cerrar; si no, ninguna.
export function periodStateKind(status: string, reopenedUntil?: string | null): PeriodStateKind | null {
  return status === "C" ? "reabrir" : reopenedUntil ? "cerrar" : null
}

export const PERIOD_STATE_ICON = { reabrir: LockOpenIcon, cerrar: LockIcon } as const
