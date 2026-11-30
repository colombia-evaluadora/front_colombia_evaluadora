import { useMutation, useQueryClient } from "@tanstack/react-query"

import { postMultipart } from "@/lib/files"
import type { MutationConfig } from "@/lib/react-query"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import { invalidarMatriculas, matriculaKeys } from "@/features/coverage/matricula/api/query-keys"

export interface AddMatriculaDocumentoResult {
  pkTmatriculaArchivo: number
  pkTmatricula: number
  fkTarchivo: number
  tipo: string
  totalOtrosDocumentos: number
}

export function addMatriculaDocumento(
  matriculaId: string,
  archivo: File,
): Promise<AddMatriculaDocumentoResult> {
  return postMultipart(`/eval-col/cobertura-academica/matricula/${matriculaId}/documentos`, {}, {
    ARCHIVO: archivo,
  })
}

export interface AddMatriculaDocumentosInput {
  matriculaId: string
  archivos: File[]
}

export interface AddMatriculaDocumentosResult {
  /** Los que el backend rechazó: el llamador los deja para reintentar. */
  fallidos: File[]
}

/**
 * Fase 2 offline: cada archivo es una op con su blob cifrado en la cola. El POST es multipart (el
 * gateway no le aplica idempotencia): si la respuesta se pierde, el reintento puede dejar el mismo
 * documento dos veces; se borra desde Soportes. Nunca se pierde.
 */
registerOutboxHandler<{ matriculaId: string; archivo: string; nombre: string }>({
  kind: "matricula.documento",
  version: 1,
  entityKey: (p) => `matricula:${p.matriculaId}:documento:${p.nombre}`,
  send: async (p, ctx) => addMatriculaDocumento(p.matriculaId, await ctx.getFile(p.archivo)),
  invalidates: () => [matriculaKeys.all],
  describe: (p) => ({ titulo: "Documento de matrícula", detalle: p.nombre, ruta: "/app/cobertura/matricula" }),
})

// Un archivo por request; devuelve los fallidos e invalida una sola vez al final.
async function addMatriculaDocumentos({
  matriculaId,
  archivos,
}: AddMatriculaDocumentosInput): Promise<AddMatriculaDocumentosResult & { queued?: boolean }> {
  const fallidos: File[] = []
  let queued = false
  for (const archivo of archivos) {
    try {
      const r = await runOrQueue("matricula.documento", { matriculaId, archivo: "doc", nombre: archivo.name }, { files: { doc: archivo } })
      if (r.queued) queued = true
    } catch {
      fallidos.push(archivo)
    }
  }
  return { fallidos, queued }
}

interface UseAddMatriculaDocumentosOptions {
  mutationConfig?: MutationConfig<typeof addMatriculaDocumentos>
}

export function useAddMatriculaDocumentos({ mutationConfig }: UseAddMatriculaDocumentosOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: addMatriculaDocumentos,
    networkMode: "always",
    onSuccess: (...args) => {
      invalidarMatriculas(queryClient)
      onSuccess?.(...args)
    },
    ...restConfig,
  })
}
