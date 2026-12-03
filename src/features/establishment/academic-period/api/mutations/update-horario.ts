import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { ScheduleEntry } from "@/features/establishment/academic-period/api/types/grade-config"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface UpdateHorarioInput {
  gradeId: number
  entries: ScheduleEntry[]
}

// `POST /eval-col/horarios` (`fn_horario_guardar`, id_query 79). Reemplaza
// TODO el horario del grado (borra lo activo y reinserta) — coincide con que
// `ScheduleBuilder.save()` siempre manda el estado completo de la grilla, no
// un diff. `p_entries` espera exactamente `{grupoId, planItemId, diaId,
// bloque}` por elemento — mismos nombres que `ScheduleEntry`, así que el
// array viaja tal cual sin remapear campos.
function updateHorario({ gradeId, entries }: UpdateHorarioInput, req?: AxiosRequestConfig): Promise<number> {
  return api.post("/eval-col/horarios", {
    FK_GRADO: gradeId,
    // `:BODY_RAW.ENTRIES` se castea a JSONB del lado del gateway; mandar el
    // array crudo (no `JSON.stringify`) — verificado contra la respuesta
    // esperada del back: array de objetos `{grupoId, planItemId, diaId,
    // bloque}` tal cual, sin doble encoding.
    ENTRIES: entries.map(({ grupoId, planItemId, diaId, bloque, horarioId }) => ({
      grupoId,
      planItemId,
      diaId,
      bloque,
      horarioId,
    })),
  }, req)
}

interface UseUpdateHorarioOptions {
  mutationConfig?: MutationConfig<typeof updateHorarioCola>
}

export function useUpdateHorario({ mutationConfig }: UseUpdateHorarioOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateHorarioCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.horario.all })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateHorarioCola = encolable({
  kind: "establecimiento.updateHorario",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Modificar horario", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => [academicPeriodKeys.horario.all],
  send: updateHorario,
})
