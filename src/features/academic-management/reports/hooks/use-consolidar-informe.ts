import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import { useGuardarInformeMutation } from "@/features/academic-management/reports/api/mutations/use-guardar-informe"
import type { LoteGuardar } from "@/features/academic-management/reports/utils/preparar-informe"

interface UseConsolidarInformeParams {
  grupoId: number
  puedeEscribir: boolean
  seleccionados: Set<number>
  lotes: LoteGuardar[]
  nombrePeriodo: (periodoId: number) => string
}

/** Consolida las notas seleccionadas: el endpoint guarda un período a la vez, así que se lanza un lote por período. */
export function useConsolidarInforme({
  grupoId,
  puedeEscribir,
  seleccionados,
  lotes,
  nombrePeriodo,
}: UseConsolidarInformeParams) {
  const { notify } = useNotify()
  const guardarInforme = useGuardarInformeMutation()

  async function guardar() {
    if (!puedeEscribir) return
    if (seleccionados.size === 0) {
      notify("Selecciona al menos un estudiante para consolidar.", { variant: "error" })
      return
    }
    if (lotes.length === 0) {
      notify("No hay notas pendientes por consolidar en lo seleccionado.", { variant: "error" })
      return
    }
    const resultados = await Promise.allSettled(
      lotes.map((lote) =>
        guardarInforme.mutateAsync({
          grupoId,
          periodoId: lote.periodoId,
          matriculas: lote.matriculas,
        }),
      ),
    )
    const fallidos = resultados.flatMap((r, i) =>
      r.status === "rejected"
        ? [`${nombrePeriodo(lotes[i].periodoId)}: ${getErrorMessage(r.reason)}`]
        : [],
    )
    const filas = resultados.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    if (fallidos.length > 0) {
      const okPeriodos = resultados.length - fallidos.length
      notify(
        `${okPeriodos > 0 ? `Se consolidaron ${okPeriodos} de ${resultados.length} períodos. ` : ""}No se pudo consolidar — ${fallidos.join(" · ")}`,
        { variant: "error" },
      )
      return
    }
    // Misma regla que fn_informe_periodo_guardar (`IF v_g > 0`).
    const escribio = (d: (typeof filas)[number]) => d.guardadas > 0
    const consolidados = new Set(filas.filter(escribio).map((d) => d.matriculaId)).size
    const sinProyeccion = new Set(
      filas.filter((d) => !escribio(d) && d.sinProyeccion > 0).map((d) => d.matriculaId),
    ).size
    if (consolidados === 0 && sinProyeccion > 0) {
      notify("No hay actividades calificadas para consolidar en lo seleccionado.", {
        variant: "error",
      })
      return
    }
    if (consolidados === 0) {
      notify("Lo seleccionado ya estaba consolidado: no hubo cambios.")
      return
    }
    notify(
      `Se consolidaron ${consolidados} estudiante${consolidados === 1 ? "" : "s"}${
        sinProyeccion > 0 ? ` (${sinProyeccion} sin proyección)` : ""
      }.`,
    )
  }

  return { guardar, guardando: guardarInforme.isPending }
}
