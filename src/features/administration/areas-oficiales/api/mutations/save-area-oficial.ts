import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarAreasOficiales } from "@/features/administration/areas-oficiales/api/mutations/invalidar-areas-oficiales"
import type {
  AreaOficial,
  Resultado,
} from "@/features/administration/areas-oficiales/api/types/area-oficial"

interface SaveAreaOficialVariables {
  /** Presente = modificar. */
  id?: number
  nombre: string
  /** pks de `TNIVEL_ENSENANZA`; el PUT los reemplaza todos. */
  niveles: number[]
}

// 409 (23505) si el nombre ya existe; 400 (22023) nombre o niveles inválidos.
// Modificar no toca las asociaciones existentes (Planes de Estudio, Referentes).
async function saveAreaOficial({ id, nombre, niveles }: SaveAreaOficialVariables, req?: AxiosRequestConfig) {
  const body = { NOMBRE: nombre, NIVELES: niveles }
  const row =
    id == null
      ? await evalCol.postRow<Resultado<AreaOficial>>("/areas-oficiales", body, req)
      : await evalCol.putRow<Resultado<AreaOficial>>(`/areas-oficiales/${id}`, body, req)
  return row.resultado
}

export function useSaveAreaOficial({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof saveAreaOficialCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: saveAreaOficialCola,
    ...rest,
    onSuccess: (...args) => {
      invalidarAreasOficiales(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveAreaOficialCola = encolable({
  kind: "areas-oficiales.saveAreaOficial",
  entityKey: porId("areas-oficiales"),
  describe: () => ({ titulo: "Save area oficial", detalle: "", ruta: "/app" }),
  invalidates: () => [["academic-periods"]],
  send: saveAreaOficial,
})
