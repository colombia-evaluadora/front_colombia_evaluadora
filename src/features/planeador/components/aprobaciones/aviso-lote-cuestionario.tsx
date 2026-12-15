import { Button } from "@/components/ui/button"
import { WarningCircleIcon } from "@/components/ui/icons"

import type { SolicitudAprobacion } from "@/features/planeador/api/types/aprobacion"
import { lineaSolicitudesCuestionario } from "@/features/planeador/lib/aprobacion-cuestionario"
import { fechaCorta } from "@/features/planeador/lib/solicitudes-pendientes"

interface AvisoLoteCuestionarioProps {
  solicitud: SolicitudAprobacion
  onRevisar: () => void
}

/** A.2.APR.5: resumen ámbar de lo que sigue por decidir en el lote abierto. */
export function AvisoLoteCuestionario({ solicitud, onRevisar }: AvisoLoteCuestionarioProps) {
  if (solicitud.porDecidir === 0) return null
  const linea = lineaSolicitudesCuestionario(solicitud, fechaCorta(solicitud.fechaSolicitud.slice(0, 10)))
  return (
    <section role="status" aria-label="Solicitudes pendientes" className="border-orange-stroke bg-orange-22 flex items-start gap-3 rounded-md border px-4 py-3">
      <WarningCircleIcon className="text-orange mt-0.5 size-5 shrink-0" />
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Solicitudes pendientes</h2>
        <p className="text-sm">
          {linea}{" "}
          <Button type="button" variant="link" color="primary" size="xs" onClick={onRevisar}>
            Revisar
          </Button>
        </p>
      </div>
    </section>
  )
}
