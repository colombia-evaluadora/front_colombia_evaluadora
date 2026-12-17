import { useState } from "react"

import { Button } from "@/components/ui/button"

import { CloseAcademicPeriodDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-close-academic-period"
import { ReopenAcademicPeriodDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-reopen-academic-period"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import {
  PERIOD_STATE_ICON,
  periodStateKind,
  type PeriodStateKind,
} from "@/features/establishment/academic-period/utils/period-state"

interface PeriodStateDialogProps {
  kind: PeriodStateKind
  open: boolean
  onOpenChange: (open: boolean) => void
  periodId: number
  periodTitle: string
}

export function PeriodStateDialog({ kind, ...props }: PeriodStateDialogProps) {
  return kind === "reabrir" ? <ReopenAcademicPeriodDialog {...props} /> : <CloseAcademicPeriodDialog {...props} />
}

interface PeriodStateActionProps {
  periodId: number
  periodTitle: string
  status: string
  reopenedUntil?: string | null
}

// Botón del encabezado del período. Solo con Guardar sobre PERIODOS_ACADEMICOS
// (el back hace el mismo gate EDITAR).
export function PeriodStateAction({ periodId, periodTitle, status, reopenedUntil }: PeriodStateActionProps) {
  const { puedeEditar } = useMenuPermission("PERIODOS_ACADEMICOS")
  const [open, setOpen] = useState(false)
  const kind = periodStateKind(status, reopenedUntil)
  if (!puedeEditar || kind == null) return null

  const Icon = PERIOD_STATE_ICON[kind]

  return (
    <>
      <Button size="sm" variant="outline" color="neutral" onClick={() => setOpen(true)}>
        <Icon data-icon="inline-start" />
        {kind === "reabrir" ? "Reabrir" : "Cerrar"}
      </Button>
      <PeriodStateDialog
        kind={kind}
        open={open}
        onOpenChange={setOpen}
        periodId={periodId}
        periodTitle={periodTitle}
      />
    </>
  )
}
