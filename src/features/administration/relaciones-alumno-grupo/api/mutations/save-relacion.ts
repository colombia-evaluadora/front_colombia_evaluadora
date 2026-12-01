import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { relacionesAlumnoGrupoKeys } from "@/features/administration/relaciones-alumno-grupo/api/query-keys"

/** `pkRelacion` null = alta. 409 si ya hay máximo para ese nivel y zona. */
export interface SaveRelacionVariables {
  pkRelacion: number | null
  pkNivel: number
  pkZona: number
  maximo: number
}

function saveRelacion(v: SaveRelacionVariables, req?: AxiosRequestConfig) {
  const body = { NIVEL: v.pkNivel, ZONA: v.pkZona, MAXIMO: v.maximo }
  return v.pkRelacion == null
    ? evalCol.postRow("/relaciones-alumno-grupo", body, req)
    : evalCol.putRow(`/relaciones-alumno-grupo/${v.pkRelacion}`, body, req)
}

export function useSaveRelacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof saveRelacionCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: saveRelacionCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: relacionesAlumnoGrupoKeys.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveRelacionCola = encolable({
  kind: "relaciones-alumno-grupo.saveRelacion",
  entityKey: porId("relaciones-alumno-grupo"),
  describe: () => ({ titulo: "Save relacion", detalle: "", ruta: "/app" }),
  invalidates: () => [relacionesAlumnoGrupoKeys.all],
  send: saveRelacion,
})
