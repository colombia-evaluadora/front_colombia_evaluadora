import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { descartarEtiquetaDeAuditoria } from "@/features/configuracion-reportes/api/etiqueta-auditoria"
import { subirImagenPlantilla } from "@/features/configuracion-reportes/api/mutations/plantillas"
import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { MODELOS_URL } from "@/features/configuracion-reportes/api/query/use-modelos-graficos-query"
import { toModelo, type ModeloRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { EstadoModelo } from "@/features/configuracion-reportes/api/types-plantillas"

export interface GuardarModeloVars {
  /** null = modelo nuevo; su documento solo se elige al crearlo. */
  id: number | null
  documentoId?: number
  /** Al modificar, lo que no llega se conserva. */
  nombre?: string
  diseno?: File | null
  predeterminado?: boolean
  estado?: EstadoModelo
}

/** Sube el diseño si hay uno nuevo (paso 1) y guarda el modelo con `POST` o `PUT /configuracion-reportes/modelos-graficos[/:ID]`. */
export async function guardarModelo({ id, documentoId, nombre, diseno, predeterminado, estado }: GuardarModeloVars) {
  const archivo = diseno ? (await subirImagenPlantilla(diseno)).id : undefined
  const body = {
    ...(id == null ? { DOCUMENTO: documentoId } : {}),
    ...(nombre != null ? { NOMBRE: nombre.trim() } : {}),
    ...(archivo != null ? { ARCHIVO: archivo } : {}),
    ...(predeterminado != null ? { PREDETERMINADO: predeterminado } : {}),
    ...(estado != null ? { ESTADO: estado } : {}),
  }
  const fila = id == null ? await evalCol.postRow<ModeloRow>(MODELOS_URL, body) : await evalCol.putRow<ModeloRow>(`${MODELOS_URL}/${id}`, body)
  return toModelo(fila)
}

export function useGuardarModelo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardarModelo,
    onSuccess: () => {
      descartarEtiquetaDeAuditoria()
      void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.all })
    },
  })
}

/** `PATCH /configuracion-reportes/modelos-graficos/:ID/eliminar`: solo si ningún establecimiento lo usa. */
export function useEliminarModelo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<{ pk: number | string }>(`${MODELOS_URL}/${id}/eliminar`),
    onSuccess: () => {
      descartarEtiquetaDeAuditoria()
      void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.modelosGraficos.all })
    },
  })
}
