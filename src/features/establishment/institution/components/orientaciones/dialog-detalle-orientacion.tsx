import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChatTextIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { getErrorMessage } from "@/lib/api-client"

import { useOrientacionRecibidaQuery } from "@/features/establishment/institution/api/query/use-orientaciones-recibidas"
import type {
  OrientacionRecibida,
  OrientacionRecibidaDetalle,
} from "@/features/establishment/institution/api/types/orientacion"
import { EstadoOrientacionBadge } from "@/features/establishment/institution/components/orientaciones/estado-orientacion-badge"
import { enviadaTexto, fechaCorta } from "@/features/establishment/institution/utils/orientaciones"

interface DialogDetalleOrientacionProps {
  /** Id de la orientación abierta; undefined = cerrado. Llega de la URL (el enlace del aviso la abre). */
  id: number | undefined
  onClose: () => void
  puedeResponder: boolean
  onResponder: (orientacion: OrientacionRecibida) => void
}

/**
 * Ver detalle (informe, 2.3): la orientación completa, la respuesta y la alerta vinculada, si existe. No
 * tiene formulario: los datos van en la ficha común, como el recuadro del modal Responder.
 */
export function DialogDetalleOrientacion({
  id,
  onClose,
  puedeResponder,
  onResponder,
}: DialogDetalleOrientacionProps) {
  const { data, isPending, isError, error } = useOrientacionRecibidaQuery(id)

  return (
    <Dialog open={id != null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{data ? `Orientación — ${data.tema}` : "Orientación"}</DialogTitle>
          <DialogDescription>{data ? enviadaTexto(data) : " "}</DialogDescription>
        </DialogHeader>
        {isError ? (
          <NoticeBanner
            notice={{ id: 1, message: getErrorMessage(error) }}
            onClose={onClose}
            variant="error"
          />
        ) : isPending || !data ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <FichaDatos datos={datosDetalle(data)} />
        )}
        {data && puedeResponder && data.estado === "ENVIADA" ? (
          <DialogFooter>
            <Button size="sm" color="primary" onClick={() => onResponder(data)}>
              <ChatTextIcon data-icon="inline-start" />
              Responder
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function datosDetalle(data: OrientacionRecibidaDetalle): DatoFicha[] {
  const atendida = data.estado === "ATENDIDA"
  const datos: DatoFicha[] = [
    { etiqueta: "Orientación", valor: data.orientacion, ancho: true },
    { etiqueta: "Estado", valor: <EstadoOrientacionBadge estado={data.estado} /> },
  ]
  if (atendida) {
    datos.push(
      {
        etiqueta: "Fecha de atención",
        valor: data.respondidaPor
          ? `${fechaCorta(data.fechaAtencion)} · ${data.respondidaPor}`
          : fechaCorta(data.fechaAtencion),
      },
      { etiqueta: "Respuesta", valor: data.respuesta ?? "—", ancho: true },
    )
  }
  if (data.alerta) {
    const { estudiante, umbral, escaladaEl } = data.alerta
    datos.push({
      etiqueta: "Alerta vinculada",
      ancho: true,
      valor: [
        `Alerta de inasistencia${estudiante ? ` de ${estudiante}` : ""}`,
        umbral ? `umbral ${umbral}` : null,
        escaladaEl ? `escalada el ${fechaCorta(escaladaEl)}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    })
  }
  return datos
}
