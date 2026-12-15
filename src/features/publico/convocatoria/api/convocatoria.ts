import { queryOptions } from "@tanstack/react-query"

import { api, isNotFoundError } from "@/lib/api-client"

export const convocatoriaKeys = {
  all: ["publico", "convocatoria"] as const,
  detalle: (procesoId: string) => ["publico", "convocatoria", procesoId] as const,
}

export type EstadoConvocatoria = "ABIERTA" | "EN_ESCRUTINIO" | "PROVISIONALES" | "DEFINITIVOS" | "SUSPENDIDA" | "ANULADA"
export type EstadoEtapa = "FINALIZADA" | "EN_CURSO" | "PROXIMA"
export type MetodoConvocatoria = "VOTACION" | "SELECCION_MOTIVADA" | "VALORACION_COMITE"

/** `desde` y `hasta`: yyyy-MM-dd, o yyyy-MM-ddTHH:mm (hora de Colombia) en la votación. */
export interface EtapaConvocatoria {
  etapa: string
  desde: string
  hasta: string | null
  estado: EstadoEtapa
}

export interface CandidaturaPublica {
  nombre: string
  propuesta: string | null
  fotoUrl: string | null
}

export interface VotosCandidatura {
  nombre: string
  votos: number
  porcentaje: number
}

export interface ConteoPublico {
  habilitados: number
  votosAceptados: number
  participacion: number
  abstencion: number
  porCandidatura: VotosCandidatura[]
  enBlanco: VotosCandidatura
}

/** `conteo` es null cuando la elección no se decide por votación. */
export interface ResultadosPublicos {
  conteo: ConteoPublico | null
  acta: { version: number; definitiva: boolean; url: string }
  reclamacionesHasta: string | null
  elegidos: { nombre: string; cargo: "TITULAR" | "SUPLENTE" }[]
}

/** Una elección convocada; un proceso puede tener varias. */
export interface ConvocatoriaPublica {
  eleccion: number
  proceso: string
  nombre: string
  establecimiento: string | null
  metodo: MetodoConvocatoria
  estado: EstadoConvocatoria
  reglamentoUrl: string | null
  calendario: { version: number; cambio: string | null; etapas: EtapaConvocatoria[] }
  candidaturas: CandidaturaPublica[]
  resultados: ResultadosPublicos | null
  puedeVotar: boolean
  puedeReclamar: boolean
}

export const convocatoriaQueryOptions = (procesoId: string) =>
  queryOptions({
    queryKey: convocatoriaKeys.detalle(procesoId),
    queryFn: async (): Promise<ConvocatoriaPublica[]> => {
      // El servicio recibe un número: otra cosa en la URL es un proceso que no existe.
      if (!/^\d{1,18}$/.test(procesoId)) return []
      try {
        return (await api.get<{ rows: ConvocatoriaPublica[] }>(`/comms/convocatorias/${procesoId}`)).rows ?? []
      } catch (error) {
        if (isNotFoundError(error)) return []
        throw error
      }
    },
    retry: false,
  })
