import { Badge } from "@/components/ui/badge"
import { UserIcon } from "@/components/ui/icons"

import { EstadoReservaBadge } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import type { Prematricula } from "@/features/portal/prematricula/api/types"

/**
 * Cabecera del estudiante (W.5.PRE.1): grado de hoy y lo reservado, con el estado de la reserva y si la familia ya
 * la confirmó (Por confirmar / Confirmada) o el traslado pendiente.
 */
export function TarjetaEstudiante({ prematricula: p }: { prematricula: Prematricula }) {
  const r = p.reserva
  const vigente = r && (r.estado === "RESERVADA" || r.estado === "SIN_CONTINUIDAD")
  const hoy = [p.gradoActual, p.grupoActual, p.jornadaActual].filter(Boolean).join(" · ")
  const reservado =
    vigente && r.estado === "RESERVADA" ? [r.grado, r.jornada].filter(Boolean).join(" · ") : ""
  const pendiente = r?.traslado?.estado === "PENDIENTE"

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/40 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-22 text-blue">
        <UserIcon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{p.estudiante}</p>
        <p className="text-sm text-muted-foreground">
          Hoy: {hoy}
          {reservado ? (
            <>
              {" · "}Reserva: <strong className="font-semibold text-foreground">{reservado}</strong>
            </>
          ) : null}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {vigente ? <EstadoReservaBadge estado={r.estado} /> : null}
        {pendiente ? (
          <Badge variant="soft" color="warning">
            Traslado pendiente hacia {r.traslado?.destino}
          </Badge>
        ) : vigente && r.confirmadaAcudiente ? (
          <Badge variant="soft" color="info">
            Confirmada
          </Badge>
        ) : !r || vigente ? (
          <Badge variant="soft" color="warning">
            Por confirmar
          </Badge>
        ) : null}
      </div>
    </div>
  )
}
