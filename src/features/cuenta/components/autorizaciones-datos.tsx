import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SeccionPlegable } from "@/components/seccion-plegable"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowCounterClockwiseIcon, ShieldCheckIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/api-client"

import { useAutorizacionesPendientesQuery, useAutorizarDatos } from "@/features/autorizacion-datos/api/autorizaciones"
import type { AutorizacionPendiente } from "@/features/autorizacion-datos/api/types"
import { DialogAutorizarDatos } from "@/features/autorizacion-datos/components/dialog-autorizar-datos"
import { clavePendiente, mensajeAutorizados, pendientesDe } from "@/features/autorizacion-datos/lib/autorizaciones"
import {
  type AutorizacionEstudiante,
  useAutorizacionesEstudiantesQuery,
  useAutorizarEstudiante,
} from "@/features/cuenta/api/autorizaciones-portal"

const fecha = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—")

/**
 * Mi cuenta › Autorizaciones (W.18.AUT.1; Regla 81): una fila por estudiante y establecimiento, con su estado y
 * «Autorizar». Debajo, las inscripciones que esperan la autorización (U.3.EST.1c). La del funcionario va como aviso sobre
 * las pestañas (S.8.CTA.1c).
 */
export function AutorizacionesDatos() {
  const estudiantes = useAutorizacionesEstudiantesQuery()
  // Sin inscripciones pendientes, la tabla es el único bloque: sin acordeón (CLAUDE.md §13).
  const pendientes = useAutorizacionesPendientesQuery()
  const hayInscripciones = (pendientes.data ?? []).some((p) => p.tipo === "INSCRIPCION")
  return (
    <div className="flex flex-col gap-4">
      <SeccionPlegable variante="tarjeta" titulo="Autorizaciones de tratamiento de datos" sinAcordeon={!hayInscripciones}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Autoriza a cada establecimiento a tratar los datos de su estudiante. Sin la autorización, el establecimiento ve los
            datos enmascarados y no puede modificarlos.
          </p>
          {estudiantes.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : estudiantes.isError ? (
            <ErrorConReintento error={estudiantes.error} onRetry={() => void estudiantes.refetch()} />
          ) : estudiantes.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tiene estudiantes a su cargo.</p>
          ) : (
            <TablaEstudiantes filas={estudiantes.data} />
          )}
        </div>
      </SeccionPlegable>
      <InscripcionesPendientes />
    </div>
  )
}

