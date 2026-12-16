import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { useAvisoVistaPreviaQuery } from "@/features/configuracion-reportes/api/query/use-avisos-query"
import type { ContenidoAviso } from "@/features/configuracion-reportes/api/types-plantillas"

/** Vista previa de un aviso por correo con datos de ejemplo (R.2.AVI.1 y 2); con `contenido`, lo que aún no se guarda. */
export function DialogVistaPreviaAviso({
  aviso,
  contenido = null,
  onClose,
}: {
  aviso: { id: number; nombre: string }
  contenido?: ContenidoAviso | null
  onClose: () => void
}) {
  const vista = useAvisoVistaPreviaQuery(aviso.id, contenido)
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-6">Vista previa · {aviso.nombre}</DialogTitle>
        </DialogHeader>
        {vista.isError ? (
          <ErrorNoticeBanner error={vista.error} />
        ) : vista.data ? (
          <article className="flex flex-col gap-3 rounded-sm border border-border p-4 text-sm">
            <h3 className="text-base font-bold [overflow-wrap:anywhere]">{vista.data.asunto}</h3>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{vista.data.texto}</p>
          </article>
        ) : (
          <Skeleton className="h-48 w-full" />
        )}
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Con datos de ejemplo.</p>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
