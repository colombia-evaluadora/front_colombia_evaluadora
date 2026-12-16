import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"

/** Pie de los diálogos con formulario: la nota de obligatorios, Cancelar (Cerrar sin cambios) y el primario, que solo se habilita con cambios. */
export function PieDialogoFormulario({
  formId,
  cambios,
  onCancelar,
  icono,
  accion,
  pendiente = false,
}: {
  formId: string
  cambios: boolean
  /** Guardando: los dos botones quedan deshabilitados. */
  pendiente?: boolean
  onCancelar: () => void
  icono: ReactNode
  accion: string
}) {
  return (
    <DialogFooter className="items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" color="neutral" disabled={pendiente} onClick={onCancelar}>
          <XIcon data-icon="inline-start" />
          {cambios ? "Cancelar" : "Cerrar"}
        </Button>
        <Button type="submit" form={formId} disabled={!cambios || pendiente}>
          {icono}
          {accion}
        </Button>
      </div>
    </DialogFooter>
  )
}
