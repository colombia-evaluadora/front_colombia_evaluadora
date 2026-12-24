import { useState } from "react"
import { format } from "date-fns"
import { Link } from "@tanstack/react-router"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ChatCircleTextIcon,
  ClockIcon,
  LockIcon,
  MegaphoneIcon,
  WarningCircleIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { paths } from "@/config/paths"
import type { Comunicado, EstadoComunicado } from "@/features/comunicaciones/chat/api/types"
import {
  useAnularComunicado,
  useCancelarComunicado,
} from "@/features/comunicaciones/chat/api/mutations/use-crear-comunicado"
import { AdjuntosComunicadoLista } from "@/features/comunicaciones/chat/components/adjuntos-comunicado"
import { CLASES_HTML, htmlSeguro } from "@/features/comunicaciones/chat/lib/html-seguro"
import { resumenDestinatarios } from "@/features/comunicaciones/chat/lib/destinos-comunicado"
import { useSeguimientoComunicadoQuery } from "@/features/comunicaciones/comunicados/api/comunicados-gestion"

const ESTADOS: Record<
  EstadoComunicado,
  { etiqueta: string; color: "info" | "success" | "neutral" | "destructive" }
> = {
  PROGRAMADO: { etiqueta: "Programado", color: "info" },
  PUBLICADO: { etiqueta: "Publicado", color: "success" },
  VENCIDO: { etiqueta: "Vencido", color: "neutral" },
  CANCELADO: { etiqueta: "Cancelado", color: "neutral" },
  ANULADO: { etiqueta: "Anulado", color: "destructive" },
}

export function EstadoComunicadoBadge({ estado }: { estado: EstadoComunicado }) {
  const { etiqueta, color } = ESTADOS[estado]
  return (
    <Badge variant="soft" color={color}>
      {etiqueta}
    </Badge>
  )
}

