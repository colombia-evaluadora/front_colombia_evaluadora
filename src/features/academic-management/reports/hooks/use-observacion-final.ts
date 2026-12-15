import * as React from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import {
  useEliminarObservacionMutation,
  useGuardarObservacionMutation,
} from "@/features/academic-management/reports/api/mutations/use-observacion"
import type { FilaInforme } from "@/features/academic-management/reports/api/types"

/** Observación de la fila Final de preescolar (hoja lateral): la fila abierta y su guardado o eliminación. */
export function useObservacionFinal(puedeObservar: boolean) {
  const { notify } = useNotify()
  const [observacionAbierta, setObservacionAbierta] = React.useState<FilaInforme | null>(null)
  const guardarObservacion = useGuardarObservacionMutation()
  const eliminarObservacion = useEliminarObservacionMutation()

  async function guardar(
    fila: FilaInforme,
    texto: string,
    borrador: { texto: string; observacionesOrigen: number } | null,
  ) {
    if (!puedeObservar) return
    const limpio = texto.trim()
    const periodoId = fila.modoPeriodo === "final" ? null : fila.periodoId
    try {
      if (limpio === "") {
        if (fila.observacion) {
          const r = await eliminarObservacion.mutateAsync({
            matriculaId: fila.matriculaId,
            periodoId,
          })
          notify(r.queued ? QUEUED_MESSAGE : "Observación eliminada.")
        }
      } else {
        const r = await guardarObservacion.mutateAsync({
          matriculaId: fila.matriculaId,
          periodoId,
          observacion: limpio,
          observacionIa: borrador?.texto,
          observacionesOrigen: borrador?.observacionesOrigen,
        })
        notify(r.queued ? QUEUED_MESSAGE : "Observación guardada.")
      }
      setObservacionAbierta(null)
    } catch (error) {
      // Con NoticeProvider el toast global de axios está suprimido.
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  return {
    observacionAbierta,
    setObservacionAbierta,
    guardar,
    guardando: guardarObservacion.isPending || eliminarObservacion.isPending,
  }
}
