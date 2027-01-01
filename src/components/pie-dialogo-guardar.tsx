import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

/** Pie de un modal que guarda: sin cambios, «Cerrar» y el primario deshabilitado; con cambios, «Cancelar» y el primario habilitado. */
export function PieDialogoGuardar({
  cambios,
  onCerrar,
  onCancelar,
  accion = "Guardar",
  icono,
  onAccion,
  formId,
  pendiente = false,
  deshabilitado = false,
  nota = true,
  destructivo = false,
}: {
  cambios: boolean
  onCerrar: () => void
  /** Con cambios, «Cancelar» vuelve a como se abrió; sin él, cierra. */
  onCancelar?: () => void
  accion?: string
  icono?: ReactNode
  /** Sin formId, el primario llama a onAccion; con formId, envía ese formulario. */
  onAccion?: () => void
  formId?: string
  pendiente?: boolean
  /** Otra condición que impide guardar aunque haya cambios. */
  deshabilitado?: boolean
  nota?: boolean
  /** Rojo solo si borra o quita acceso (Retirar, Anular…). */
  destructivo?: boolean
}) {
  return (
    <DialogFooter className="sm:items-center">
      {nota && <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>}
      <Button variant="outline" color="neutral" type="button" size="sm" disabled={pendiente} onClick={cambios && onCancelar ? onCancelar : onCerrar}>
        <XIcon data-icon="inline-start" />
        {cambios ? "Cancelar" : "Cerrar"}
      </Button>
      <Button
        type={formId ? "submit" : "button"}
        form={formId}
        variant="fill"
        color={destructivo ? "destructive" : "primary"}
        size="sm"
        disabled={!cambios || pendiente || deshabilitado}
        aria-busy={pendiente}
        onClick={formId ? undefined : onAccion}
      >
        {pendiente ? (
          <SpinnerIcon data-icon="inline-start" className="animate-spin" />
        ) : (
          (icono ?? <FloppyDiskIcon data-icon="inline-start" />)
        )}
        {accion}
      </Button>
    </DialogFooter>
  )
}
