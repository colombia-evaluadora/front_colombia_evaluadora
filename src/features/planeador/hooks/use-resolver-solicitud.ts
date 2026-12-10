import * as React from "react"
import { useNavigate } from "@tanstack/react-router"

import { queueNotice, useNotify } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useResolverAprobacionMutation } from "@/features/planeador/api/mutations/use-resolver-aprobacion"
import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { avisoSolicitudesResueltas } from "@/features/planeador/lib/aprobacion-cuestionario"
import { avisoNotasResueltas, type Rechazo } from "@/features/planeador/lib/aprobacion-textos"

/** Decisiones de la revisión (aprobar/rechazar una corrección, una nota o todas) y el estado de sus diálogos. Va dentro de un `NoticeProvider`. */
export function useResolverSolicitud(porResolver: SolicitudEstudiante[], cuestionario = false) {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const mutation = useResolverAprobacionMutation()
  const soloEnLinea = useOnlineOnly()
  const [rechazo, setRechazo] = React.useState<Rechazo | null>(null)
  const [aprobandoTodo, setAprobandoTodo] = React.useState(false)

  function volver() {
    void navigate({ to: paths.app.gestionAcademicaInformes.getHref() })
  }

  /** Devuelve si pasó todo; las fallidas parciales y el error total se avisan aquí. */
  async function decidir(
    decision: "aprobar" | "rechazar",
    filas: SolicitudEstudiante[],
    unidad: "cambio" | "nota" | "solicitud",
    motivo?: string,
  ): Promise<boolean> {
    try {
      const { fallidas } = await mutation.mutateAsync({ decision, ids: filas.map((s) => s.pkSolicitud), motivo })
      if (fallidas === 0) return true
      notify(`${fallidas} ${unidad}${fallidas === 1 ? "" : "s"} no se pudo resolver. Vuelva a intentarlo.`, { variant: "error" })
    } catch (e) {
      notify(getErrorMessage(e), { variant: "error" })
    }
    return false
  }

  async function resolverCorreccion(decision: "aprobar" | "rechazar", motivo?: string) {
    if (!(await decidir(decision, porResolver, "cambio", motivo))) return
    queueNotice(decision === "aprobar" ? "Corrección aprobada." : "Corrección rechazada.")
    volver()
  }

  async function resolverNotas(decision: "aprobar" | "rechazar", filas: SolicitudEstudiante[], motivo?: string) {
    if (!(await decidir(decision, filas, cuestionario ? "solicitud" : "nota", motivo))) return
    notify(cuestionario ? avisoSolicitudesResueltas(decision, filas.length) : avisoNotasResueltas(decision, filas.length))
    setRechazo(null)
    setAprobandoTodo(false)
  }

  return {
    rechazo,
    aprobandoTodo,
    pendiente: mutation.isPending,
    ocupado: mutation.isPending || soloEnLinea.disabled,
    tooltip: soloEnLinea.tooltip ?? undefined,
    volver,
    abrirRechazo: setRechazo,
    cerrarRechazo: () => setRechazo(null),
    abrirAprobarTodo: () => setAprobandoTodo(true),
    cerrarAprobarTodo: () => setAprobandoTodo(false),
    aprobarCorreccion: () => resolverCorreccion("aprobar"),
    aprobarNota: (s: SolicitudEstudiante) => resolverNotas("aprobar", [s]),
    aprobarTodo: () => resolverNotas("aprobar", porResolver),
    rechazar: (motivo: string) => {
      if (!rechazo) return Promise.resolve()
      if (rechazo.modo === "correccion") return resolverCorreccion("rechazar", motivo)
      return resolverNotas("rechazar", rechazo.modo === "fila" ? [rechazo.solicitud] : porResolver, motivo)
    },
  }
}
