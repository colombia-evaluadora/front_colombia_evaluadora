import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PaperPlaneTiltIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { usePublicarCuestionarioMutation } from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import type { RevisionCuestionario } from "@/features/planeador/api/types/cuestionario"
import { AvisoAmbar } from "@/features/planeador/components/cuestionario-revision/aviso-ambar"
import { avisarCuestionario } from "@/features/planeador/lib/aviso-cuestionario"
import {
  avisoSolicitudes,
  balancePublicacion,
  formatoPorcentaje,
  mensajePublicacion,
  oportunidadesQueSeCierran,
  requiereMotivoPublicacion,
  textoResultado,
} from "@/features/planeador/lib/revision-cuestionario"

interface DialogPublicarCuestionarioProps {
  actividadId: number
  filas: RevisionCuestionario[]
  periodoCerrado: boolean
  onCerrar: () => void
}

const intentoUsado = (fila: RevisionCuestionario) =>
  fila.esAlternativa ? "Medio alternativo" : fila.numeroIntentoSeleccionado != null ? `Intento ${fila.numeroIntentoSeleccionado}` : "—"

/** A.2.CUE.4: resumen por estudiante antes de publicar; con el período No calificable se crean solicitudes de aprobación. */
export function DialogPublicarCuestionario({ actividadId, filas, periodoCerrado, onCerrar }: DialogPublicarCuestionarioProps) {
  const { notify } = useNotify()
  const publicar = usePublicarCuestionarioMutation({
    mutationConfig: {
      onSuccess: (resultados) => {
        avisarCuestionario(notify, mensajePublicacion(balancePublicacion(resultados)))
        onCerrar()
      },
    },
  })

  // Regla 57: corregir (o reenviar una corrección rechazada) lleva motivo; la valoración alternativa trae el suyo.
  const [motivo, setMotivo] = useState("")
  const pideMotivo = requiereMotivoPublicacion(filas, periodoCerrado)
  const faltaMotivo = pideMotivo && motivo.trim().length < 10

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !publicar.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Confirmar y publicar resultados ({filas.length})</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estudiante</TableHead>
                  <TableHead>Intento usado</TableHead>
                  <TableHead className="text-right">Resultado</TableHead>
                  <TableHead className="text-right">Reemplaza</TableHead>
                  <TableHead className="text-right whitespace-normal">Oportunidades que se cierran</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.map((fila) => (
                  <TableRow key={fila.pkTactividadEstudiante}>
                    <TableCell className="font-semibold">{fila.estudiante}</TableCell>
                    <TableCell>{intentoUsado(fila)}</TableCell>
                    <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
                      {textoResultado(fila.porcentaje, fila.notaHomologada, fila.valoracion)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatoPorcentaje(fila.porcentajeVigente)}</TableCell>
                    <TableCell className="text-right tabular-nums">{oportunidadesQueSeCierran(fila)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {periodoCerrado && <AvisoAmbar>{avisoSolicitudes(filas.length)}</AvisoAmbar>}
          {pideMotivo && (
            <label className="flex flex-col gap-1 text-sm">
              <span>Motivo de la corrección (10 a 500 caracteres)</span>
              <Textarea className={TEXTAREA_OUTLINED} value={motivo} maxLength={500} onChange={(e) => setMotivo(e.target.value)} />
            </label>
          )}
          <ErrorNoticeBanner error={publicar.error} />
        </div>
        <DialogFooter>
          <Button variant="outline" color="neutral" type="button" disabled={publicar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color="primary"
            type="button"
            disabled={filas.length === 0 || faltaMotivo || publicar.isPending}
            onClick={() =>
              publicar.mutate({
                actividadId,
                estudiantes: filas.map((f) => f.pkTactividadEstudiante),
                ...(pideMotivo && { motivo }),
              })
            }
          >
            {publicar.isPending ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <PaperPlaneTiltIcon data-icon="inline-start" />
            )}
            Confirmar y publicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
