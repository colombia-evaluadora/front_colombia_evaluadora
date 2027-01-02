import { useState } from "react"
import { isAxiosError } from "axios"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import { useEliminarResultadoMutation } from "@/features/planeador/api/mutations/use-eliminar-resultado"
import { useEliminarResultadosMutation } from "@/features/planeador/api/mutations/use-eliminar-resultados"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"

export type ObjetivoEliminar = { tipo: "uno"; estudiante: CalificacionEstudiante } | { tipo: "todos" }

export interface BloqueoEliminar {
  estudiante?: string
  /** Mensaje del backend cuando no es el caso de un solo estudiante. */
  mensaje: string | null
}

/** Eliminar uno o todos los resultados: confirmación, motivo si el periodo es No calificable y bloqueo por Refuerzo. */
export function useEliminarResultados(actividadId: number) {
  const { notify } = useNotify()
  const [objetivo, setObjetivo] = useState<ObjetivoEliminar | null>(null)
  const [bloqueo, setBloqueo] = useState<BloqueoEliminar | null>(null)

  function alFallar(error: unknown, estudiante?: string) {
    setObjetivo(null)
    if (isAxiosError(error) && error.response?.status === 409) {
      setBloqueo({ estudiante, mensaje: estudiante ? null : getErrorMessage(error) })
      return
    }
    notify(getErrorMessage(error), { variant: "error" })
  }

  const uno = useEliminarResultadoMutation({
    mutationConfig: {
      onSuccess: (result) => {
        setObjetivo(null)
        notify(
          result.pendienteAprobacion
            ? "La corrección quedó pendiente de la aprobación del Supervisor de sede."
            : "Resultado eliminado.",
        )
      },
      onError: (error, variables) => {
        alFallar(error, objetivo?.tipo === "uno" && objetivo.estudiante.id === variables.pkTactividadEstudiante
          ? `${objetivo.estudiante.nombres} ${objetivo.estudiante.apellidos}`.trim()
          : undefined)
      },
    },
  })

  const todos = useEliminarResultadosMutation({
    mutationConfig: {
      onSuccess: (result) => {
        setObjetivo(null)
        notify(
          result.solicitudes > 0
            ? `${result.solicitudes === 1 ? "1 corrección quedó pendiente" : `${result.solicitudes} correcciones quedaron pendientes`} de la aprobación del Supervisor de sede.`
            : result.eliminados === 1 ? "Se eliminó 1 resultado." : `Se eliminaron ${result.eliminados} resultados.`,
        )
      },
      onError: (error) => alFallar(error),
    },
  })

  function pedir(next: ObjetivoEliminar, origenesRefuerzo: string[] = []) {
    if (next.tipo === "todos" && origenesRefuerzo.length > 0) {
      setBloqueo({
        mensaje: `No se pueden eliminar los resultados: ${origenesRefuerzo.join(", ")} ${origenesRefuerzo.length === 1 ? "es" : "son"} el origen de un Refuerzo vigente. Elimine primero el Refuerzo.`,
      })
      return
    }
    if (next.tipo === "uno" && next.estudiante.esOrigenRefuerzo) {
      setBloqueo({ estudiante: `${next.estudiante.nombres} ${next.estudiante.apellidos}`.trim(), mensaje: null })
      return
    }
    setObjetivo(next)
  }

  function confirmar(motivo?: string) {
    if (!objetivo) return
    if (objetivo.tipo === "uno") {
      uno.mutate({ actividadId, pkTactividadEstudiante: objetivo.estudiante.id, motivo })
    } else {
      todos.mutate({ actividadId, motivo })
    }
  }

  return {
    objetivo,
    bloqueo,
    pendiente: uno.isPending || todos.isPending,
    pedir,
    confirmar,
    cancelar: () => setObjetivo(null),
    cerrarBloqueo: () => setBloqueo(null),
  }
}
