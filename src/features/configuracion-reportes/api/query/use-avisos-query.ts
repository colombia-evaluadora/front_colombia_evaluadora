import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import { toAviso, toAvisosQuery, type AvisoRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { AvisosParams, ContenidoAviso } from "@/features/configuracion-reportes/api/types-plantillas"

export const avisoUrl = (id: number) => `${BASE_CONFIGURACION_REPORTES}/avisos-correo/${id}`

/** `GET /configuracion-reportes/avisos-correo` (R.2.AVI.1): los ocho avisos de la Evaluación del Desempeño, sin paginar. */
export function useAvisosQuery(params: AvisosParams, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.avisos.lista(params),
    queryFn: () => evalCol.getRows<AvisoRow>(`${BASE_CONFIGURACION_REPORTES}/avisos-correo?${toAvisosQuery(params)}`).then((rows) => rows.map(toAviso)),
    placeholderData: (prev) => prev,
    enabled,
  })
}

/** `GET /configuracion-reportes/avisos-correo/:ID` (R.2.AVI.2): un aviso con los campos que admite. */
export function useAvisoQuery(id: number) {
  return useQuery({
    queryKey: configuracionReportesKeys.avisos.detalle(id),
    queryFn: () => evalCol.getRow<AvisoRow>(avisoUrl(id)).then(toAviso),
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
}

/** `POST /configuracion-reportes/avisos-correo/:ID/vista-previa`: con datos de ejemplo; con `contenido`, lo que aún no se guarda. */
export function useAvisoVistaPreviaQuery(id: number, contenido: ContenidoAviso | null) {
  return useQuery({
    queryKey: configuracionReportesKeys.avisos.vistaPrevia(id, contenido),
    queryFn: async () => {
      const [fila] = await evalCol.postRows<ContenidoAviso>(
        `${avisoUrl(id)}/vista-previa`,
        contenido ? { ASUNTO: contenido.asunto, TEXTO: contenido.texto } : {},
      )
      if (!fila) throw new Error("El aviso no tiene vista previa.")
      return fila
    },
    staleTime: 0,
    gcTime: 0,
  })
}
