import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { SpinnerIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { useTodasRevisionCuestionarioQuery } from "@/features/planeador/api/query/use-cuestionario-query"
import { DialogPublicarCuestionario } from "@/features/planeador/components/cuestionario-revision/dialog-publicar-cuestionario"
import { DialogRevisarIntento } from "@/features/planeador/components/cuestionario-revision/dialog-revisar-intento"
import { DialogValoracionAlternativa } from "@/features/planeador/components/cuestionario-revision/dialog-valoracion-alternativa"
import { filasListas, pkIntentoARevisar } from "@/features/planeador/lib/revision-cuestionario"
import type { RevisionCuestionarioControl } from "@/features/planeador/hooks/use-revision-cuestionario"

/** Publica a todos los publicables de la actividad: pide la revisión completa, sin página ni filtros, al abrir. */
function DialogPublicarTodos({ control }: { control: RevisionCuestionarioControl }) {
  const { data, isFetching, isError, error, refetch } = useTodasRevisionCuestionarioQuery(control.actividadId, { staleTime: 0 })
  const isPending = isFetching
  if (data && !isFetching && !isError) {
    return (
      <DialogPublicarCuestionario
        actividadId={control.actividadId}
        filas={filasListas(data)}
        periodoCerrado={control.periodoCerrado}
        onCerrar={control.cerrar}
      />
    )
  }
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && control.cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar y publicar resultados</DialogTitle>
        </DialogHeader>
        {isPending ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <SpinnerIcon className="animate-spin" />
            Buscando los resultados listos para publicar…
          </p>
        ) : isError ? (
          <p className="text-red text-sm">{getErrorMessage(error)}</p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" color="neutral" type="button" onClick={control.cerrar}>
            Cancelar
          </Button>
          {isError && (
            <Button color="primary" type="button" onClick={() => refetch()}>
              Reintentar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Monta el diálogo abierto de Revisar cuestionario; cada uno vive solo mientras está abierto. */
export function DialogosRevisionCuestionario({ control }: { control: RevisionCuestionarioControl }) {
  const { dialogo } = control
  if (!dialogo) return null

  if (dialogo.tipo === "revisar") {
    const pkIntento = pkIntentoARevisar(dialogo.fila)
    if (pkIntento == null) return null
    return (
      <DialogRevisarIntento
        actividadId={control.actividadId}
        pkIntento={pkIntento}
        intentos={dialogo.fila.intentos}
        puedeGuardar={control.puedeEditar}
        onCerrar={control.cerrar}
      />
    )
  }
  if (dialogo.tipo === "valorar") {
    return (
      <DialogValoracionAlternativa
        actividadId={control.actividadId}
        pkTactividadEstudiante={dialogo.fila.pkTactividadEstudiante}
        estudiante={dialogo.fila.estudiante}
        onCerrar={control.cerrar}
      />
    )
  }
  if (dialogo.tipo === "publicar-todos") return <DialogPublicarTodos control={control} />
  return (
    <DialogPublicarCuestionario
      actividadId={control.actividadId}
      filas={dialogo.filas}
      periodoCerrado={control.periodoCerrado}
      onCerrar={control.cerrar}
    />
  )
}
