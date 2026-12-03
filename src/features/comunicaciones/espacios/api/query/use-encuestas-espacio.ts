import { useMutation, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { useInvalidarEspacio } from "@/features/comunicaciones/espacios/api/mutations/use-acciones-espacio"
import { espaciosKeys, SONDEO_ESPACIO_MS } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"

/** Encuesta del espacio: su conversación (para `/conversaciones/{id}/encuesta`) y el equipo (null = todo). */
export interface EncuestaEspacio {
  conversacionId: number
  equipoId: number | null
}

export interface NuevaEncuestaEspacio {
  pregunta: string
  opciones: string[]
  tipo: "UNICA" | "MULTIPLE"
  /** ISO. */
  fechaCierre: string
  equipo: number | null
  resumen: "PUBLICOS" | "AL_CIERRE"
}

const base = (id: number) => `/comunicaciones/espacios/${id}/encuestas`

/** Encuestas del espacio que la persona responde o administra (M.3.HER.2), la más reciente primero. */
export function useEncuestasEspacioQuery(id: number) {
  return useQuery({
    queryKey: [...espaciosKeys.espacio(id), "encuestas"] as const,
    queryFn: () => evalCol.getRows<EncuestaEspacio>(base(id)),
    refetchInterval: SONDEO_ESPACIO_MS,
  })
}

export function useCrearEncuestaEspacio(id: number) {
  const invalidar = useInvalidarEspacio(id)
  return useMutation({
    mutationFn: (e: NuevaEncuestaEspacio) =>
      evalCol.postRow<EncuestaEspacio>(base(id), {
        PREGUNTA: e.pregunta,
        OPCIONES: e.opciones,
        TIPO: e.tipo,
        FECHA_CIERRE: e.fechaCierre,
        FK_EQUIPO: e.equipo,
        RESUMEN: e.resumen,
      }),
    onSuccess: () => invalidar(),
  })
}
