import { useMutation, useQueryClient } from "@tanstack/react-query"
import { isOutboxFileRef, resolveUploadFile, writeConfig, type WriteRequest } from "@/lib/offline/outbox/write-request"

import { api } from "@/lib/api-client"
import { subirArchivoActividad } from "@/features/planeador/api/mutations/subir-archivo-actividad"
import type { MutationConfig } from "@/lib/react-query"
import { TIPO_ADAPTACION_OTRO, resolveFormatoAdaptacionId, resolveTipoAdaptacionId } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { Adaptacion } from "@/features/planeador/api/types/actividad"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

export interface UpdateAdaptacionesInput {
  actividadId: number
  adaptaciones: Adaptacion[]
}

/**
 * Reemplazo completo (array vacío las quita todas). `ADAPTACIONES` viaja como string (JSONB del motor);
 * `formatoAdaptacion` como id numérico (el backend castea a BIGINT).
 */
/** El nombre lleva la extensión real: el backend infiere el `Content-Type` por ella, no por el multipart. */
async function subirArchivoAdaptacion(
  actividadId: number,
  archivo: { blobUrl: string; nombre: string },
  req?: WriteRequest,
): Promise<number> {
  const nombre = archivo.nombre || "plantilla"
  const file = await resolveUploadFile(archivo.blobUrl, nombre, req)
  return subirArchivoActividad(actividadId, file, req?.background)
}

export async function updateAdaptacionesActividad(
  { actividadId, adaptaciones }: UpdateAdaptacionesInput,
  req?: WriteRequest,
): Promise<void> {
  const cuerpo = await Promise.all(
    adaptaciones.map(async (adaptacion) => {
      const usaVersionModificada = adaptacion.versionModificada && adaptacion.versionModificada !== "no" ? "S" : "N"
      const [tipoAdaptacion, formatoAdaptacion] = await Promise.all([
        resolveTipoAdaptacionId(adaptacion.tipo),
        usaVersionModificada === "S" ? resolveFormatoAdaptacionId(adaptacion.versionModificada) : undefined,
      ])
      const base = {
        // `pk` de la ya guardada: el PUT guarda por diferencias y da de baja la que no vuelve (un `pk` repetido da 400).
        ...(adaptacion.pk !== undefined ? { pk: adaptacion.pk } : {}),
        tipoAdaptacion,
        // Solo "Otro" lo exige. La clave es `especificacionTipo`: el validador rechaza claves no declaradas.
        ...(adaptacion.tipo === TIPO_ADAPTACION_OTRO ? { especificacionTipo: adaptacion.especificacionTipo } : {}),
        descripcion: adaptacion.descripcion,
        usaVersionModificada,
        // Marcados uno a uno (mínimo 1): el back deriva `aplicaA` (todos marcados = todo el grupo).
        estudiantes: adaptacion.estudiantesIds,
      }
      // Con "N" el backend rechaza formato/archivo/url: hay que omitirlos, no mandar `null`.
      if (usaVersionModificada !== "S") return base

      if (adaptacion.versionModificada === "enlace") {
        return {
          ...base,
          formatoAdaptacion,
          url: adaptacion.versionModificadaRef,
          nombrePlantilla: adaptacion.nombrePlantilla,
        }
      }
      // Biblioteca: recurso ya existente (archivo o URL), no se sube nada; conserva su `nombrePlantilla`.
      if (adaptacion.versionModificada === "biblioteca") {
        const guardados = adaptacion.archivos.flatMap((a) => (a.fkTarchivo !== undefined ? [a.fkTarchivo] : []))
        if (guardados.length > 1) return { ...base, formatoAdaptacion, archivos: guardados }
        if (adaptacion.archivoId !== undefined) {
          return { ...base, formatoAdaptacion, fkTarchivo: adaptacion.archivoId }
        }
        if (adaptacion.versionModificadaRef) {
          return { ...base, formatoAdaptacion, url: adaptacion.versionModificadaRef }
        }
        throw new Error(
          "Elegí una plantilla de la biblioteca institucional para la adaptación marcada como \"Biblioteca\".",
        )
      }
      // Hasta 3. Los ya guardados se reenvían por `fkTarchivo` (el PUT reemplaza todo); los nuevos se suben.
      if (adaptacion.archivos.length === 0) {
        throw new Error("Adjuntá al menos un archivo de plantilla para la adaptación marcada como \"Archivo\".")
      }
      const archivos = await Promise.all(
        adaptacion.archivos.map((archivo) =>
          archivo.fkTarchivo !== undefined
            ? archivo.fkTarchivo
            : isOutboxFileRef(archivo.blobUrl) && req?.files
              ? req.files.memo(archivo.blobUrl, () =>
                  subirArchivoAdaptacion(actividadId, { blobUrl: archivo.blobUrl ?? "", nombre: archivo.nombre }, req),
                )
              : subirArchivoAdaptacion(actividadId, { blobUrl: archivo.blobUrl ?? "", nombre: archivo.nombre }, req),
        ),
      )
      return { ...base, formatoAdaptacion, archivos, nombrePlantilla: adaptacion.nombrePlantilla }
    }),
  )
  await api.put(`/eval-col/planeador/actividades/${actividadId}/adaptaciones`, {
    ADAPTACIONES: JSON.stringify(cuerpo),
  }, writeConfig(req))
  // Vínculo al ajuste del PIAR: por `pk` si la adaptación ya existía; la nueva, por posición (el back las ordena
  // por pk y la lista llega con las guardadas primero). Repetir uno ya ligado no hace nada.
  // Se manda la lista completa de las que el docente tocó: lo que no venga se desliga (`ajuste: null` = ninguno).
  const vinculos = vinculosPiar(adaptaciones)
  if (vinculos.length) {
    await api.post(`/eval-col/planeador/actividades/${actividadId}/piar-vinculos`, { VINCULOS: JSON.stringify(vinculos) }, writeConfig(req))
  }
}

export function vinculosPiar(adaptaciones: Pick<Adaptacion, "pk" | "piarAjusteIds">[]) {
  return adaptaciones.flatMap((a, indice) => {
    if (!a.piarAjusteIds || (a.pk === undefined && a.piarAjusteIds.length === 0)) return []
    const clave = a.pk !== undefined ? { pk: a.pk } : { indice }
    return (a.piarAjusteIds.length ? a.piarAjusteIds : [null]).map((ajuste) => ({ ...clave, ajuste }))
  })
}

interface UseUpdateAdaptacionesActividadOptions {
  mutationConfig?: MutationConfig<typeof updateAdaptacionesActividad>
}

/** Ruta aparte con reemplazo completo; el caller la llama solo si la lista cambió. */
export function useUpdateAdaptacionesActividad({
  mutationConfig,
}: UseUpdateAdaptacionesActividadOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: (input: UpdateAdaptacionesInput) => updateAdaptacionesActividad(input),
    onSuccess: (data, variables, ...rest) => {
      queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.detalle(variables.actividadId) })
      onSuccess?.(data, variables, ...rest)
    },
    ...restConfig,
  })
}
