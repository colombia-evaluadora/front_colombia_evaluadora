import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"

import { descartarEtiquetaDeAuditoria } from "@/features/configuracion-reportes/api/etiqueta-auditoria"
import { aJsonb } from "@/features/configuracion-reportes/api/jsonb"
import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { PLANTILLAS_URL } from "@/features/configuracion-reportes/api/query/use-plantillas-query"
import { toPlantillaBody, toPlantillaDetalle, type PlantillaDetalleRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { BorradorPlantilla, EstadoPlantilla } from "@/features/configuracion-reportes/api/types-plantillas"

export interface GuardarPlantillaVars {
  /** null = documento nuevo. */
  id: number | null
  creado: boolean
  inicial: BorradorPlantilla
  actual: BorradorPlantilla
  /** Acepta descartar los ajustes de los niveles que se apagan. */
  confirmar: boolean
}

/** `POST` o `PUT /configuracion-reportes/plantillas-base[/:ID]`: guarda lo que cambió en una transacción y devuelve el detalle. */
export async function guardarPlantilla({ id, creado, inicial, actual, confirmar }: GuardarPlantillaVars) {
  const body = toPlantillaBody({ nuevo: id == null, creado, confirmar }, inicial, actual)
  const fila =
    id == null ? await evalCol.postRow<PlantillaDetalleRow>(PLANTILLAS_URL, body) : await evalCol.putRow<PlantillaDetalleRow>(`${PLANTILLAS_URL}/${id}`, body)
  return toPlantillaDetalle(fila)
}

export function useGuardarPlantilla() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardarPlantilla,
    onSuccess: (detalle, { id }) => {
      descartarEtiquetaDeAuditoria()
      if (id != null) queryClient.setQueryData(configuracionReportesKeys.plantillas.detalle(id), detalle)
      // Apagar un nivel descarta ajustes y un creado Activo se ofrece en su vista: cambian también Documentos y los generables.
      void queryClient.invalidateQueries({
        queryKey: configuracionReportesKeys.all,
        predicate: (q) => q.queryKey[1] !== "plantillas-base" || q.queryKey[2] !== "detalle",
      })
    },
  })
}

export const cambiarEstadoPlantilla = ({ id, estado }: { id: number; estado: EstadoPlantilla }) =>
  evalCol.putRow<PlantillaDetalleRow>(`${PLANTILLAS_URL}/${id}`, { GENERAL: aJsonb({ ESTADO: estado }) }).then(toPlantillaDetalle)

/** Activar o Inactivar desde el listado (R.2.CRE.1): el mismo `PUT` con solo el estado. */
export function useCambiarEstadoPlantilla() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiarEstadoPlantilla,
    onSuccess: () => {
      descartarEtiquetaDeAuditoria()
      void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.all })
    },
  })
}

/** `PATCH /configuracion-reportes/plantillas-base/:ID/eliminar`: solo un documento creado que nunca se generó. */
export function useEliminarPlantilla() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<{ pk: number | string }>(`${PLANTILLAS_URL}/${id}/eliminar`),
    onSuccess: () => {
      descartarEtiquetaDeAuditoria()
      void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.all })
    },
  })
}

/**
 * Paso 1 de la marca de agua de la base y del diseño de un modelo: multipart por file-service (campo `ARCHIVO`, PNG de hasta
 * 2 MB). Devuelve el `pk_tarchivo` que luego referencia el guardado.
 */
export async function subirImagenPlantilla(archivo: File): Promise<{ id: number; nombre: string }> {
  type Fila = { pk_tarchivo: number | string }
  const raw = await postMultipart<{ rows: Fila[] } | Fila>(`/eval-col${PLANTILLAS_URL}/imagen`, {}, { ARCHIVO: archivo })
  const fila = "rows" in raw ? raw.rows[0] : raw
  return { id: Number(fila.pk_tarchivo), nombre: archivo.name }
}

export const useSubirImagenPlantilla = () => useMutation({ mutationFn: subirImagenPlantilla })