function TablaEstudiantes({ filas }: { filas: AutorizacionEstudiante[] }) {
  const [autorizar, setAutorizar] = useState<AutorizacionEstudiante | null>(null)
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Estudiante</TableHead>
            <TableHead>Establecimiento</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Autorizar</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((a) => (
            <TableRow key={`${a.matricula}-${a.establecimientoId}`}>
              <TableCell>{`${a.estudiante} · ${a.grupo}`}</TableCell>
              <TableCell>{a.establecimiento}</TableCell>
              <TableCell>
                <Badge variant="soft" color={a.autorizado ? "success" : "warning"}>
                  {a.autorizado ? "Autorizado" : "Sin autorizar"}
                </Badge>
              </TableCell>
              <TableCell className="tabular-nums">{fecha(a.fecha)}</TableCell>
              <TableCell className="whitespace-normal">
                <span className="flex items-start gap-3">
                  {/* Una vez dada, la autorización no se revoca desde aquí: el interruptor queda encendido y solo lectura. */}
                  <Switch
                    size="sm"
                    checked={a.autorizado}
                    disabled={a.autorizado}
                    aria-label={`Autorizar a ${a.establecimiento} los datos de ${a.estudiante}`}
                    onCheckedChange={(v) => v && setAutorizar(a)}
                  />
                  <span className="text-muted-foreground">
                    {a.autorizado
                      ? `${a.establecimiento} ve los datos sin enmascarar y puede modificarlos.`
                      : `Al autorizar, ${a.establecimiento} verá los datos sin enmascarar y podrá modificarlos.`}
                  </span>
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {autorizar ? <DialogAutorizarEstudiante fila={autorizar} onClose={() => setAutorizar(null)} /> : null}
    </>
  )
}

function DialogAutorizarEstudiante({ fila: a, onClose }: { fila: AutorizacionEstudiante; onClose: () => void }) {
  const { notify } = useNotify()
  const autorizar = useAutorizarEstudiante()
  return (
    <Dialog open onOpenChange={(o) => !o && !autorizar.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="size-5 text-primary" aria-hidden />
            Autorizar a {a.establecimiento}
          </DialogTitle>
          <DialogDescription>
            Al autorizar, {a.establecimiento} verá los datos de <strong className="text-foreground">{a.estudiante}</strong> sin
            enmascarar y podrá modificarlos (Ley 1581 de 2012). Es opcional.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={autorizar.error} />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" size="sm" disabled={autorizar.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Ahora no
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={autorizar.isPending}
            onClick={() =>
              autorizar.mutate(
                { matricula: a.matricula, establecimientoId: a.establecimientoId },
                {
                  onSuccess: () => {
                    notify(`Autorización registrada: ${a.establecimiento} ya puede consultar los datos de ${a.estudiante}.`, { variant: "success" })
                    onClose()
                  },
                },
              )
            }
          >
            {autorizar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <ShieldCheckIcon data-icon="inline-start" />}
            Autorizar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Inscripciones de las que el usuario es acudiente y que esperan la autorización (U.3.EST.1c). */
function InscripcionesPendientes() {
  const { notify } = useNotify()
  const { data, isError, error, refetch } = useAutorizacionesPendientesQuery()
  const autorizarMut = useAutorizarDatos()
  const [abierta, setAbierta] = useState<AutorizacionPendiente | null>(null)
  const inscripciones = (data ?? []).filter((p) => p.tipo === "INSCRIPCION")

  async function autorizar(ids: number[]) {
    if (!abierta) return
    const despues = await autorizarMut.mutateAsync({ pendiente: abierta, establecimientos: ids })
    notify(mensajeAutorizados(abierta.establecimientos, despues, ids), { variant: "success" })
    setAbierta(null)
  }

  if (isError) return <ErrorConReintento error={error} onRetry={() => void refetch()} />
  if (inscripciones.length === 0) return null
  return (
    <SeccionPlegable variante="tarjeta" titulo="Inscripciones pendientes de autorización" defaultAbierto={false}>
      <ul className="flex flex-col divide-y rounded-lg border">
        {inscripciones.map((p) => (
          <li key={clavePendiente(p)} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-medium">{`Inscripción ${p.numero}${p.aspirante ? ` · ${p.aspirante}` : ""}`}</p>
              <div className="flex flex-wrap gap-1.5">
                {pendientesDe(p.establecimientos).map((e) => (
                  <Badge key={e.establecimientoId} variant="soft" color="warning">
                    {e.establecimiento}
                  </Badge>
                ))}
              </div>
            </div>
            <Button type="button" variant="outline" color="neutral" size="sm" className="shrink-0" onClick={() => setAbierta(p)}>
              <ShieldCheckIcon data-icon="inline-start" />
              Autorizar ahora
            </Button>
          </li>
        ))}
      </ul>
      <DialogAutorizarDatos
        establecimientos={abierta?.establecimientos ?? null}
        onOpenChange={(open) => !open && setAbierta(null)}
        onAutorizar={autorizar}
      />
    </SeccionPlegable>
  )
}

function ErrorConReintento({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    // Con el botón al lado, el texto se centra con él: el ícono también va centrado.
    <Alert variant="destructive" className="items-center *:[svg]:row-span-1 *:[svg]:translate-y-0">
      <WarningIcon aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>{getErrorMessage(error)}</span>
        <Button size="sm" variant="outline" color="neutral" onClick={onRetry}>
          <ArrowCounterClockwiseIcon data-icon="inline-start" />
          Reintentar
        </Button>
      </AlertDescription>
    </Alert>
  )
}
