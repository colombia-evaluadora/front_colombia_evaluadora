import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileDownloadOutlinedIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import { NoticeBanner } from "@/components/notice/notice-banner"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { CamposRangoSiuce } from "@/features/gestion-estudiantil/convivencia/components/siuce/campos-rango-siuce"
import { useExportarSiuce } from "@/features/gestion-estudiantil/convivencia/hooks/use-exportar-siuce"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Exportar para el SIUCE (G.2.CAS.SIU.1): Fecha de los hechos (rango), Con afectados pendientes de reporte y el aviso
 * del reporte de apoyo. Excel con una fila por afectado de cada caso Tipo II o III.
 */
export function DialogExportarSiuce({ open, onOpenChange }: Props) {
  const f = useExportarSiuce(() => onOpenChange(false))
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !f.pending && f.cerrar()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Exportar para el SIUCE</DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={f.notice} onClose={f.cerrarNotice} variant="error" />
        <div className="flex flex-col gap-4">
          <CamposRangoSiuce
            desde={f.desde}
            hasta={f.hasta}
            onDesde={f.setDesde}
            onHasta={f.setHasta}
            soloPendientes={f.soloPendientes}
            onSoloPendientes={f.setSoloPendientes}
            errorRango={f.ver.rango}
          />
          <Alert variant="info">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>
              <p>
                Reporte de apoyo en Excel para el módulo Convivencia Escolar del SIUCE: una fila por afectado de cada caso Tipo II o
                III, con sus presuntos agresores, y hojas relacionadas por el número del caso para los involucrados, las acciones, los
                seguimientos y los soportes. No se carga solo en el SIUCE.
              </p>
              <p>La generación queda registrada en la bitácora, con los filtros y la versión de la estructura y de las listas.</p>
            </AlertDescription>
          </Alert>
        </div>
        <DialogFooter className="sm:items-center">
          {/* Nota de obligatorios a la izquierda, en la misma línea que los botones. */}
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </DialogClose>
          <Button size="sm" type="button" disabled={f.pending} onClick={f.exportar}>
            <IconoCarga cargando={f.pending}>
              <FileDownloadOutlinedIcon data-icon="inline-start" />
            </IconoCarga>
            Exportar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
