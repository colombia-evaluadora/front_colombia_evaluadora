import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { CalendarEntryInput } from "@/features/establishment/academic-period/api/types/academic-calendar"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface SaveCalendarEntryInput {
  academicPeriodId: number
  // Sin id crea la entrada; con id la modifica.
  id?: number
  values: CalendarEntryInput
}

// `POST /eval-col/calendario` y `PUT /eval-col/calendario/:id` (Sección 5.8).
// El back valida que las fechas estén en el período, que "Día hábil por
// excepción" caiga en días inhábiles y que no se quiten días con asistencia.
function saveCalendarEntry({
  academicPeriodId,
  id,
  values,
}: SaveCalendarEntryInput, req?: AxiosRequestConfig): Promise<unknown> {
  const body = {
    FK_PERIODO_ACADEMICO: academicPeriodId,
    TIPO: values.type,
    FECHA_DESDE: values.from,
    FECHA_HASTA: values.to,
    MOTIVO: values.reason.trim(),
  }
  return id == null
    ? api.post("/eval-col/calendario", body, req)
    : api.put(`/eval-col/calendario/${id}`, body, req)
}

// Baja lógica, como el resto del feature.
function deleteCalendarEntry({ id }: { id: number; academicPeriodId: number }, req?: AxiosRequestConfig): Promise<unknown> {
  return api.patch(`/eval-col/calendario/${id}/eliminar`, undefined, req)
}

export function useSaveCalendarEntry({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof saveCalendarEntryCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: saveCalendarEntryCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.academicCalendar.all })
      onSuccess?.(...args)
    },
  })
}

export function useDeleteCalendarEntry({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteCalendarEntryCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteCalendarEntryCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.academicCalendar.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveCalendarEntryCola = encolable({
  kind: "establecimiento.saveCalendarEntry",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Guardar evento del calendario académico", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => [academicPeriodKeys.academicCalendar.all],
  send: saveCalendarEntry,
})

const deleteCalendarEntryCola = encolable({
  kind: "establecimiento.deleteCalendarEntry",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar evento del calendario académico", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => [academicPeriodKeys.academicCalendar.all],
  send: deleteCalendarEntry,
})
