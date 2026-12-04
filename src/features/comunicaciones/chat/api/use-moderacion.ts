import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import { chatKeys } from "@/features/comunicaciones/chat/api/query-keys"
import type { Mensaje } from "@/features/comunicaciones/chat/api/types"

export interface ReporteConversacion {
  id: number
  conversacionId: number
  conversacion: string
  reportanteId: number
  reportante: string
  motivo: string
  estado: "PENDIENTE" | "REVISADO"
  fecha: string
  // Bandeja del Supervisor de sede (M.2.BAN.2a, SSO #1138): la conversación reportada aparece en su
  // bandeja de Mensajería interna sin hacerlo participante. Opcionales: un backend anterior no los manda.
  ultimoMensajeAutor?: string | null
  ultimoMensajeEn?: string | null
  noLeido?: boolean
  // "Eliminar de mi bandeja": solo para él; el reporte sigue en Moderación › Reportes.
  oculto?: boolean
}

export interface SedeSuspension {
  id: number
  nombre: string
}

/**
 * Suspensión vigente (Comunicaciones 4.7). `todasLasSedes`: anterior a 4.7, sin sedes. `puedeLevantar`:
 * la directa solo el Administrador; la de un reporte, quien la aplicó, quien ve el reporte o el Administrador.
 */
export interface SuspensionMensajeria {
  id: number
  usuarioId: number
  usuario: string
  motivo: string
  fecha: string
  venceEn: string | null
  sedes?: SedeSuspension[]
  todasLasSedes?: boolean
  suspendidoPor?: string | null
  origen?: "DIRECTA" | "REPORTE"
  reporteId?: number | null
  puedeLevantar?: boolean
}

/** Participante de la conversación reportada; `suspendido`: ya suspendido desde este reporte. */
export interface ParticipanteReportado {
  id: number
  nombre: string
  suspendido: boolean
  /** Perfil de mensajería (DOCENTE, ESTUDIANTE, ACUDIENTE…); null con un backend anterior. */
  perfil?: string | null
  /** Es quien hizo el reporte. */
  reporto?: boolean
}

/** La suspensión propia, para el aviso fijo: sin motivo ni quién la aplicó. */
export interface MiSuspension {
  vigente: boolean
  todasLasSedes: boolean
  sedes: string[]
  bloqueadoEnConversacion: boolean | null
}

export interface ConfiguracionMensajeria {
  horaInicio: string | null
  horaFin: string | null
  incluyeSabado: boolean
  // SSO #1006: estudiantes menores pueden iniciar conversaciones (off por defecto).
  permitirMenoresIniciar?: boolean | null
}

const keys = {
  all: [...chatKeys.all, "moderacion"] as const,
  reportes: [...chatKeys.all, "moderacion", "reportes"] as const,
  mensajes: (id: number) => [...chatKeys.all, "moderacion", "reportes", id, "mensajes"] as const,
  suspensiones: [...chatKeys.all, "moderacion", "suspensiones"] as const,
  participantes: (id: number) => [...chatKeys.all, "moderacion", "reportes", id, "participantes"] as const,
  sedesPersona: (id: number) => [...chatKeys.all, "moderacion", "personas", id, "sedes"] as const,
  miSuspension: (conversacion: number | "ninguna") =>
    [...chatKeys.all, "moderacion", "mi-suspension", conversacion] as const,
  configuracion: [...chatKeys.all, "moderacion", "configuracion"] as const,
}

// Fase 2 offline: reportar una conversación, marcar un reporte como revisado y la configuración de
// mensajería se encolan sin red. Suspender y levantar suspensiones siguen necesitando conexión:
// el moderador decide sobre el estado vivo del usuario y la respuesta llega a la otra persona ya.
const RUTA_CHAT = "/app/comunicaciones/chat"
const reportarCola = encolable({
  kind: "moderacion.reportar",
  entityKey: (p: { conversacionId: number; motivo: string }) => `moderacion-reporte:${p.conversacionId}`,
  describe: () => ({ titulo: "Reportar conversación", detalle: "", ruta: RUTA_CHAT }),
  invalidates: () => [],
  send: ({ conversacionId, motivo }: { conversacionId: number; motivo: string }, req?: AxiosRequestConfig) =>
    evalCol.postRow(`/comunicaciones/conversaciones/${conversacionId}/reportar`, { MOTIVO: motivo }, req),
})

const revisarCola = encolable({
  kind: "moderacion.revisar",
  entityKey: (id: number) => `moderacion-revisar:${id}`,
  describe: () => ({ titulo: "Marcar reporte como revisado", detalle: "", ruta: RUTA_CHAT }),
  invalidates: () => [keys.reportes],
  send: (id: number, req?: AxiosRequestConfig) => evalCol.patchRow(`/comunicaciones/moderacion/reportes/${id}/revisar`, undefined, req),
})

