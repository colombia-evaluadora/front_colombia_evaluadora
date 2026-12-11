import { useEffect, useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { LinkIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { useCodigoEquipo } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import type { CodigoEquipo } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import { fechaHoraLocal } from "@/features/comunicaciones/procesos/lib/puestos"

/**
 * M.4.PUE.3c «Activar un equipo»: el jurado dicta el código de un solo uso (vence a los 15 minutos) y la
 * dirección pública del equipo. «Generar otro código» invalida el anterior sin usar del mismo equipo.
 * `equipo`: reactivar uno retirado; sin él, el servidor toma el siguiente equipo del puesto.
 */
export function DialogoActivarEquipo({
  puesto,
  equipo,
  onCerrar,
}: {
  puesto: number
  equipo: number | null
  onCerrar: () => void
}) {
  const generar = useCodigoEquipo(puesto)
  const [codigo, setCodigo] = useState<CodigoEquipo | null>(null)
  const direccion = `${window.location.origin}${paths.puestoEquipo.getHref()}`

  const pedir = (para: number | null) => generar.mutate(para, { onSuccess: setCodigo })

  // Un código al abrir el diálogo.
  useEffect(() => {
    pedir(equipo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Dialog open onOpenChange={(o) => !o && !generar.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Activar un equipo{codigo ? ` · Equipo ${codigo.numero}` : ""}</DialogTitle>
          <DialogDescription>En el equipo, abra esta dirección y escriba el código. Sirve para un solo equipo.</DialogDescription>
        </DialogHeader>
        <p className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm break-all">
          <LinkIcon aria-hidden className="size-5 shrink-0 text-primary" />
          {direccion}
        </p>
        <div className="grid min-h-24 place-items-center rounded-lg bg-muted px-4 py-5">
          {codigo && !generar.isPending ? (
            <div className="text-center">
              <p aria-label="Código de activación" className="font-mono text-4xl font-bold tracking-[0.2em] tabular-nums">
                {codigo.codigo}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Vence a las {fechaHoraLocal(codigo.expiraEn).hora}</p>
            </div>
          ) : (
            !generar.isError && <Spinner />
          )}
        </div>
        <ErrorNoticeBanner error={generar.isError ? generar.error : null} />
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={generar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />Cerrar
          </Button>
          <Button disabled={generar.isPending} onClick={() => pedir(codigo?.equipo ?? equipo)}>
            Generar otro código
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
