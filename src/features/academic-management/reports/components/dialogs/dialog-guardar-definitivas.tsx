import { useRotuloArea } from "@/features/academic-management/reports/lib/rotulo-area-context"
import { useNavigate } from "@tanstack/react-router"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowSquareOutIcon, FloppyDiskIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

import { useGuardarInformeMutation } from "@/features/academic-management/reports/api/mutations/use-guardar-informe"
import { usePrevisualizarDefinitivasQuery } from "@/features/academic-management/reports/api/query/use-previsualizar-definitivas-query"
import { takeServerMessage } from "@/lib/server-message"
import {
  contarGuardadas,
  mensajeDefinitivasGuardadas,
  textoBotonGuardarDefinitivas,
  textoSolicitudesPendientes,
} from "@/features/academic-management/reports/utils/definitivas-textos"

export interface DefinitivasDestino {
  grupoId: number
  grupo: string
  periodoId: number
  /** Etiqueta corta del período (PE2), la misma de la barra. */
  periodo: string
}

interface Props {
  destino: DefinitivasDestino | null
  onOpenChange: (open: boolean) => void
  onGuardadas: (mensaje: string) => void
}

function Contador({ valor, etiqueta, ambar }: { valor: number; etiqueta: string; ambar?: boolean }) {
  return (
    <Card size="sm" className="flex-1">
      <CardContent className="flex flex-col items-center gap-1">
        <span className={cn("text-2xl font-semibold tabular-nums", ambar && "text-orange")}>{valor}</span>
        <span className={cn("text-center text-xs text-muted-foreground", ambar && "text-orange")}>{etiqueta}</span>
      </CardContent>
    </Card>
  )
}

/** A.5.DEF.1/DEF.2: lo que se guardará como definitivo y lo que quedará Sin calificar; no escribe hasta confirmar. */
export function DialogGuardarDefinitivas({ destino, onOpenChange, onGuardadas }: Props) {
  const rotuloArea = useRotuloArea()
  const navigate = useNavigate()
  const previa = usePrevisualizarDefinitivasQuery(
    destino ? { grupoId: destino.grupoId, periodoId: destino.periodoId } : null,
  )
  const guardar = useGuardarInformeMutation()
  const datos = previa.data

  const solicitudes = datos?.solicitudesPendientes ?? []
  const sinCalificar = datos?.sinCalificar ?? []
  const hayPendientes = solicitudes.length > 0
  const puedeGuardar = datos?.puedeGuardar ?? false

  const cerrar = (open: boolean) => {
    if (guardar.isPending) return
    if (!open) guardar.reset()
    onOpenChange(open)
  }

  const handleGuardar = () => {
    if (!destino || !datos) return
    guardar.mutate(
      { grupoId: destino.grupoId, periodoId: destino.periodoId },
      {
        onSuccess: (filas) => {
          // Descarta la etiqueta genérica del servidor: el aviso lleva los conteos de la ficha.
          takeServerMessage()
          onGuardadas(
            mensajeDefinitivasGuardadas({
              grupo: destino.grupo,
              periodo: destino.periodo,
              ...contarGuardadas(filas, datos),
            }),
          )
          onOpenChange(false)
        },
      },
    )
  }

  const handleRevisar = () => {
    if (solicitudes.length === 0) return
    onOpenChange(false)
    void navigate({ to: paths.app.planeadorAprobacion.getHref(String(solicitudes[0].id)) })
  }

  const botonGuardar = (
    <Button
      type="button"
      color="primary"
      size="sm"
      disabled={!puedeGuardar || guardar.isPending}
      aria-busy={guardar.isPending}
      onClick={handleGuardar}
    >
      {guardar.isPending ? (
        <SpinnerIcon data-icon="inline-start" className="animate-spin" />
      ) : (
        <FloppyDiskIcon data-icon="inline-start" />
      )}
      {textoBotonGuardarDefinitivas(sinCalificar.length)}
    </Button>
  )

  return (
    <Dialog open={destino != null} onOpenChange={cerrar}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            Guardar definitivas — {destino?.grupo} · {destino?.periodo}
          </DialogTitle>
          <DialogDescription>
            Las notas proyectadas de {destino?.periodo} se guardarán como definitivas. Después no se editan a mano:
            una corrección o recuperación aprobada las recalcula sola.
          </DialogDescription>
        </DialogHeader>

        {previa.isPending && (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            Cargando…
          </div>
        )}
        {previa.isError && <p className="p-8 text-center text-sm text-red">{getErrorMessage(previa.error)}</p>}
        <ErrorNoticeBanner error={guardar.error} />

        {datos && (
          <>
            <div className="flex gap-3">
              <Contador valor={datos.estudiantes} etiqueta="estudiantes" />
              <Contador
                valor={datos.asignaturas}
                etiqueta={
                  datos.asignaturasConNotaCompleta === datos.asignaturas
                    ? "asignaturas, todas con nota"
                    : "asignaturas"
                }
              />
              {hayPendientes && (
                <Contador
                  ambar
                  valor={solicitudes.length}
                  etiqueta={solicitudes.length === 1 ? "solicitud de aprobación pendiente" : "solicitudes de aprobación pendientes"}
                />
              )}
              {!hayPendientes && sinCalificar.length > 0 && (
                <Contador ambar valor={sinCalificar.length} etiqueta="notas sin calificar" />
              )}
            </div>

            {!puedeGuardar && datos.motivoNoPuede && (
              <Alert variant="destructive">
                <WarningIcon />
                <AlertDescription>{datos.motivoNoPuede}</AlertDescription>
              </Alert>
            )}

            {hayPendientes && (
              <Alert variant="warning">
                <WarningIcon />
                <AlertTitle>{textoSolicitudesPendientes(datos.grupo, solicitudes)}</AlertTitle>
                <AlertDescription>
                  Se recomienda resolverla antes; si se aprueba después, la definitiva se recalcula y los informes
                  emitidos muestran la advertencia de recálculo.
                </AlertDescription>
              </Alert>
            )}

            {sinCalificar.length > 0 && (
              <Alert variant="warning">
                <WarningIcon />
                <AlertTitle>Estas notas no existen y quedarán Sin calificar:</AlertTitle>
                <AlertDescription>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Estudiante</TableHead>
                        <TableHead>{rotuloArea}</TableHead>
                        <TableHead>Por qué falta</TableHead>
                        <TableHead>Qué pasa</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sinCalificar.map((n) => (
                        <TableRow key={`${n.matriculaId}-${n.asignaturaId}`}>
                          <TableCell>{n.estudiante}</TableCell>
                          <TableCell>{n.asignatura}</TableCell>
                          <TableCell className="whitespace-normal">{n.causa}</TableCell>
                          <TableCell className="min-w-56 whitespace-normal">{n.consecuencia}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </AlertDescription>
              </Alert>
            )}
          </>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" size="sm" disabled={guardar.isPending} onClick={() => cerrar(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          {hayPendientes && (
            <Button type="button" variant="outline" color="neutral" size="sm" onClick={handleRevisar}>
              <ArrowSquareOutIcon data-icon="inline-start" />
              Revisar solicitud
            </Button>
          )}
          {!puedeGuardar && datos?.motivoNoPuede ? (
            <Tooltip>
              <TooltipTrigger render={<span className="inline-flex" />}>{botonGuardar}</TooltipTrigger>
              <TooltipContent>{datos.motivoNoPuede}</TooltipContent>
            </Tooltip>
          ) : (
            botonGuardar
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
