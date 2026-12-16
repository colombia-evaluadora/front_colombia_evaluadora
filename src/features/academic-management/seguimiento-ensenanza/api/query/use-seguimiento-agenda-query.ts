import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { queryString } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { seguimientoKeys } from "@/features/academic-management/seguimiento-ensenanza/api/query-keys"
import type {
  AgendaActividadDto,
  AgendaClaseDto,
  AgendaResumenDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

export interface AgendaParams {
  funcionario: number
  desde: string
  hasta: string
  /** Período de evaluación del filtro de la barra. */
  periodo?: number
}

const rutaAgenda = (funcionario: number) => `/seguimiento-ensenanza/docentes/${funcionario}/agenda`
const rango = ({ desde, hasta, periodo }: AgendaParams) =>
  queryString({ FECHA_DESDE: desde, FECHA_HASTA: hasta, PERIODO: periodo })

/** `GET /seguimiento-ensenanza/docentes/:ID/agenda` (V843): actividades del docente que se solapan con el rango. */
export function useSeguimientoAgendaActividadesQuery(params: AgendaParams) {
  return useQuery({
    queryKey: seguimientoKeys.agenda(params),
    queryFn: () => evalCol.getRows<AgendaActividadDto>(`${rutaAgenda(params.funcionario)}${rango(params)}`),
    placeholderData: (prev) => prev,
  })
}

/** `.../agenda/clases`: sesiones del horario del docente y días inhábiles del rango. */
export function useSeguimientoAgendaClasesQuery(params: AgendaParams) {
  return useQuery({
    queryKey: seguimientoKeys.agendaClases(params),
    queryFn: () => evalCol.getRows<AgendaClaseDto>(`${rutaAgenda(params.funcionario)}/clases${rango(params)}`),
    placeholderData: (prev) => prev,
  })
}

/** `.../agenda/resumen`: los cinco contadores de las tarjetas. */
export function useSeguimientoAgendaResumenQuery(params: AgendaParams) {
  return useQuery({
    queryKey: seguimientoKeys.agendaResumen(params),
    queryFn: async () => (await evalCol.getRows<AgendaResumenDto>(`${rutaAgenda(params.funcionario)}/resumen${rango(params)}`))[0],
    placeholderData: (prev) => prev,
  })
}
