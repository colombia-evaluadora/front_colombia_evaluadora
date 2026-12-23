import { DialogAvisoBloqueo } from "@/features/academic-management/reports/components/dialogs/dialog-aviso-bloqueo"
import { cerrarAvisoReporteNoConfigurado, useReporteNoConfigurado } from "@/lib/reporte-no-configurado"

/** Patrón P.10: «No se puede generar el documento» con el texto de la Regla 13 y un solo «Entendido». */
export function AvisoReporteNoConfigurado() {
  const mensaje = useReporteNoConfigurado()
  return (
    <DialogAvisoBloqueo
      open={mensaje != null}
      onOpenChange={(open) => !open && cerrarAvisoReporteNoConfigurado()}
      titulo="No se puede generar el documento"
    >
      {mensaje}
    </DialogAvisoBloqueo>
  )
}
