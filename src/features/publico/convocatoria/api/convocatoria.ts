import { queryOptions } from "@tanstack/react-query"

import { api } from "@/lib/api-client"

export const convocatoriaKeys = {
  all: ["publico", "convocatoria"] as const,
  detalle: (procesoId: string) => ["publico", "convocatoria", procesoId] as const,
}

export type EstadoConvocatoria = "ABIERTA" | "PROVISIONALES" | "DEFINITIVOS"
export type EstadoEtapa = "FINALIZADA" | "EN_CURSO" | "PROXIMA"

export interface EtapaConvocatoria {
  etapa: string
  fecha: string
  estado: EstadoEtapa
}

export interface CandidaturaPublica {
  nombre: string
  propuesta: string
  fotoUrl: string | null
}

export interface VotosCandidatura {
  nombre: string
  votos: number
  porcentaje: number
}

export interface ResultadosPublicos {
  habilitados: number
  votosAceptados: number
  participacion: number
  abstencion: number
  porCandidatura: VotosCandidatura[]
  enBlanco: { votos: number; porcentaje: number }
  acta: { nombre: string; version: number; url: string }
  reclamacionesHasta: string | null
  elegidos?: { nombre: string; cargo: "TITULAR" | "SUPLENTE" }[]
}

export interface ConvocatoriaPublica {
  nombre: string
  establecimiento: string
  modalidad: string
  estado: EstadoConvocatoria
  reglamentoUrl: string | null
  calendario: { version: number; cambio: string | null; etapas: EtapaConvocatoria[] }
  candidaturas: CandidaturaPublica[]
  resultados: ResultadosPublicos | null
}

/** Acepta el objeto suelto o `{rows:[obj]}`; `null` si el proceso no existe o no está publicado. */
export function parseConvocatoria(body: unknown): ConvocatoriaPublica | null {
  const rows = (body as { rows?: unknown[] } | null)?.rows
  const objeto = Array.isArray(rows) ? rows[0] : body
  return objeto && typeof objeto === "object" && "nombre" in objeto ? (objeto as ConvocatoriaPublica) : null
}

export const convocatoriaQueryOptions = (procesoId: string) =>
  queryOptions({
    queryKey: convocatoriaKeys.detalle(procesoId),
    queryFn: async () =>
      parseConvocatoria(await api.get<unknown>(`/eval-col/comunicaciones/procesos/publico/${encodeURIComponent(procesoId)}`)),
    retry: false,
  })
