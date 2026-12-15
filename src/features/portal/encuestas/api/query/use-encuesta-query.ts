import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { encuestasPortalKeys } from "@/features/portal/encuestas/api/query-keys"
import type { EncuestaPortal } from "@/features/portal/encuestas/api/types"

export const ENCUESTAS_PORTAL_BASE = "/portal/encuestas"

/** Categoría de `TLISTA_VALOR` con Siempre, Casi siempre, A veces y Nunca. */
export const LISTA_RESPUESTA_ENCUESTA = "RESPUESTA_ENCUESTA"

interface EncuestaRow {
  pk_encuesta: number
  titulo: string
  cierra: string
  abierta: boolean
  ya_respondio: boolean
  afirmaciones: { id: number; texto: string }[] | null
}

export const toEncuesta = (r: EncuestaRow): EncuestaPortal => ({
  id: r.pk_encuesta,
  titulo: r.titulo,
  cierra: r.cierra,
  abierta: r.abierta,
  yaRespondio: r.ya_respondio,
  afirmaciones: r.afirmaciones ?? [],
})

/** `GET /portal/encuestas/:ID?MATRICULA=`: la encuesta para el estudiante elegido en la cabecera (404 si no le aplica). */
export function useEncuestaQuery(encuestaId: number, matriculaId: number | null) {
  return useQuery({
    queryKey: encuestasPortalKeys.detalle(encuestaId, matriculaId ?? "none"),
    queryFn: async () => {
      const [row] = await evalCol.getRows<EncuestaRow>(
        `${ENCUESTAS_PORTAL_BASE}/${encuestaId}?MATRICULA=${matriculaId}`,
      )
      return row ? toEncuesta(row) : null
    },
    enabled: matriculaId != null,
  })
}
