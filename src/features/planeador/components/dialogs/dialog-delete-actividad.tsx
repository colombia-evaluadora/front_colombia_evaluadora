import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { SpinnerIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { avisoDeBorrado, useDeleteActividad } from "@/features/planeador/api/mutations/delete-actividad"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"
import { motivoNoEliminable } from "@/features/planeador/lib/actividad-editable"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"

interface DialogDeleteActividadProps {
  actividad: Pick<Actividad, "id" | "nombre" | "rotuloEjecucion" | "tieneResultados" | "evaluados">
  /** Además del toast, la página puede querer reaccionar (limpiar la URL,
   * cerrar el panel, etc.) cuando el delete termina OK. */
  onDeleted?: () => void
  /** Controlado (desde el ⋮ de la tabla): sin trigger propio. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

/**
 * Confirmación de borrado de una actividad del Planeador.
 *
 * Mismo patrón que `DialogDeleteMatricula`: trigger con `TrashIcon`,
 * AlertDialog con copy explícito ("no se puede deshacer"), botón
 * `destructive` para confirmar, toast en `onSuccess`. El trigger hereda
 * el tamaño/color del contexto que lo monta (la card ya le pasa
 * `variant="ghost" color="neutral" size="icon-sm"` vía la prop
 * `triggerProps`).
 */
export function DialogDeleteActividad({
  actividad,
  onDeleted,
  open: openControlado,
  onOpenChange,
  triggerProps,
}: DialogDeleteActividadProps & {
  /** Se aplica al `Button` del trigger — la card le pasa su variante
   * ghost/neutral/icon-sm para que viva dentro del overlay de acciones. */
  triggerProps?: React.ComponentProps<typeof Button>
}) {
  const [openInterno, setOpenInterno] = useState(false)
  const controlado = openControlado !== undefined
  const open = controlado ? openControlado : openInterno
  const setOpen = (next: boolean) => {
    setOpenInterno(next)
    onOpenChange?.(next)
  }
  const { notify } = useNotify()
  // Rótulo real (Regla 13) — nunca "actividad" fijo.
  const rotuloLabelLower = rotuloEnMinuscula(actividad.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK)

  const deleteMutation = useDeleteActividad({
    mutationConfig: {
      onSuccess: (result) => {
        if (result.status === "error") {
          notify(result.message, { variant: "error" })
          return
        }
        notify(
          `${primeraMayuscula(rotuloLabelLower)} eliminad${terminacionRotulo(actividad.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK)} correctamente.`,
        )
        const aviso = avisoDeBorrado(result)
        if (aviso) notify(aviso, { variant: "warning" })
        setOpen(false)
        onDeleted?.()
      },
      // El mensaje real del backend, no uno genérico: `fn_actividad_eliminar`
      // (V482) rechaza el borrado con el motivo puntual cuando la actividad
      // ya tiene notas, observaciones, capturas de instrumento, asistencia o
      // recuperaciones asociadas — sin ese texto el docente no sabe por qué
      // no puede borrarla.
      onError: (error) => {
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  const { puedeEliminar } = usePlaneadorSoloLectura()
  // Sin red no se elimina (plan offline §7.5).
  const soloEnLinea = useOnlineOnly()
  // Reglas 38/39: con resultados el botón llega deshabilitado y el tooltip
  // explica por qué (el backend igual lo rechazaría con 23503).
  const bloqueoEliminar = motivoNoEliminable(actividad)
  if (!puedeEliminar) return null

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {!controlado && (
        <Tooltip>
          <TooltipTrigger
            render={
              <AlertDialogTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    color="destructive"
                    size="icon-sm"
                    aria-label={bloqueoEliminar ? `Eliminar ${actividad.nombre}: ${bloqueoEliminar}` : `Eliminar ${actividad.nombre}`}
                    {...triggerProps}
                    disabled={soloEnLinea.disabled || Boolean(bloqueoEliminar) || triggerProps?.disabled}
                  />
                }
              />
            }
          >
            <TrashIcon />
          </TooltipTrigger>
          <TooltipContent>{soloEnLinea.tooltip ?? bloqueoEliminar ?? `Eliminar ${actividad.nombre}`}</TooltipContent>
        </Tooltip>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar {rotuloLabelLower}</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará permanentemente la {rotuloLabelLower} &ldquo;{actividad.nombre}&rdquo;.
            Esta acción
            no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={deleteMutation.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color="destructive"
            disabled={deleteMutation.isPending || soloEnLinea.disabled}
            aria-busy={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(actividad.id)}
          >
            {deleteMutation.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <TrashIcon data-icon="inline-start" />
            )}
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
