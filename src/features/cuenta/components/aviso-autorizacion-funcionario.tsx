import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ShieldCheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

import { useAutorizacionesPendientesQuery, useAutorizarDatos } from "@/features/autorizacion-datos/api/autorizaciones"
import type { AutorizacionEstablecimiento, AutorizacionPendiente } from "@/features/autorizacion-datos/api/types"
import { pendientesDe } from "@/features/autorizacion-datos/lib/autorizaciones"
import { Aviso } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"
import { miCuentaKeys } from "@/features/cuenta/api/mi-cuenta"

/** S.8.CTA.1c: sobre las pestañas, un aviso fijo por cada establecimiento que agregó al funcionario (Regla 116). */
export function AvisoAutorizacionFuncionario() {
  const { data } = useAutorizacionesPendientesQuery()
  const [elegido, setElegido] = useState<AutorizacionEstablecimiento | null>(null)
  const pendiente = data?.find((p) => p.tipo === "FUNCIONARIO")
  const faltan = pendiente ? pendientesDe(pendiente.establecimientos) : []
  if (!pendiente || faltan.length === 0) return null

  return (
    <div className="mx-(--screen-spacing) mt-4 flex flex-col gap-2">
      {faltan.map((e) => (
        <Aviso
          key={e.establecimientoId}
          tono="info"
          className="[&>div]:flex-1"
          titulo={`${e.establecimiento} le pide autorización para consultar su información.`}
        >
          <span className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Lo agregaron como funcionario. Es opcional y puede autorizar cuando quiera.</span>
            <Button type="button" variant="outline" color="neutral" size="sm" className="shrink-0" onClick={() => setElegido(e)}>
              <ShieldCheckIcon data-icon="inline-start" />
              Autorizar ahora
            </Button>
          </span>
        </Aviso>
      ))}
      {elegido ? <DialogAutorizar pendiente={pendiente} establecimiento={elegido} onClose={() => setElegido(null)} /> : null}
    </div>
  )
}

/** S.8.CTA.1d: «Autorizar a [Establecimiento]», con lo que podrá consultar. */
function DialogAutorizar({
  pendiente,
  establecimiento: { establecimientoId, establecimiento },
  onClose,
}: {
  pendiente: AutorizacionPendiente
  establecimiento: AutorizacionEstablecimiento
  onClose: () => void
}) {
  const { notify } = useNotify()
  const queryClient = useQueryClient()
  const autorizar = useAutorizarDatos()

  function onAutorizar() {
    autorizar.mutate(
      { pendiente, establecimientos: [establecimientoId] },
      {
        onSuccess: () => {
          notify(`Autorización registrada: ${establecimiento} ya puede consultar su información.`, { variant: "success" })
          queryClient.invalidateQueries({ queryKey: miCuentaKeys.all })
          onClose()
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !autorizar.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="size-5 text-primary" aria-hidden />
            Autorizar a {establecimiento}
          </DialogTitle>
          <DialogDescription>
            Al autorizar, {establecimiento} podrá consultar su documento, sus datos de contacto y los demás datos de su ficha de
            funcionario (Ley 1581 de 2012). Es opcional: sus roles en el establecimiento siguen igual sin ella.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={autorizar.error} />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" size="sm" disabled={autorizar.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Ahora no
          </Button>
          <Button type="button" size="sm" disabled={autorizar.isPending} onClick={onAutorizar}>
            {autorizar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <ShieldCheckIcon data-icon="inline-start" />}
            Autorizar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
