import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { AxiosRequestConfig } from "axios"

import { api } from "@/lib/api-client"
import { encolable } from "@/lib/offline/outbox/encolable"
import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { espaciosKeys } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"
import type {
  ConfiguracionEspacio,
  HerramientaEspacio,
  Participacion,
} from "@/features/comunicaciones/espacios/api/types"

/**
 * Con archivos, el mismo POST viaja por file-service (igual que el chat): sube el binario y
 * reenvía el JSON a comms-service con `ADJUNTO` = `pk_tarchivo`.
 */
export async function postConAdjuntos<T>(
  ruta: string,
  campos: Record<string, unknown>,
  archivos: File[],
  req?: AxiosRequestConfig,
): Promise<T> {
  if (archivos.length === 0) return evalCol.postRow<T>(ruta, campos, req)
  const crudo = await postMultipart<string | { rows: T[] }>(`/eval-col${ruta}`, campos, { ADJUNTO: archivos }, req)
  const body = typeof crudo === "string" ? (JSON.parse(crudo) as { rows: T[] }) : crudo
  const [fila] = body?.rows ?? []
  if (!fila) throw new Error("La respuesta del envío no trajo la participación.")
  return fila
}

// Fase 2 offline: participar en el espacio (escribir con adjuntos, editar, retirar, fijar) y
// configurar sus herramientas se encolan sin red. La moderación (ocultar, silenciar) sigue online.
const RUTA_ESPACIOS = "/app/comunicaciones/espacios"
const describir = (titulo: string) => () => ({ titulo, detalle: "", ruta: RUTA_ESPACIOS })

const enviarChatCola = encolable({
  kind: "espacios.enviarChat",
  entityKey: (p: { id: number; equipo: number | null; texto: string; archivos: File[]; clientMessageId: string }) => `espacio:${p.id}`,
  describe: describir("Mensaje en el espacio"),
  invalidates: (p) => [espaciosKeys.espacio(p.id)],
  send: ({ id, equipo, texto, archivos, clientMessageId }: { id: number; equipo: number | null; texto: string; archivos: File[]; clientMessageId: string }, req?: AxiosRequestConfig) =>
    postConAdjuntos<Participacion>(
      `/comunicaciones/espacios/${id}/chat/mensajes`,
      // Fijo antes de encolar: comms-service no duplica el reintento.
      { TEXTO: texto, CLIENT_MESSAGE_ID: clientMessageId, ...(equipo && { FK_EQUIPO: equipo }) },
      archivos,
      req,
    ),
})

type AccionParticipacion = { id: number; mensaje: number; accion: "editar" | "retirar" | "fijar"; texto?: string; fijado?: boolean }
const participacionCola = encolable({
  kind: "espacios.participacion",
  entityKey: (p: AccionParticipacion) => `espacio:${p.id}:mensaje:${p.mensaje}`,
  describe: (p) => describir(p.accion === "editar" ? "Editar participación" : p.accion === "retirar" ? "Retirar participación" : "Fijar participación")(),
  invalidates: (p) => [espaciosKeys.espacio(p.id)],
  send: ({ id, mensaje, accion, texto, fijado }: AccionParticipacion, req?: AxiosRequestConfig) => {
    const ruta = `/comunicaciones/espacios/${id}/mensajes/${mensaje}`
    if (accion === "editar") return evalCol.patchRow<Participacion>(ruta, { TEXTO: texto }, req)
    if (accion === "retirar") return evalCol.patchRow<Participacion>(`${ruta}/retirar`, undefined, req)
    return evalCol.patchRow<Participacion>(`${ruta}/fijar`, { FIJADO: fijado }, req)
  },
})

const herramientasCola = encolable({
  kind: "espacios.herramientas",
  entityKey: (p: { actividad: number; herramientas?: HerramientaEspacio[]; quitar?: boolean }) => `espacio-actividad:${p.actividad}`,
  coalesce: (_prev, next) => next,
  describe: (p) => describir(p.quitar ? "Quitar espacio de la actividad" : "Herramientas del espacio")(),
  invalidates: () => [espaciosKeys.todos],
  send: ({ actividad, herramientas, quitar }: { actividad: number; herramientas?: HerramientaEspacio[]; quitar?: boolean }, req?: AxiosRequestConfig) =>
    quitar
      ? evalCol.patchRow<ConfiguracionEspacio>(`/comunicaciones/espacios/actividad/${actividad}/quitar`, undefined, req)
      : evalCol.putRow<ConfiguracionEspacio>(`/comunicaciones/espacios/actividad/${actividad}`, { HERRAMIENTAS: herramientas }, req),
})

