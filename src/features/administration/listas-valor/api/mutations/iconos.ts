import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"

import { listaValorKeys } from "@/features/administration/listas-valor/api/query-keys"
import type { Icono } from "@/features/administration/listas-valor/api/types/icono"
import type { Resultado } from "@/features/administration/listas-valor/api/types/lista-valor"

interface SaveIconoInput {
  /** Presente = modificar. */
  id?: number
  nombre: string
  /** Archivo SVG o PNG; null al modificar = conserva la imagen. */
  imagen: File | null
  habilitado: boolean
}

// Va por file-service (multipart): guarda el archivo en TARCHIVO y reenvía al
// endpoint con IMAGEN ya convertida en su pk_tarchivo (el back guarda su clave S3
// en VALOR). Modificar es POST porque
// los roles solo tienen POST /files/** (V305).
async function saveIcono({ id, nombre, imagen, habilitado }: SaveIconoInput, req?: AxiosRequestConfig) {
  const ruta = id == null ? "/eval-col/listas-valor/iconos" : `/eval-col/listas-valor/iconos/${id}`
  const body = await postMultipart<{ rows?: Resultado<Icono>[] }>(
    ruta,
    { NOMBRE: nombre, HABILITADO: habilitado },
    { IMAGEN: imagen },
    req,
  )
  const row = body?.rows?.[0]
  if (!row) throw new Error("La respuesta del guardado no trajo datos.")
  return row.resultado
}

async function setEstadoIcono({ id, habilitado }: { id: number; habilitado: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<Icono>>(`/listas-valor/iconos/${id}/estado`, {
    HABILITADO: habilitado,
  }, req)
  return row.resultado
}

// Baja lógica; 409 si alguna valoración lo usa.
function deleteIcono({ id }: { id: number }, req?: AxiosRequestConfig) {
  return evalCol.put(`/listas-valor/iconos/${id}/eliminar`, undefined, req)
}

// ORDEN lleva TODOS los pk en el orden nuevo, como string JSON (mismo contrato que /categorias/:C/orden).
async function ordenarIconos({ orden }: { orden: number[] }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<Icono[]>>("/listas-valor/iconos/orden", {
    ORDEN: JSON.stringify(orden),
  }, req)
  return row.resultado
}

function useIconoMutation<TIn, TOut>(fn: (input: TIn) => Promise<TOut>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listaValorKeys.iconos }),
  })
}

export const useSaveIcono = () => useIconoMutation(saveIconoCola)
export const useEstadoIcono = () => useIconoMutation(setEstadoIconoCola)
export const useDeleteIcono = () => useIconoMutation(deleteIconoCola)

export function useOrdenarIconos() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ordenarIconosCola,
    // Se pinta el orden nuevo sin esperar; si falla, la invalidación lo devuelve.
    onMutate: ({ orden }) => {
      queryClient.setQueryData<Icono[]>(listaValorKeys.iconos, (prev) =>
        prev ? orden.map((pk) => prev.find((i) => i.pkIcono === pk)).filter((i) => i != null) : prev,
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listaValorKeys.iconos }),
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveIconoCola = encolable({
  kind: "listas-valor.saveIcono",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Save icono", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.iconos],
  send: saveIcono,
})

const setEstadoIconoCola = encolable({
  kind: "listas-valor.setEstadoIcono",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Set estado icono", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.iconos],
  send: setEstadoIcono,
})

const deleteIconoCola = encolable({
  kind: "listas-valor.deleteIcono",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Delete icono", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.iconos],
  send: deleteIcono,
})

const ordenarIconosCola = encolable({
  kind: "listas-valor.ordenarIconos",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Ordenar iconos", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.iconos],
  send: ordenarIconos,
})
