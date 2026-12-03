import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import { HERRAMIENTAS_EXTERNAS_BASE } from "@/features/establishment/institution/api/query/use-herramientas-externas"
import type { ProveedorFormValues } from "@/features/establishment/institution/api/types/herramienta-externa"
import { normalizarDominio } from "@/features/establishment/institution/utils/herramientas-externas"

export interface GuardarProveedorInput {
  /** Presente = modificar el proveedor configurado. */
  configuracionId: number | null
  /** Sin él, el backend usa el único establecimiento que gestiona quien guarda. */
  establecimientoId: number | undefined
  herramientaId: number
  valores: ProveedorFormValues
}

/** Configurar (POST) o modificar (PATCH) el proveedor de una herramienta externa (Regla 118). */
export async function guardarProveedor({
  configuracionId,
  establecimientoId,
  herramientaId,
  valores,
}: GuardarProveedorInput, req?: AxiosRequestConfig): Promise<number> {
  const datos = {
    PROVEEDOR: valores.proveedor.trim(),
    DOMINIOS: valores.dominios.map(normalizarDominio),
    URL_CREAR: valores.urlCrear.trim() || null,
    DECLARACION: valores.declaracion,
  }
  if (configuracionId != null) {
    await evalCol.patchRow(`${HERRAMIENTAS_EXTERNAS_BASE}/${configuracionId}`, datos, req)
    return configuracionId
  }
  const row = await evalCol.postRow<{ id: number }>(HERRAMIENTAS_EXTERNAS_BASE, {
    ESTABLECIMIENTO: establecimientoId ?? null,
    FK_TLV_HERRAMIENTA: herramientaId,
    ...datos,
  }, req)
  return row.id
}

export function useGuardarProveedor({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof guardarProveedorCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarProveedorCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: establishmentKeys.herramientas.all })
      onSuccess?.(...args)
    },
  })
}

/** Quitar: la herramienta pasa a Sin configurar; lo ya asociado se sigue abriendo (Regla 118). */
export function quitarProveedor(configuracionId: number, req?: AxiosRequestConfig) {
  return evalCol.patchRow<{ id: number }>(
    `${HERRAMIENTAS_EXTERNAS_BASE}/${configuracionId}/quitar`,
    {}, req)
}

export function useQuitarProveedor({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof quitarProveedorCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: quitarProveedorCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: establishmentKeys.herramientas.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const guardarProveedorCola = encolable({
  kind: "establecimiento.guardarProveedor",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Guardar proveedor", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.herramientas.all],
  send: guardarProveedor,
})

const quitarProveedorCola = encolable({
  kind: "establecimiento.quitarProveedor",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Quitar proveedor", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.herramientas.all],
  send: quitarProveedor,
})