// Un canal de comunicado sin respuestas no tiene conversación: solo muestra el comunicado.
export function ComunicadoPanel({
  comunicado: c,
  isPending,
  isError,
  onRetry,
}: {
  comunicado: Comunicado | null | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
}) {
  if (isPending) {
    return (
      <div className="flex-1 p-3 md:p-5" aria-busy>
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }
  if (isError || !c) {
    return (
      <div className="grid flex-1 place-items-center p-6 text-center text-sm">
        <div className="space-y-2">
          <p className="text-muted-foreground">No se pudo cargar el comunicado.</p>
          <button type="button" onClick={onRetry} className="font-medium text-primary underline">
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  const programado = new Date(c.publicarEn) > new Date()
  // Los programados solo los ve quien los gestiona hasta la fecha de publicación.
  if (programado && !(c.gestiona ?? c.esCreador)) {
    return (
      <p className="grid flex-1 place-items-center p-6 text-sm text-muted-foreground">
        Este comunicado aún no se ha publicado.
      </p>
    )
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-5">
      <ComunicadoArticulo comunicado={c} />
    </div>
  )
}

/** Tarjeta "Comunicado oficial" (diseño 3883:57269); sola o encabezando la conversación de respuestas. */
export function ComunicadoArticulo({ comunicado: c }: { comunicado: Comunicado }) {
  const [verSeguimiento, setVerSeguimiento] = useState(false)
  const [dialogo, setDialogo] = useState<"anular" | "cancelar" | null>(null)
  const gestiona = c.gestiona ?? c.esCreador
  const programado = new Date(c.publicarEn) > new Date()
  const dirigidoA = resumenDestinatarios(c.audiencia, c.destinos)

  return (
    <article
      aria-labelledby="comunicado-titulo"
      className={cn(
        "mx-auto w-full max-w-3xl rounded-xl border bg-card px-4 py-4 md:px-5",
        c.importante && "border-red-stroke",
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium">
          <MegaphoneIcon aria-hidden className="size-5 text-muted-foreground" />
          Comunicado oficial
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {c.importante && (
            <Badge variant="soft" color="destructive">
              <WarningCircleIcon data-icon="inline-start" aria-hidden />
              Importante
            </Badge>
          )}
          {c.estado && <EstadoComunicadoBadge estado={c.estado} />}
          {(c.puedeAnular ?? (gestiona && (c.estado === "PUBLICADO" || c.estado === "VENCIDO"))) && (
            <Button size="sm" variant="outline" color="destructive" onClick={() => setDialogo("anular")}>
              Anular
            </Button>
          )}
          {(c.puedeCancelar ?? (gestiona && c.estado === "PROGRAMADO")) && (
            <Button size="sm" variant="outline" color="destructive" onClick={() => setDialogo("cancelar")}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
          )}
        </div>
      </div>
      {programado && (
        <p className="mb-3 flex w-fit items-center gap-1.5 rounded-full bg-orange-22 px-3 py-1 text-xs text-orange">
          <ClockIcon aria-hidden className="size-4" />
          Programado para el {format(new Date(c.publicarEn), "dd/MM/yyyy 'a las' H:mm")}
        </p>
      )}
      <header className="border-b pb-3">
        <h3 id="comunicado-titulo" className="text-[15px] leading-snug font-semibold">
          {c.titulo}
        </h3>
        <dl className="text-xs text-muted-foreground">
          <div>
            <dt className="inline">Publicado por: </dt>
            <dd className="inline">{c.publicadoPor}</dd>
          </div>
          <div>
            <dt className="inline">Fecha: </dt>
            <dd className="inline">
              <time dateTime={c.publicarEn}>{format(new Date(c.publicarEn), "dd/MM/yyyy - hh:mm a")}</time>
            </dd>
          </div>
          {c.visibleHasta && (
            <div>
              <dt className="inline">Visible hasta: </dt>
              <dd className="inline">{format(new Date(`${c.visibleHasta}T00:00:00`), "dd/MM/yyyy")}</dd>
            </div>
          )}
          {c.motivoAnulacion && (
            <div>
              <dt className="inline">Motivo de la anulación: </dt>
              <dd className="inline">{c.motivoAnulacion}</dd>
            </div>
          )}
          {dirigidoA && (
            <div>
              <dt className="inline">Dirigido a: </dt>
              <dd className="inline">{dirigidoA}</dd>
            </div>
          )}
          {/* Acudiente destinatario (M.1): por cuál de los estudiantes a su cargo lo recibe. */}
          {(c.paraEstudiantes?.length ?? 0) > 0 && (
            <div>
              <dt className="inline">
                {c.paraEstudiantes?.length === 1 ? "Para el estudiante: " : "Para los estudiantes: "}
              </dt>
              <dd className="inline">{c.paraEstudiantes?.join(", ")}</dd>
            </div>
          )}
          {c.leidos != null && c.totalDestinatarios != null && (
            // Confirmación de lectura: solo la recibe quien lo gestiona; abre el seguimiento (mismo
            // endpoint que el detalle del comunicado, así los números coinciden en ambas pantallas).
            <div>
              <dt className="inline">Leído por: </dt>
              <dd className="inline">
                <button
                  type="button"
                  onClick={() => setVerSeguimiento(true)}
                  className="font-medium text-primary tabular-nums underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  {c.leidos} de {c.totalDestinatarios}
                </button>
              </dd>
            </div>
          )}
        </dl>
      </header>
      <div
        className={cn("py-4", CLASES_HTML)}
        // Saneado con DOMPurify: solo etiquetas de formato, sin scripts ni on*.
        dangerouslySetInnerHTML={{ __html: htmlSeguro(c.contenidoHtml) }}
      />
      <AdjuntosComunicadoLista adjuntos={c.adjuntos ?? []} />
      <footer className="flex items-start gap-1.5 border-t pt-3 text-sm text-muted-foreground">
        {c.permiteRespuestas ? (
          <>
            <ChatCircleTextIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>Puedes responder a este comunicado en la conversación.</p>
          </>
        ) : (
          <>
            <LockIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>
              Este es un comunicado informativo.
              <br />
              Los comentarios están deshabilitados.
            </p>
          </>
        )}
      </footer>

      {dialogo === "anular" && <AnularDialog comunicado={c} onClose={() => setDialogo(null)} />}
      {dialogo === "cancelar" && <CancelarDialog comunicado={c} onClose={() => setDialogo(null)} />}
      {verSeguimiento && (
        <SeguimientoDialog comunicado={c} onClose={() => setVerSeguimiento(false)} />
      )}
    </article>
  )
}

const MAX_MOTIVO = 500

/** Lo que necesitan Anular y Cancelar; los usa también el listado "Comunicados institucionales". */
export type ComunicadoAccion = Pick<Comunicado, "conversacionId" | "titulo" | "publicarEn">

/** Anular (M.1.ANU.1): motivo obligatorio; sale de las bandejas y se conserva para auditoría. */
export function AnularDialog({ comunicado: c, onClose }: { comunicado: ComunicadoAccion; onClose: () => void }) {
  const { notify } = useNotify()
  const anular = useAnularComunicado(c.conversacionId)
  const [motivo, setMotivo] = useState("")
  const [intentado, setIntentado] = useState(false)
  const vacio = motivo.trim() === ""
  const cerrar = () => {
    if (!anular.isPending) onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Anular comunicado</DialogTitle>
        </DialogHeader>
        <ErrorNoticeBanner error={anular.isError ? anular.error : null} />
        <p className="text-sm text-muted-foreground">
          Se anulará {c.titulo}. Los destinatarios dejarán de verlo y su aviso dirá que el contenido ya no está
          disponible.
        </p>
        <Field variant="outlined" data-invalid={intentado && vacio ? true : undefined}>
          <FieldLabel htmlFor="motivo-anulacion">
            Motivo<span className="text-red">*</span>
          </FieldLabel>
          <Textarea
            id="motivo-anulacion"
            placeholder="Agregar"
            className={TEXTAREA_OUTLINED}
            value={motivo}
            maxLength={MAX_MOTIVO}
            aria-invalid={intentado && vacio}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <CharacterCounter value={motivo} max={MAX_MOTIVO} />
          {intentado && vacio && <FieldError>Escribe el motivo de la anulación.</FieldError>}
        </Field>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button type="button" variant="outline" color="neutral" onClick={cerrar} disabled={anular.isPending}>
            <XIcon data-icon="inline-start" aria-hidden />
            Cancelar
          </Button>
          <Button
            type="button"
            color="destructive"
            disabled={anular.isPending}
            aria-busy={anular.isPending}
            onClick={() => {
              setIntentado(true)
              if (vacio) return
              anular.mutate(motivo.trim(), {
                onSuccess: (r) => {
                  notify(r.queued ? QUEUED_MESSAGE : `Se anuló el comunicado ${c.titulo}.`)
                  onClose()
                },
              })
            }}
          >
            Anular comunicado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Cancelar un programado (M.1.ANU.2): sin motivo, solo Volver y Cancelar comunicado. */
export function CancelarDialog({ comunicado: c, onClose }: { comunicado: ComunicadoAccion; onClose: () => void }) {
  const { notify } = useNotify()
  const cancelar = useCancelarComunicado(c.conversacionId)
  const cerrar = () => {
    if (!cancelar.isPending) onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          {/* Prototipo M.1.ANU.2: ícono de advertencia, título en negrita y el estado final como badge. */}
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-orange" />
            Cancelar comunicado programado
          </DialogTitle>
        </DialogHeader>
        <ErrorNoticeBanner error={cancelar.isError ? cancelar.error : null} />
        <div className="space-y-2 text-sm">
          <p>
            Se cancelará <strong>{c.titulo}</strong>, programado para el{" "}
            {format(new Date(c.publicarEn), "dd/MM/yyyy 'a las' H:mm")}.
          </p>
          <p className="flex flex-wrap items-center gap-1.5">
            Pasará a <EstadoComunicadoBadge estado="CANCELADO" /> (estado final) y no se publicará.
          </p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={cerrar} disabled={cancelar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            type="button"
            color="destructive"
            disabled={cancelar.isPending}
            aria-busy={cancelar.isPending}
            onClick={() =>
              cancelar.mutate(undefined, {
                onSuccess: (r) => {
                  notify(r.queued ? QUEUED_MESSAGE : `Se canceló el comunicado ${c.titulo}.`)
                  onClose()
                },
              })
            }
          >
            Cancelar comunicado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Seguimiento del comunicado desde el chat: los mismos contadores que el detalle
 * (`/comunicado/seguimiento`, fuente única del "leído"). Por diseño (M.1.DET.1) nunca se muestra
 * quién leyó, solo el total; el listado de personas sin canal queda en el detalle.
 */
function SeguimientoDialog({ comunicado: c, onClose }: { comunicado: Comunicado; onClose: () => void }) {
  const q = useSeguimientoComunicadoQuery(c.conversacionId, true)
  const s = q.data
  const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("es-CO"))
  const contadores = [
    { etiqueta: "Destinatarios", valor: n(s?.destinatarios ?? c.totalDestinatarios) },
    { etiqueta: "Leídos", valor: n(s?.leidos ?? c.leidos) },
    { etiqueta: "Aviso en plataforma", valor: n(s?.conAviso) },
    { etiqueta: "Correos enviados", valor: n(s?.correosEnviados) },
    { etiqueta: "Correos fallidos", valor: n(s?.correosFallidos) },
    { etiqueta: "Sin canal", valor: n(s?.sinCanal) },
  ]

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Seguimiento</DialogTitle>
        </DialogHeader>
        {q.isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : q.isError ? (
          <p className="text-sm text-muted-foreground">
            No se pudo cargar el seguimiento.{" "}
            <button type="button" onClick={() => void q.refetch()} className="font-medium text-primary underline">
              Reintentar
            </button>
          </p>
        ) : (
          <dl className="grid grid-cols-2 gap-y-4 sm:grid-cols-3" aria-live="polite">
            {contadores.map((x) => (
              <div key={x.etiqueta} className="flex flex-col-reverse gap-0.5 px-3 text-center">
                <dt className="text-xs text-muted-foreground">{x.etiqueta}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{x.valor}</dd>
              </div>
            ))}
          </dl>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            color="neutral"
            nativeButton={false}
            render={<Link to={paths.app.comunicacionesComunicadoDetalle.getHref(c.conversacionId)} />}
          >
            Ver detalle
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
