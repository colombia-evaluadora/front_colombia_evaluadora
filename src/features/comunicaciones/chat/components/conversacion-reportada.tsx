import { useState } from "react"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  DotsThreeVerticalIcon,
  InfoIcon,
  ProhibitIcon,
  TrashIcon,
} from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import {
  useMensajesReportadosQuery,
  useOcultarReporte,
  useParticipantesReporteQuery,
  type ReporteConversacion,
} from "@/features/comunicaciones/chat/api/use-moderacion"
import { ParticipantesDialog } from "@/features/comunicaciones/chat/components/moderacion-dialog"
import { abreviarNombre } from "@/features/comunicaciones/chat/lib/asunto"
import { horaMensaje } from "@/features/comunicaciones/chat/lib/chat-format"
import { textoPlano } from "@/features/comunicaciones/chat/lib/menciones"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

/**
 * Conversación reportada abierta desde la bandeja del Supervisor de sede (M.2.BAN.2a, Comunicaciones 4.6 y
 * 4.7). La ve sin ser participante: solo lectura, sin área de redacción ni acuses. Menú ⁞: Suspender
 * participantes (M.2.MOD.2a), Levantar suspensión (M.2.MOD.3b) y Eliminar de mi bandeja, que la oculta solo
 * para él sin resolver el reporte (sigue en Moderación › Reportes).
 */
export function ConversacionReportada({
  reporte: r,
  puedeSuspender,
  onCerrar,
}: {
  reporte: ReporteConversacion
  puedeSuspender: boolean
  onCerrar: () => void
}) {
  const { notify } = useNotify()
  const mensajes = useMensajesReportadosQuery(r.id)
  const participantes = useParticipantesReporteQuery(puedeSuspender ? r.id : null)
  const ocultar = useOcultarReporte()
  const [dialogo, setDialogo] = useState<"suspender" | "levantar" | null>(null)
  const lista = participantes.data ?? []
  const haySuspendidos = lista.some((p) => p.suspendido)

  const eliminar = () =>
    ocultar.mutate(r.id, {
      onSuccess: () => {
        notify("Conversación eliminada de su bandeja.")
        onCerrar()
      },
      onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
    })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-start gap-2 border-b px-3 py-3 md:px-5">
        <button
          type="button"
          aria-label="Volver a la bandeja"
          onClick={onCerrar}
          className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none md:hidden"
        >
          <ArrowLeftIcon className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{r.conversacion}</h2>
          {lista.length > 0 && (
            <p className="truncate text-xs text-muted-foreground">
              {lista.map((p) => p.nombre + (p.suspendido ? " (suspendido)" : "")).join(" · ")}
            </p>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Opciones de la conversación reportada"
            title="Opciones"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none data-popup-open:bg-muted/60"
          >
            <DotsThreeVerticalIcon className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            {puedeSuspender && (
              <>
                <DropdownMenuItem variant="destructive" disabled={lista.length === 0} onClick={() => setDialogo("suspender")}>
                  <ProhibitIcon data-icon="inline-start" />
                  Suspender participantes
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!haySuspendidos} onClick={() => setDialogo("levantar")}>
                  <ArrowCounterClockwiseIcon data-icon="inline-start" />
                  Levantar suspensión
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem disabled={ocultar.isPending} onClick={eliminar}>
              <TrashIcon data-icon="inline-start" />
              Eliminar de mi bandeja
            </DropdownMenuItem>
            {puedeSuspender && (
              <p className="flex items-start gap-2 border-t px-2 pt-2 pb-1 text-xs text-muted-foreground">
                <InfoIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                Suspender impide iniciar conversaciones y enviar mensajes de cualquier tipo en su sede; la persona
                sigue recibiendo y leyendo.
              </p>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 md:px-5" aria-label="Conversación reportada, solo lectura">
        {mensajes.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {mensajes.isError && (
          <p role="alert" className="text-sm text-red">
            {getErrorMessage(mensajes.error)}
          </p>
        )}
        {mensajes.isSuccess && mensajes.data.length === 0 && (
          <p className="text-sm text-muted-foreground">La conversación no tiene mensajes.</p>
        )}
        {(mensajes.data ?? []).map((m) => {
          // Quien reportó, a la derecha (como en el prototipo); los demás participantes, a la izquierda.
          const delReportante = m.autor.id === r.reportanteId
          return (
            <div key={m.id} className={cn("flex flex-col gap-1", delReportante ? "items-end" : "items-start")}>
              <span className="text-xs text-muted-foreground">
                {abreviarNombre(m.autor.nombre)} · {horaMensaje(m.fecha)}
              </span>
              <p
                className={cn(
                  "max-w-[85%] rounded-xl border px-3 py-2 text-sm whitespace-pre-wrap",
                  delReportante ? "border-blue-stroke bg-blue-22" : "bg-muted/40",
                )}
              >
                {m.eliminado ? <em>Mensaje retirado por el remitente</em> : textoPlano(m.texto, m.menciones)}
              </p>
            </div>
          )
        })}
      </div>
      <p className="shrink-0 border-t px-3 py-2 text-xs text-muted-foreground md:px-5">
        Usted no participa en esta conversación: solo la ve porque se la reportaron.
      </p>

      {dialogo && (
        <ParticipantesDialog
          modo={dialogo}
          reporteId={r.id}
          participantes={dialogo === "suspender" ? lista : lista.filter((p) => p.suspendido)}
          onClose={() => setDialogo(null)}
        />
      )}
    </div>
  )
}
