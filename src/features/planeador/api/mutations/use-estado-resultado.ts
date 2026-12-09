import { outboxHeaders } from "@/lib/offline/outbox/headers"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import type { SendCtx } from "@/lib/offline/outbox/types"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import { refrescarBloqueoEdicion } from "@/features/planeador/api/mutations/invalidar-calificaciones"
import { invalidarInformes } from "@/features/academic-management/reports/api/query/invalidar-informes"

/**
 * Regla 62: marca No presentó o lo quita (vuelve a Pendiente):
 * `PUT /planeador/actividades/estudiantes/:ID/estado-resultado`.
 * No presentó exige que no haya nota; No asistido no se marca a mano.
 */
export interface EstadoResultadoInput {
  actividadId: number
  /** `PK_TACTIVIDAD_ESTUDIANTE`. */
  pkTactividadEstudiante: number
  estado: "NO_PRESENTO" | "PENDIENTE" | "NO_ASISTIO_JUSTIFICADA" | "NO_ASISTIO_NO_JUSTIFICADA"
  /** Motivo de la corrección (10-500); obligatorio con el periodo no calificable. */
  motivo?: string
}

registerOutboxHandler<EstadoResultadoInput>({
  kind: "planilla.estado-resultado",
  version: 1,
  entityKey: (p) => `planilla:act-est:${p.pkTactividadEstudiante}`,
  coalesce: (_prev, next) => next,
  send: (input: EstadoResultadoInput, ctx: SendCtx) =>
    evalCol.putRow(
      `/planeador/actividades/estudiantes/${input.pkTactividadEstudiante}/estado-resultado`,
      { ESTADO: input.estado, ...(input.motivo ? { MOTIVO: input.motivo } : {}) },
      { headers: outboxHeaders(ctx), background: ctx.background },
    ),
  // El detalle (y lo que cuelga) trae el bloqueo de la Regla 37 —"No
  // presentó" cuenta como resultado—; los listados, el lápiz.
  invalidates: (p) => [
    planeadorKeys.actividad.detalle(p.actividadId),
    planeadorKeys.planilla.calificaciones.all,
    planeadorKeys.actividades.all,
    // La nota de la asignatura puede cambiar: tabla y alertas de Informes.
    ["informes"],
  ],
  describe: (p) => ({
    titulo: p.estado === "NO_PRESENTO" ? "Marcar No presentó" : "Quitar No presentó",
    detalle: `Actividad ${p.actividadId}`,
    ruta: "/app/planeador/actividades",
  }),
})

async function marcarEstadoResultado(input: EstadoResultadoInput): Promise<{ queued: boolean }> {
  const outcome = await runOrQueue("planilla.estado-resultado", input)
  return { queued: outcome.queued }
}

export function useEstadoResultadoMutation(
  options: { mutationConfig?: MutationConfig<typeof marcarEstadoResultado> } = {},
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: marcarEstadoResultado,
    networkMode: "always",
    ...options.mutationConfig,
    onSuccess: (...args) => {
      const [, input] = args
      invalidarRegistroResultados(queryClient, input.actividadId)
      queryClient.invalidateQueries({ queryKey: planeadorKeys.planilla.calificaciones.all })
      // Regla 37: "No presentó" bloquea la edición como una nota.
      refrescarBloqueoEdicion(queryClient, input.actividadId)
      // La nota de la asignatura puede cambiar: tabla y alertas de Informes.
      invalidarInformes(queryClient)
      options.mutationConfig?.onSuccess?.(...args)
    },
  })
}
