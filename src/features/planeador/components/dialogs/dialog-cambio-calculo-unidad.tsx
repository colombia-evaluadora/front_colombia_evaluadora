import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { LoadingLabel } from "@/components/offline/loading-label"
import { getErrorMessage } from "@/lib/api-client"

import { useUnidadCambioCalculoQuery } from "@/features/planeador/api/query/use-unidad-cambio-calculo-query"

interface DialogCambioCalculoUnidadProps {
  unidadId: number
  /** Forma de cálculo destino; `undefined` mantiene el modal cerrado. */
  calculoId: number | undefined
  /** Rótulo de la pestaña de ejecuciones, en plural («Actividades»). */
  rotuloPestana: string
  /** Guardando: bloquea ambos botones. */
  pending: boolean
  onCancel: () => void
  onConfirm: () => void
}

/** Nombres de los colaboradores (`[{fkTfuncionario, nombre}]`) tal como los entrega la vista previa. */
function nombresColaboradores(colaboradores: unknown): string[] {
  if (!Array.isArray(colaboradores)) return []
  return colaboradores
    .map((c) => (c != null && typeof c === "object" && "nombre" in c ? String((c as { nombre: unknown }).nombre) : ""))
    .filter(Boolean)
}

/**
 * INF.4 / R18: modal bloqueante con la vista previa del cambio de forma de cálculo. Todos los textos
 * vienen del backend (`GET /:ID/cambio-calculo`); el PUT lo dispara quien lo abre al confirmar.
 */
export function DialogCambioCalculoUnidad({
  unidadId,
  calculoId,
  rotuloPestana,
  pending,
  onCancel,
  onConfirm,
}: DialogCambioCalculoUnidadProps) {
  const { data, isPending, isError, error } = useUnidadCambioCalculoQuery(unidadId, calculoId)
  const colaboradores = nombresColaboradores(data?.colaboradores)

  return (
    <AlertDialog
      open={calculoId != null}
      onOpenChange={(open) => {
        if (!open && !pending) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cambio de la forma de cálculo</AlertDialogTitle>
          <AlertDialogDescription>
            {data ? `De «${data.calculoActual}» a «${data.calculoNuevo}».` : "Revisa el efecto del cambio antes de guardar."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isPending && (
          <p className="text-muted-foreground text-sm">
            <LoadingLabel>Calculando el efecto del cambio…</LoadingLabel>
          </p>
        )}
        {isError && (
          <Alert variant="destructive">
            <WarningIcon />
            <AlertDescription>{getErrorMessage(error)}</AlertDescription>
          </Alert>
        )}
        {data && (
          <div className="flex flex-col gap-3">
            {data.mensaje && (
              <Alert variant="warning">
                <WarningIcon />
                <AlertDescription>{data.mensaje}</AlertDescription>
              </Alert>
            )}
            {data.actividadesARecalcular > 0 && (
              <p className="text-sm">
                {`Se recalcularán ${data.actividadesARecalcular} ${data.actividadesARecalcular === 1 ? "actividad" : "actividades"}${data.normaliza100 ? " y se normalizará a 100" : ""}.`}
              </p>
            )}
            {data.normaliza100 && data.actividadesARecalcular > 0 && (
              <p className="text-muted-foreground text-sm">
                Ejemplo: 20, 30 y 50 puntos pasan a 20,0 %, 30,0 % y 50,0 %.
              </p>
            )}
            {colaboradores.length > 0 && (
              <p className="text-muted-foreground text-sm">
                Se avisará a: {colaboradores.join(", ")}. Su pestaña {rotuloPestana} quedará en solo lectura mientras
                dura el recálculo.
              </p>
            )}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={pending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          {/* Button y no AlertDialogAction: éste cierra el modal al hacer clic y debe seguir abierto hasta que responda el PUT. */}
          <Button type="button" color="primary" disabled={pending || !data} aria-busy={pending} onClick={onConfirm}>
            {pending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
            Confirmar cambio
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
