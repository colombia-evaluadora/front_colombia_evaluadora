import { useState } from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ListChecksIcon, WarningCircleIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { ESTADO_POSTULACION_LABEL, useAccionProceso } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, Postulacion } from "@/features/comunicaciones/procesos/api/procesos"
import { ESTADO_POSTULACION_COLOR, iniciales, resumenLista } from "@/features/comunicaciones/procesos/components/postulaciones/postulaciones-labels"

/**
 * Publicar lista definitiva (M.4.POS.1, Regla 43): resumen Habilitadas / No habilitadas / Retiradas y la lista a
 * publicar. Con candidaturas Presentada, Pendiente de aceptación o En subsanación no se permite publicar (el
 * servidor también lo valida en `fn_proceso_validar_lista_publicable`, junto con el cierre de postulaciones).
 */
export function DialogoListaDefinitiva({
  e,
  postulaciones,
  onCerrar,
  onHecho,
}: {
  e: EleccionProceso
  postulaciones: Postulacion[]
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const accion = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const r = resumenLista(postulaciones)
  const bloqueada = r.sinResolver.length > 0
  const cerrar = () => !accion.isPending && onCerrar()
  const publicar = () =>
    accion.mutate(
      { ruta: `/elecciones/${e.id}/lista-definitiva` },
      {
        onSuccess: () =>
          onHecho(`Lista definitiva publicada el ${new Date().toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bogota" })}.`),
        onError: (x) => setError(getErrorMessage(x)),
      },
    )
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {bloqueada && <WarningCircleIcon className="size-5 shrink-0 text-red" />}
            Publicar lista definitiva: {e.nombre}
          </DialogTitle>
          <DialogDescription>Se publican solo las candidaturas habilitadas, con su foto y su propuesta; después la elección pasa a votación o selección.</DialogDescription>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Habilitadas", r.habilitadas],
            ["No habilitadas", r.noHabilitadas],
            ["Retiradas", r.retiradas],
          ].map(([l, n]) => (
            <div key={l} className="rounded-md border p-3">
              <p className="text-xl font-semibold tabular-nums">{n}</p>
              <p className="text-xs text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>
        {bloqueada ? (
          <section className="flex flex-col gap-2 text-sm">
            <p>
              No se puede publicar: hay <strong>{r.sinResolver.length}</strong> {r.sinResolver.length === 1 ? "candidatura" : "candidaturas"} por resolver.
            </p>
            <ul className="flex flex-col gap-1">
              {r.sinResolver.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <strong>{p.nombre}</strong>
                  <Badge variant="soft" color={ESTADO_POSTULACION_COLOR[p.estado]}>{ESTADO_POSTULACION_LABEL[p.estado]}</Badge>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="flex flex-col gap-2 text-sm">
            <p className="font-semibold">Lista a publicar</p>
            {r.aPublicar.length === 0 && <p className="text-muted-foreground">No hay candidaturas habilitadas.</p>}
            <ul className="flex flex-col gap-2">
              {r.aPublicar.map((p) => (
                <li key={p.id} className="flex items-start gap-2">
                  <Avatar size="sm">
                    {p.foto && <AvatarImage src={p.foto} alt="" />}
                    <AvatarFallback>{iniciales(p.nombre)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold">{p.nombre}</p>
                    <p className="line-clamp-2 text-muted-foreground">{p.propuesta}</p>
                  </div>
                </li>
              ))}
            </ul>
            {r.incompletas.length > 0 && (
              <p className="text-orange">
                Se publicarán sin foto o sin propuesta: {r.incompletas.map((p) => p.nombre).join(", ")}.
              </p>
            )}
          </section>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={cerrar}>
            <XIcon data-icon="inline-start" />{bloqueada ? "Entendido" : "Cancelar"}
          </Button>
          {!bloqueada && (
            <Button disabled={accion.isPending} onClick={publicar}>
              <ListChecksIcon data-icon="inline-start" />Publicar lista definitiva
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
