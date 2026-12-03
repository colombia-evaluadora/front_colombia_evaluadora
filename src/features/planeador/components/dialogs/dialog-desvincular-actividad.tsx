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
import { LinkBreakIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useUnlinkActividadUnidad } from "@/features/planeador/api/mutations/unlink-actividad-unidad"
import type { UnidadActividad } from "@/features/planeador/api/types/unidad-tematica"
import { formatoDecimal } from "@/features/academic-management/commons/utils/numeros"
import { articuloDefinidoRotulo, pluralizarRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"

interface DialogDesvincularActividadProps {
  /** Actividad a desvincular; `null` mantiene el modal cerrado. */
  actividad: UnidadActividad | null
  /** Rótulo de la ejecución del backend («Actividad», «Experiencia»). */
  rotulo: string
  /** Rótulo de la unidad («Unidad temática», «Proyecto pedagógico»). */
  rotuloUnidad: string
  /** La unidad pondera: el modal avisa del peso que queda libre. */
  pondera: boolean
  /** Preescolar (Proyecto pedagógico): texto y botón de la variante «a». */
  esFormativa: boolean
  onClose: () => void
}

/** ACV.4 / ACV.4a: confirmación de desvincular, con el peso que queda libre cuando la unidad pondera. */
export function DialogDesvincularActividad({
  actividad,
  rotulo,
  rotuloUnidad,
  pondera,
  esFormativa,
  onClose,
}: DialogDesvincularActividadProps) {
  const { notify } = useNotify()
  const soloEnLinea = useOnlineOnly()
  const rotuloLower = rotulo.toLowerCase()
  const sinAsignar = `${pluralizarRotulo(rotulo)} sin asignar`
  const unlink = useUnlinkActividadUnidad({
    mutationConfig: {
      onSuccess: (resultado) => {
        // El aviso del backend (peso liberado) manda; sin él, el texto simple.
        notify(resultado?.aviso ?? `${rotulo} desvinculad${terminacionRotulo(rotulo)}.`)
        onClose()
      },
      onError: (error) => {
        notify(getErrorMessage(error), { variant: "error" })
        onClose()
      },
    },
  })

  return (
    <AlertDialog open={actividad != null} onOpenChange={(abierto) => !abierto && !unlink.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon className="text-yellow size-5" />
            {`Desvincular ${rotuloLower}`}
          </AlertDialogTitle>
          <AlertDialogDescription className="flex flex-col gap-2">
            <span>
              {`${articuloDefinidoRotulo(rotulo) === "la" ? "La" : "El"} ${rotuloLower} `}
              <strong>{actividad?.nombre}</strong>
              {esFormativa
                ? ` dejará de pertenecer al ${rotuloUnidad.toLowerCase()} y pasará a `
                : ` dejará de contar en ${articuloDefinidoRotulo(rotuloUnidad) === "la" ? "la" : "el"} ${rotuloUnidad.toLowerCase()} y pasará a `}
              <em>{sinAsignar}</em>.
            </span>
            {pondera && actividad && (
              <span>
                {`Al desvincular ${articuloDefinidoRotulo(rotulo) === "la" ? "esta" : "este"} ${rotuloLower}, quedará un `}
                <strong>{`${formatoDecimal(actividad.ponderacion)} %`}</strong>
                {` libre en ${articuloDefinidoRotulo(rotuloUnidad) === "la" ? "la" : "el"} ${rotuloUnidad.toLowerCase()}. Ajuste los pesos restantes para cerrar el 100 %.`}
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={unlink.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button
            type="button"
            color="destructive"
            disabled={unlink.isPending || soloEnLinea.disabled || actividad == null}
            aria-busy={unlink.isPending}
            onClick={() => actividad && unlink.mutate(actividad.actividadId)}
          >
            {unlink.isPending ? <Spinner data-icon="inline-start" /> : <LinkBreakIcon data-icon="inline-start" />}
            {esFormativa || !actividad ? "Desvincular" : `Desvincular ${actividad.nombre}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