type ConfigInput = { horaInicio: string; horaFin: string; incluyeSabado: boolean; permitirMenoresIniciar: boolean }
const configuracionCola = encolable({
  kind: "moderacion.configuracion",
  entityKey: () => "moderacion-configuracion",
  coalesce: (_prev, next) => next,
  describe: () => ({ titulo: "Configuración de mensajería", detalle: "", ruta: RUTA_CHAT }),
  invalidates: () => [keys.configuracion, chatKeys.politica],
  send: (c: ConfigInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ConfiguracionMensajeria>(
      "/comunicaciones/moderacion/configuracion",
      {
        // "" en ambas = sin horario (SSO #1006).
        HORA_INICIO: c.horaInicio,
        HORA_FIN: c.horaFin,
        INCLUYE_SABADO: c.incluyeSabado ? "S" : "N",
        PERMITIR_MENORES_INICIAR: c.permitirMenoresIniciar ? "S" : "N",
      },
      req,
    ),
})

export function useReportarConversacion() {
  return useMutation({ mutationFn: reportarCola })
}

export function useReportesQuery(enabled: boolean) {
  return useQuery({
    queryKey: keys.reportes,
    queryFn: () => evalCol.getRows<ReporteConversacion>("/comunicaciones/moderacion/reportes"),
    enabled,
  })
}

/**
 * Abrirla queda registrado en la Bitácora: solo se pide al elegir un reporte; sin caché reutilizable.
 * También la marca vista para el supervisor: se refresca la bandeja para quitar el punto de no leído.
 */
export function useMensajesReportadosQuery(id: number | null) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: keys.mensajes(id ?? 0),
    queryFn: async () => {
      const filas = await evalCol.getRows<Mensaje>(`/comunicaciones/moderacion/reportes/${id}/mensajes`)
      void queryClient.invalidateQueries({ queryKey: keys.reportes, exact: true })
      return filas
    },
    enabled: id != null,
    gcTime: 0,
  })
}

export function useRevisarReporte() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: revisarCola,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.reportes }),
  })
}

/**
 * "Eliminar de mi bandeja" de la conversación reportada (M.2.BAN.2a): la oculta solo para el supervisor,
 * sin resolver el reporte. Necesita conexión, como las demás acciones de moderación sobre un reporte.
 */
export function useOcultarReporte() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow(`/comunicaciones/moderacion/reportes/${id}/ocultar`, undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.reportes, exact: true }),
  })
}

export function useSuspensionesQuery(enabled: boolean) {
  return useQuery({
    queryKey: keys.suspensiones,
    queryFn: () => evalCol.getRows<SuspensionMensajeria>("/comunicaciones/moderacion/suspensiones"),
    enabled,
  })
}

/** Suspensión directa del Administrador del establecimiento: persona, sedes y motivo (M.2.MOD.3). */
export function useSuspender() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { usuarioId: number; motivo: string; sedes: number[] }) =>
      evalCol.postRow("/comunicaciones/moderacion/suspensiones", {
        FK_USUARIO: v.usuarioId,
        MOTIVO: v.motivo,
        SEDES: v.sedes,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  })
}

/** Levantar con motivo obligatorio (Regla 58). */
export function useLevantarSuspension() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: number; motivo: string }) =>
      evalCol.patchRow(`/comunicaciones/moderacion/suspensiones/${v.id}/levantar`, { MOTIVO: v.motivo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  })
}

/** Participantes de la conversación reportada (M.2.MOD.2a / M.2.MOD.3b). */
export function useParticipantesReporteQuery(reporteId: number | null) {
  return useQuery({
    queryKey: keys.participantes(reporteId ?? 0),
    queryFn: () =>
      evalCol.getRows<ParticipanteReportado>(`/comunicaciones/moderacion/reportes/${reporteId}/participantes`),
    enabled: reporteId != null,
  })
}

/** El Supervisor de sede suspende a los participantes marcados, en las sedes de la conversación. */
export function useSuspenderParticipantes() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { reporteId: number; usuarios: number[]; motivo: string }) =>
      evalCol.postRow(`/comunicaciones/moderacion/reportes/${v.reporteId}/suspender`, {
        USUARIOS: v.usuarios,
        MOTIVO: v.motivo,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  })
}

/** Levanta las suspensiones aplicadas desde ese reporte a los participantes marcados. */
export function useLevantarParticipantes() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { reporteId: number; usuarios: number[]; motivo: string }) =>
      evalCol.postRow(`/comunicaciones/moderacion/reportes/${v.reporteId}/levantar`, {
        USUARIOS: v.usuarios,
        MOTIVO: v.motivo,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  })
}

/** Sedes donde participa la persona: el selector Sedes del formulario del Administrador. */
export function useSedesPersonaQuery(personaId: number | null) {
  return useQuery({
    queryKey: keys.sedesPersona(personaId ?? 0),
    queryFn: () => evalCol.getRows<SedeSuspension>(`/comunicaciones/moderacion/personas/${personaId}/sedes`),
    enabled: personaId != null,
  })
}

/**
 * La suspensión propia (aviso fijo y área de redacción). Con `conversacionId`, si bloquea escribir
 * ahí. Un error no bloquea la pantalla: el servidor rechaza el envío igual (403).
 */
export function useMiSuspensionQuery(conversacionId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: keys.miSuspension(conversacionId ?? "ninguna"),
    queryFn: () =>
      evalCol
        .getRows<MiSuspension>(
          `/comunicaciones/moderacion/mi-suspension${conversacionId != null ? `?conversacion=${conversacionId}` : ""}`,
        )
        .then((r) => r[0] ?? null),
    enabled,
    staleTime: 60_000,
  })
}

export function useConfiguracionQuery(enabled: boolean) {
  return useQuery({
    queryKey: keys.configuracion,
    queryFn: () => evalCol.getRows<ConfiguracionMensajeria>("/comunicaciones/moderacion/configuracion").then((r) => r[0]),
    enabled,
  })
}

export function useGuardarConfiguracion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: configuracionCola,
    onSuccess: (c) => {
      if (c.queued) return
      queryClient.setQueryData(keys.configuracion, c)
      // La política (`puedeIniciarConversaciones`) depende de este interruptor.
      return queryClient.invalidateQueries({ queryKey: chatKeys.politica })
    },
  })
}
