import { Badge } from "@/components/ui/badge"

import type { SolicitudAprobacion } from "@/features/planeador/api/types/aprobacion"
import { badgePorDecidir } from "@/features/planeador/lib/aprobacion-recuperacion"
import { fechaCorta } from "@/features/planeador/lib/solicitudes-pendientes"

const ESTADO_CORRECCION = {
  PENDIENTE: { texto: "Pendiente de aprobación", color: "warning" },
  APROBADA: { texto: "Aprobado", color: "success" },
  RECHAZADA: { texto: "Rechazado", color: "destructive" },
} as const

interface AprobacionCabeceraProps {
  solicitud: SolicitudAprobacion
  tipo: string
  esRecuperacion: boolean
}

/** Quién pidió el cambio, qué tipo es y en qué estado está; la pantalla es de solo lectura. */
export function AprobacionCabecera({ solicitud, tipo, esRecuperacion }: AprobacionCabeceraProps) {
  const porDecidir = badgePorDecidir(solicitud.porDecidir, solicitud.total)
  const estado = ESTADO_CORRECCION[solicitud.estado]
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span>
        Responsable de enseñanza: <b>{solicitud.solicitante || "Sin registro"}</b>
      </span>
      <span className="text-muted-foreground">
        · {tipo} · {fechaCorta(solicitud.fechaSolicitud.slice(0, 10))}
      </span>
      {esRecuperacion ? (
        <Badge variant="soft" color={porDecidir.pendiente ? "warning" : "neutral"}>
          {porDecidir.texto}
        </Badge>
      ) : (
        <Badge variant="soft" color={estado.color}>
          {estado.texto}
        </Badge>
      )}
      <Badge variant="soft" color="neutral">
        Solo lectura
      </Badge>
    </div>
  )
}
