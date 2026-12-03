import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { parametrosEdadKeys } from "@/features/administration/parametros-edad/api/query-keys"
import type { Cortes, CortesGrado } from "@/features/administration/parametros-edad/api/types"

/** `nuevo`: es un alta; el back responde 409 si el grado o calendario ya tenía valor. */
export type SaveParametroVariables =
  | ({ tipo: "grado"; codigo: string; edad: number; nuevo: boolean } & CortesGrado)
  | { tipo: "calendario"; codigo: string; mes: number; dia: number; nuevo: boolean }
  | ({ tipo: "cortes" } & Cortes)

// Un registro por grado o calendario: el PUT crea o reemplaza por pk de la lista.
// Los cortes por defecto son un solo registro: solo se modifican.
async function saveParametro(v: SaveParametroVariables, req?: AxiosRequestConfig) {
  if (v.tipo === "grado") {
    return evalCol.putRow(`/parametros-edad/grados/${encodeURIComponent(v.codigo)}`, {
      EDAD: v.edad,
      BAJA_EDAD_HASTA: v.bajaEdadHasta,
      PREEXTRAEDAD_DESDE: v.preextraedadDesde,
      EXTRAEDAD_DESDE: v.extraedadDesde,
      NUEVO: v.nuevo,
    }, req)
  }
  if (v.tipo === "cortes") {
    return evalCol.putRow("/parametros-edad/cortes", {
      BAJA_EDAD_HASTA: v.bajaEdadHasta,
      PREEXTRAEDAD_DESDE: v.preextraedadDesde,
      EXTRAEDAD_DESDE: v.extraedadDesde,
    }, req)
  }
  return evalCol.putRow(`/parametros-edad/calendarios/${encodeURIComponent(v.codigo)}`, {
    MES: v.mes,
    DIA: v.dia,
    NUEVO: v.nuevo,
  }, req)
}

export function useSaveParametro({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof saveParametroCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: saveParametroCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: parametrosEdadKeys.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveParametroCola = encolable({
  kind: "parametros-edad.saveParametro",
  entityKey: porId("parametros-edad"),
  describe: () => ({ titulo: "Save parámetro", detalle: "", ruta: "/app" }),
  invalidates: () => [parametrosEdadKeys.all],
  send: saveParametro,
})
