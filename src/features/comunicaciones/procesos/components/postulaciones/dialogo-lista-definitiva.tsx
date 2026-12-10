import { useState } from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InfoIcon, ListChecksIcon, ProhibitIcon, XIcon } from "@/components/ui/icons"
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
  version,
  postulaciones,
  onCerrar,
  onHecho,
}: {
  e: EleccionProceso
  /** Versión vigente de la convocatoria: la lista no tiene versión propia todavía. */
  version: number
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
        onSuccess: () => onHecho(`Lista definitiva publicada · versión ${version}`),
        onError: (x) => setError(getErrorMessage(x)),
      },
    )
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {bloqueada ? <ProhibitIcon className="size-5 shrink-0 text-red" /> : <InfoIcon className="size-5 shrink-0 text-blue" />}
            {bloqueada ? "No se puede publicar la lista definitiva" : `Publicar lista definitiva: ${e.nombre}`}
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        {!bloqueada && <div className="grid grid-cols-3 divide-x">
          {[
            ["Habilitadas", r.habilitadas],
            ["No habilitadas", r.noHabilitadas],
            ["Retiradas", r.retiradas],
          ].map(([l, n]) => (
            <div key={l} className="px-4 first:pl-0">
              <p className="text-2xl font-semibold tabular-nums">{n}</p>
              <p className="text-sm text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>}
        {bloqueada ? (
          <section className="flex flex-col gap-2 text-sm">
            <p>
              Hay {r.sinResolver.length} {r.sinResolver.length === 1 ? "postulación" : "postulaciones"} sin resolver:
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidato</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {r.sinResolver.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.nombre}</TableCell>
                    <TableCell>
                      <Badge variant="soft" color={ESTADO_POSTULACION_COLOR[p.estado]}>{ESTADO_POSTULACION_LABEL[p.estado]}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        ) : (
          <section className="flex flex-col gap-2 text-sm">
            {r.aPublicar.length === 0 ? (
              <p className="text-muted-foreground">No hay candidaturas habilitadas.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidato</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {r.aPublicar.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <Avatar size="sm">
                            {p.foto && <AvatarImage src={p.foto} alt="" />}
                            <AvatarFallback>{iniciales(p.nombre)}</AvatarFallback>
                          </Avatar>
                          {p.nombre}
                        </span>
                      </TableCell>
                      <TableCell>{p.propuestoPor ? "Por tercero" : "Autopostulación"}</TableCell>
                      <TableCell>
                        <Badge variant="soft" color={ESTADO_POSTULACION_COLOR[p.estado]}>{ESTADO_POSTULACION_LABEL[p.estado]}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 p-3">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" />
              Se publica con la fotografía y la propuesta aprobadas; los soportes reservados no se publican.
            </p>
            {r.incompletas.length > 0 && (
              <p className="text-orange">
                Se publicarán sin foto o sin propuesta: {r.incompletas.map((p) => p.nombre).join(", ")}.
              </p>
            )}
          </section>
        )}
        <DialogFooter>
          {bloqueada ? (
            <Button onClick={cerrar}>Entendido</Button>
          ) : (
            <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
          )}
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
