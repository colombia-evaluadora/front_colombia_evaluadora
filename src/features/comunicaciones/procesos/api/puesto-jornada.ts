import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { procesosKeys } from "@/features/comunicaciones/procesos/api/procesos"
import type { EstadoPuesto } from "@/features/comunicaciones/procesos/api/procesos"

/**
 * Jornada de votación en puesto, lado del jurado (M.4.PUE.3). Solo los jurados del puesto la ven y la
 * atienden: el servidor (comms-service, `fn_proceso_assert_jurado`) lo valida en cada llamada, junto con
 * el horario del puesto en hora de Colombia, el estado de la votación y la Regla 2 entre canales.
 */
const BASE = "/comunicaciones/procesos/puestos"

/** PENDIENTE: código generado y aún sin canjear en el equipo. */
export type EstadoEquipo = "PENDIENTE" | "LIBRE" | "HABILITADO" | "EN_USO" | "RETIRADO"

export interface EquipoPuesto {
  id: number
  numero: number
  estado: EstadoEquipo
  /** Tiene una habilitación vigente (sin decir de quién). */
  conElectorSinVotar: boolean
}

/** Vista del jurado. `fecha` `yyyy-MM-dd`, `abre`/`cierra` `HH:mm` en hora local. */
export interface PuestoJornada {
  id: number
  nombre: string
  lugar: string
  fecha: string
  abre: string
  cierra: string
  estado: EstadoPuesto
  eleccion: number
  eleccionNombre: string
  procesoNombre: string
  votacionAbierta: boolean
  enHorario: boolean
  puedeAbrir: boolean
  puedeCerrar: boolean
  equipos: EquipoPuesto[]
  /** Censo de la elección. */
  habilitadosEleccion: number
  /** Participaciones registradas en este puesto (nunca votos por candidato). */
  votosPuesto: number
}

/** Puesto donde la persona es jurado (pestaña Mis procesos). */
export interface PuestoJurado {
  id: number
  nombre: string
  lugar: string
  fecha: string
  abre: string
  cierra: string
  estado: EstadoPuesto
  eleccion: number
  eleccionNombre: string
  proceso: number
  procesoNombre: string
}

export type EstadoElector = "HABILITADO_SIN_VOTAR" | "YA_VOTO" | "NO_EN_PADRON"

/** Resultado de buscar un documento en el censo: sin más datos personales que estos. */
export interface ElectorPuesto {
  estado: EstadoElector
  id: number | null
  nombre: string | null
  curso: string | null
  tipoDocumento: string | null
  documento: string | null
  /** ISO, solo con YA_VOTO. */
  votoEn: string | null
  canalVoto: "EN_LINEA" | "EN_PUESTO" | null
  equipoHabilitado: number | null
}

export interface CodigoEquipo {
  equipo: number
  numero: number
  /** Formato `K7M4-9QTR`, un solo uso. */
  codigo: string
  expiraEn: string
}

export type TipoIncidencia = "NO_EN_PADRON" | "SIN_DOCUMENTO"

export interface IncidenciaPuesto {
  id: number
  tipo: TipoIncidencia
  documento: string | null
  texto: string
  jurado: string
  creadaEn: string
}

/** Cada cuánto se refresca la vista del jurado: los equipos cambian solos al votar. */
export const REFRESCO_JORNADA_MS = 5000

export const fetchPuestoJornada = async (id: number) => (await evalCol.getRows<PuestoJornada>(`${BASE}/${id}/jornada`))[0] ?? null

export function usePuestoJornadaQuery(id: number) {
  return useQuery({
    queryKey: procesosKeys.puestoJornada(id),
    queryFn: () => fetchPuestoJornada(id),
    refetchInterval: REFRESCO_JORNADA_MS,
    enabled: Number.isFinite(id),
  })
}

export function useMisPuestosQuery() {
  return useQuery({ queryKey: procesosKeys.misPuestos(), queryFn: () => evalCol.getRows<PuestoJurado>(`${BASE}/mios`) })
}

/** Incidencias del puesto (Administrador del proceso). */
export function useIncidenciasPuestoQuery(id: number, enabled: boolean) {
  return useQuery({
    queryKey: procesosKeys.puestoIncidencias(id),
    queryFn: () => evalCol.getRows<IncidenciaPuesto>(`${BASE}/${id}/incidencias`),
    enabled,
  })
}

/** Búsqueda bajo demanda (botón Buscar): por eso es mutación y no query. */
export function useBuscarElector(puesto: number) {
  return useMutation({
    mutationFn: async (documento: string) =>
      (await evalCol.getRows<ElectorPuesto>(`${BASE}/${puesto}/elector?documento=${encodeURIComponent(documento)}`))[0],
  })
}

/** Toda escritura devuelve la jornada actualizada: se pone en caché y se invalida lo del puesto. */
function useEscrituraJornada<V>(puesto: number, llamar: (v: V) => Promise<{ rows: PuestoJornada[] }>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: llamar,
    onSuccess: (r) => {
      if (r?.rows?.[0]) queryClient.setQueryData(procesosKeys.puestoJornada(puesto), r.rows[0])
      void queryClient.invalidateQueries({ queryKey: procesosKeys.puesto(puesto) })
      void queryClient.invalidateQueries({ queryKey: procesosKeys.misPuestos() })
    },
  })
}

export const useAbrirPuesto = (puesto: number) =>
  useEscrituraJornada<void>(puesto, () => api.post(`/eval-col${BASE}/${puesto}/abrir`, {}))

export const useCerrarPuesto = (puesto: number) =>
  useEscrituraJornada<void>(puesto, () => api.post(`/eval-col${BASE}/${puesto}/cerrar`, {}))

export const useHabilitarEquipo = (puesto: number) =>
  useEscrituraJornada<{ equipo: number; elector: number }>(puesto, ({ equipo, elector }) =>
    api.post(`/eval-col${BASE}/${puesto}/habilitar`, { EQUIPO: equipo, ELECTOR: elector }),
  )

export const useCancelarHabilitacion = (puesto: number) =>
  useEscrituraJornada<number>(puesto, (equipo) => api.patch(`/eval-col${BASE}/${puesto}/equipos/${equipo}/cancelar`, {}))

export const useRetirarEquipo = (puesto: number) =>
  useEscrituraJornada<number>(puesto, (equipo) => api.patch(`/eval-col${BASE}/${puesto}/equipos/${equipo}/retirar`, {}))

/** Código de activación; con `equipo`, «Generar otro código» para ese equipo (invalida el anterior). */
export function useCodigoEquipo(puesto: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (equipo: number | null) =>
      (await api.post<{ rows: CodigoEquipo[] }>(`/eval-col${BASE}/${puesto}/equipos/codigo`, equipo ? { EQUIPO: equipo } : {}))
        .rows[0],
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: procesosKeys.puesto(puesto) }),
  })
}

export function useRegistrarIncidencia(puesto: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { tipo: TipoIncidencia; documento: string; texto: string }) =>
      api.post(`/eval-col${BASE}/${puesto}/incidencias`, { TIPO: v.tipo, DOCUMENTO: v.documento, TEXTO: v.texto }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: procesosKeys.puesto(puesto) }),
  })
}
