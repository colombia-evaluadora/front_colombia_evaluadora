import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useEstadoResultadoMutation } from "@/features/planeador/api/mutations/use-estado-resultado"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import type { EstadoEscribible } from "@/features/planeador/components/planilla/celda-estado-resultado"

interface Options {
  actividadId: number
  periodoCerrado: boolean
  esRecuperacion: boolean
  onGuardado?: () => void
}

interface EstadoPendiente {
  estudiante: CalificacionEstudiante
  estado: EstadoEscribible
}

/** Un resultado ya registrado se corrige con motivo y aprobación si el periodo está cerrado o es una recuperación ya resuelta. */
export function requiereMotivoCorreccion(e: CalificacionEstudiante, periodoCerrado: boolean, esRecuperacion: boolean): boolean {
  return (
    e.registrado === true &&
    (periodoCerrado || (esRecuperacion && (e.estadoAprobacion === "APROBADO" || e.estadoAprobacion === "RECHAZADO")))
  )
}

/** No presentó / No asistido / Sin estado de un estudiante, con el motivo cuando la corrección lo pide. */
export function useEstadoResultadoEstudiante({ actividadId, periodoCerrado, esRecuperacion, onGuardado }: Options) {
  const { notify } = useNotify()
  const [pendiente, setPendiente] = useState<EstadoPendiente | null>(null)
  const mutation = useEstadoResultadoMutation({
    mutationConfig: {
      onSuccess: () => {
        setPendiente(null)
        onGuardado?.()
      },
      onError: (error) => {
        setPendiente(null)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  function cambiar(estudiante: CalificacionEstudiante, estado: EstadoEscribible, motivo?: string) {
    mutation.mutate({ actividadId, pkTactividadEstudiante: estudiante.id, estado, motivo })
  }

  return {
    pendiente,
    guardando: mutation.isPending,
    pedir(estudiante: CalificacionEstudiante, estado: EstadoEscribible) {
      if (requiereMotivoCorreccion(estudiante, periodoCerrado, esRecuperacion)) setPendiente({ estudiante, estado })
      else cambiar(estudiante, estado)
    },
    confirmar(motivo: string) {
      if (pendiente) cambiar(pendiente.estudiante, pendiente.estado, motivo)
    },
    cancelar: () => setPendiente(null),
  }
}

export type EstadoResultadoControl = ReturnType<typeof useEstadoResultadoEstudiante>
