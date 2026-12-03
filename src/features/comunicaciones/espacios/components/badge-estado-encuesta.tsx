import { format } from "date-fns"

import { Badge } from "@/components/ui/badge"
import type { Encuesta } from "@/features/comunicaciones/chat/api/types"
import { estadoEleccion } from "@/features/comunicaciones/chat/lib/eleccion"

const diaMes = (iso: string | null) => (iso ? format(new Date(iso), "dd/MM") : "")

/** «Abierta · cierra dd/MM» (verde) o «Cerrada · dd/MM» (neutral), como en M.3.HER.2 y M.3.HER.7. */
export function BadgeEstadoEncuesta({ encuesta: e }: { encuesta: Encuesta }) {
  const abierta = estadoEleccion(e) === "ACTIVA"
  const fecha = diaMes(e.fechaCierre)
  return abierta ? (
    <Badge variant="soft" color="success">{fecha ? `Abierta · cierra ${fecha}` : "Abierta"}</Badge>
  ) : (
    <Badge variant="soft" color="neutral">{fecha ? `Cerrada · ${fecha}` : "Cerrada"}</Badge>
  )
}
