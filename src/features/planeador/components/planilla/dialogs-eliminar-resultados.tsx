import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { CheckIcon, SpinnerIcon, TrashIcon, WarningCircleIcon, XIcon } from "@/components/ui/icons"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

interface DialogEliminarProps {
  open: boolean
  pendiente: boolean
  titulo: string
  descripcion: ReactNode
  etiquetaBoton: string
  onConfirmar: () => void
  onCancelar: () => void
}

/** Confirmación de borrado (periodo calificable): rojo porque quita el resultado. */
function DialogEliminar({ open, pendiente, titulo, descripcion, etiquetaBoton, onConfirmar, onCancelar }: DialogEliminarProps) {
  const soloEnLinea = useOnlineOnly()
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !pendiente && onCancelar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningCircleIcon className="text-orange size-5 shrink-0" />
            {titulo}
          </AlertDialogTitle>
          <AlertDialogDescription render={<div className="flex flex-col gap-3" />}>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={pendiente}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button
            variant="fill"
            color="destructive"
            disabled={pendiente || soloEnLinea.disabled}
            title={soloEnLinea.tooltip ?? undefined}
            onClick={onConfirmar}
          >
            {pendiente ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <TrashIcon data-icon="inline-start" />
            )}
            {etiquetaBoton}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface DialogEliminarResultadoProps {
  open: boolean
  pendiente: boolean
  estudiante: string
  ejecucion: string
  /** «criterio (valor)…, % · nota». */
  valores: string
  onConfirmar: () => void
  onCancelar: () => void
}

/** A.2.ELI.1 */
export function DialogEliminarResultado({ open, pendiente, estudiante, ejecucion, valores, onConfirmar, onCancelar }: DialogEliminarResultadoProps) {
  return (
    <DialogEliminar
      open={open}
      pendiente={pendiente}
      titulo="Eliminar resultado"
      etiquetaBoton="Eliminar"
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
      descripcion={
        <p>
          Se eliminará el resultado de <strong>{estudiante}</strong> en <strong>{ejecucion}</strong>
          {valores ? `: ${valores}` : ""}. Quedará sin registro: se recalculan las notas del período y se quita la marca
          Completada si estaba. Esta acción queda en la Bitácora.
        </p>
      }
    />
  )
}

interface DialogEliminarTodosProps {
  open: boolean
  pendiente: boolean
  cantidad: number
  noCursando: number
  ejecucion: string
  grupo: string
  onConfirmar: () => void
  onCancelar: () => void
}

/** A.2.ELI.4 */
export function DialogEliminarTodos({ open, pendiente, cantidad, noCursando, ejecucion, grupo, onConfirmar, onCancelar }: DialogEliminarTodosProps) {
  return (
    <DialogEliminar
      open={open}
      pendiente={pendiente}
      titulo="Eliminar todos los resultados"
      etiquetaBoton={`Eliminar ${cantidad} ${cantidad === 1 ? "resultado" : "resultados"}`}
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
      descripcion={
        <>
          <p>
            Se eliminarán los resultados de <strong>{cantidad} {cantidad === 1 ? "estudiante" : "estudiantes"}</strong> en{" "}
            <strong>{ejecucion}</strong>
            {grupo ? ` · ${grupo}` : ""}. Todos quedarán sin registro: se recalculan las notas del período, se quita la
            marca Completada y la actividad se desbloquea.
          </p>
          <p>
            {noCursando > 0
              ? `No se incluye a ${noCursando} ${noCursando === 1 ? "estudiante que ya no está Cursando" : "estudiantes que ya no están Cursando"}. `
              : ""}
            Esta acción queda en la Bitácora.
          </p>
        </>
      }
    />
  )
}

interface DialogNoSePuedeEliminarProps {
  open: boolean
  /** Sin él, el texto de A.2.ELI.3. */
  mensaje?: string | null
  estudiante?: string
  ejecucion: string
  onCerrar: () => void
}

/** A.2.ELI.3: el resultado es el origen de un Refuerzo vigente. */
export function DialogNoSePuedeEliminar({ open, mensaje, estudiante, ejecucion, onCerrar }: DialogNoSePuedeEliminarProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCerrar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningCircleIcon className="text-red size-5 shrink-0" />
            No se puede eliminar el resultado
          </AlertDialogTitle>
          <AlertDialogDescription>
            {mensaje ??
              `El resultado de ${estudiante} en ${ejecucion} es el origen de un Refuerzo vigente. Elimine primero el Refuerzo para poder eliminar este resultado.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="fill" color="primary" onClick={onCerrar}>
            <CheckIcon data-icon="inline-start" />
            Entendido
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