// Moderación del espacio: ocultar una participación y silenciar/reactivar a alguien, también a la cola.
const ocultarCola = encolable({
  kind: "espacios.ocultar",
  entityKey: (p: { id: number; mensaje: number; motivo: string }) => `espacio:${p.id}:mensaje:${p.mensaje}`,
  describe: describir("Ocultar participación"),
  invalidates: (p) => [espaciosKeys.espacio(p.id)],
  send: ({ id, mensaje, motivo }: { id: number; mensaje: number; motivo: string }, req?: AxiosRequestConfig) =>
    evalCol.patchRow<Participacion>(`/comunicaciones/espacios/${id}/mensajes/${mensaje}/ocultar`, { MOTIVO: motivo }, req),
})

const silenciarCola = encolable({
  kind: "espacios.silenciar",
  entityKey: (p: { id: number; usuario: number; motivo?: string; reactivar?: boolean }) => `espacio:${p.id}:usuario:${p.usuario}`,
  describe: (p) => describir(p.reactivar ? "Reactivar participante" : "Silenciar participante")(),
  invalidates: (p) => [espaciosKeys.espacio(p.id)],
  send: ({ id, usuario, motivo, reactivar }: { id: number; usuario: number; motivo?: string; reactivar?: boolean }, req?: AxiosRequestConfig) =>
    reactivar
      ? api.patch(`/eval-col/comunicaciones/espacios/${id}/silenciados/${usuario}/reactivar`, undefined, req)
      : api.post(`/eval-col/comunicaciones/espacios/${id}/silenciados`, { FK_USUARIO: usuario, MOTIVO: motivo }, req),
})

/** Toda acción del espacio puede cambiar pestañas, participaciones y estado: se refresca el espacio entero. */
export function useInvalidarEspacio(id: number) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: espaciosKeys.espacio(id) })
}

export function useGuardarHerramientas(actividad: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (herramientas: HerramientaEspacio[]) => herramientasCola({ actividad, herramientas }),
    networkMode: "always",
    onSuccess: () => queryClient.invalidateQueries({ queryKey: espaciosKeys.todos }),
  })
}

export function useQuitarEspacio(actividad: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => herramientasCola({ actividad, quitar: true }),
    networkMode: "always",
    onSuccess: () => queryClient.invalidateQueries({ queryKey: espaciosKeys.todos }),
  })
}

export function useEnviarChatEspacio(id: number, equipo: number | null) {
  const invalidar = useInvalidarEspacio(id)
  return useMutation({
    mutationFn: ({ texto, archivos }: { texto: string; archivos: File[] }) =>
      enviarChatCola({ id, equipo, texto, archivos, clientMessageId: crypto.randomUUID() }),
    networkMode: "always",
    onSuccess: invalidar,
  })
}

export function useAccionesParticipacion(id: number) {
  const invalidar = useInvalidarEspacio(id)
  return {
    editar: useMutation({
      mutationFn: ({ mensaje, texto }: { mensaje: number; texto: string }) => participacionCola({ id, mensaje, accion: "editar", texto }),
      networkMode: "always",
      onSuccess: invalidar,
    }),
    retirar: useMutation({
      mutationFn: (mensaje: number) => participacionCola({ id, mensaje, accion: "retirar" }),
      networkMode: "always",
      onSuccess: invalidar,
    }),
    fijar: useMutation({
      mutationFn: ({ mensaje, fijado }: { mensaje: number; fijado: boolean }) => participacionCola({ id, mensaje, accion: "fijar", fijado }),
      networkMode: "always",
      onSuccess: invalidar,
    }),
    ocultar: useMutation({
      mutationFn: ({ mensaje, motivo }: { mensaje: number; motivo: string }) => ocultarCola({ id, mensaje, motivo }),
      onSuccess: invalidar,
    }),
  }
}

/** Responden 204 sin filas: van por `api`, no por `evalCol.*Row`. */
export function useSilenciar(id: number) {
  const invalidar = useInvalidarEspacio(id)
  return {
    silenciar: useMutation({
      mutationFn: ({ usuario, motivo }: { usuario: number; motivo: string }) => silenciarCola({ id, usuario, motivo }),
      onSuccess: invalidar,
    }),
    reactivar: useMutation({
      mutationFn: (usuario: number) => silenciarCola({ id, usuario, reactivar: true }),
      onSuccess: invalidar,
    }),
  }
}
