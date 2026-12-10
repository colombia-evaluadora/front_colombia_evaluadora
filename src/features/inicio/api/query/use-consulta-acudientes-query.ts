import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO } from "@/features/inicio/api/query/use-inicio-query"

/** Situación de la consulta en las últimas cuatro semanas: 3 o 4, 1 o 2, o ninguna. */
export type SituacionConsulta = "3_4" | "1_2" | "SIN"

export const SITUACION_CONSULTA: Record<SituacionConsulta, string> = {
  "3_4": "3 o 4 semanas",
  "1_2": "1 o 2 semanas",
  SIN: "Sin consultas",
}

interface ConsultaAcudienteRow {
  estudiante: string
  acudiente: string
  semanas: number
  ultima_consulta: string | null
  situacion: SituacionConsulta
}

interface ConsultaAcudientesRow {
  grupo: string
  filas: ConsultaAcudienteRow[]
}

export interface ConsultaAcudiente {
  estudiante: string
  acudiente: string
  semanas: number
  ultimaConsulta: string | null
  situacion: SituacionConsulta
}

export interface ConsultaAcudientes {
  grupo: string
  filas: ConsultaAcudiente[]
}

const toConsulta = (r: ConsultaAcudientesRow): ConsultaAcudientes => ({
  grupo: r.grupo,
  filas: r.filas.map((f) => ({
    estudiante: f.estudiante,
    acudiente: f.acudiente,
    semanas: f.semanas,
    ultimaConsulta: f.ultima_consulta,
    situacion: f.situacion,
  })),
})

export const fetchConsultaAcudientes = () =>
  evalCol.getRows<ConsultaAcudientesRow>(`${BASE_INICIO}/consulta-acudientes`).then((r) => {
    const row = r[0]
    if (!row) throw new Error("consulta-acudientes: respuesta sin filas")
    return toConsulta(row)
  })

/**
 * `GET /inicio/consulta-acudientes` (H.1.RGR.1b): una fila por estudiante y acudiente del grupo del Responsable de
 * grupo, con las semanas con consulta efectiva en las últimas cuatro. Solo lo ve el Responsable de grupo.
 */
export function useConsultaAcudientesQuery() {
  return useQuery({ queryKey: [...inicioKeys.all, "consulta-acudientes"], queryFn: fetchConsultaAcudientes })
}
