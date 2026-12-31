import { useEffect } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { useVistaPreviaQuery } from "@/features/configuracion-reportes/api/query/use-vista-previa-query"
import type { VistaPreviaRef } from "@/features/configuracion-reportes/api/types"

/** Vista previa del documento con un estudiante de ejemplo (R.1.ACC.1); no se registra como emitido. Con `texto` y `borrador`, incluye lo que no se ha guardado. */
export function DialogVistaPrevia({ documento, onClose }: { documento: VistaPreviaRef & { nombre: string }; onClose: () => void }) {
  const vista = useVistaPreviaQuery(documento)
  const url = vista.data

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-6">Vista previa · {documento.nombre}</DialogTitle>
        </DialogHeader>
        {vista.isError ? (
          <ErrorNoticeBanner error={vista.error} action={{ label: "Reintentar", onClick: () => void vista.refetch() }} />
        ) : url ? (
          <iframe src={url} title={`Vista previa de ${documento.nombre}`} className="h-[70dvh] w-full rounded-lg border" />
        ) : (
          <Skeleton className="h-[70dvh] w-full" />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
