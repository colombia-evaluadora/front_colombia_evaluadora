import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileDownloadOutlinedIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import { NoticeBanner } from "@/components/notice/notice-banner"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { CamposRangoSiuce } from "@/features/gestion-estudiantil/convivencia/components/siuce/campos-rango-siuce"
import { SelectorColumnasSiuce } from "@/features/gestion-estudiantil/convivencia/components/siuce/selector-columnas-siuce"
import { VistaPreviaSiuce } from "@/features/gestion-estudiantil/convivencia/components/siuce/vista-previa-siuce"
import { useExportarSiuce } from "@/features/gestion-estudiantil/convivencia/hooks/use-exportar-siuce"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Exportar para el SIUCE (§3.4): filtros, selector de columnas y previsualización; una fila por afectado de cada caso Tipo II o III. */
export function DialogExportarSiuce({ open, onOpenChange }: Props) {
  const f = useExportarSiuce(() => onOpenChange(false))
  const vp = f.vistaPrevia
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !f.pending && f.cerrar()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Exportar para el SIUCE</DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={f.notice} onClose={f.cerrarNotice} variant="error" />
        <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1">
          <CamposRangoSiuce
            base={f.base}
            onBase={f.setBase}
            desde={f.desde}
            hasta={f.hasta}
            onDesde={f.setDesde}
            onHasta={f.setHasta}
            soloPendientes={f.soloPendientes}
            onSoloPendientes={f.setSoloPendientes}
            errorRango={f.ver.rango}
          />
          <SelectorColumnasSiuce
            grupos={f.grupos}
            seleccionadas={f.columnas}
            onAlternar={f.alternarColumna}
            onTodas={f.seleccionarTodas}
            onLimpiar={f.limpiarColumnas}
            busqueda={f.busqueda}
            onBusqueda={f.setBusqueda}
            error={f.ver.columnas}
          />
          <VistaPreviaSiuce rangoOk={f.rangoOk} isPending={vp.isPending} isError={vp.isError} data={vp.data} columnas={f.rotulosElegidos} />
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
