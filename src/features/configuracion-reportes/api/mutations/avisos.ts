import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { descartarEtiquetaDeAuditoria } from "@/features/configuracion-reportes/api/etiqueta-auditoria"
import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { avisoUrl } from "@/features/configuracion-reportes/api/query/use-avisos-query"
import { toAviso, type AvisoRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { AvisoCorreo, ContenidoAviso } from "@/features/configuracion-reportes/api/types-plantillas"

function alCambiarAviso(queryClient: QueryClient, aviso: AvisoCorreo) {
  descartarEtiquetaDeAuditoria()
  queryClient.setQueryData(configuracionReportesKeys.avisos.detalle(aviso.id), aviso)
  void queryClient.invalidateQueries({ queryKey: [...configuracionReportesKeys.avisos.all, "lista"] })
}

/** `PUT /configuracion-reportes/avisos-correo/:ID` (R.2.AVI.2): asunto y texto del aviso. */
export function useGuardarAviso() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, asunto, texto }: ContenidoAviso & { id: number }) =>
      evalCol.putRow<AvisoRow>(avisoUrl(id), { ASUNTO: asunto.trim(), TEXTO: texto }).then(toAviso),
    onSuccess: (aviso) => alCambiarAviso(queryClient, aviso),
  })
}

/** `POST /configuracion-reportes/avisos-correo/:ID/restablecer`: vuelve al asunto y el texto originales del diseño. */
export function useRestablecerAviso() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.postRow<AvisoRow>(`${avisoUrl(id)}/restablecer`, {}).then(toAviso),
    onSuccess: (aviso) => alCambiarAviso(queryClient, aviso),
  })
}
