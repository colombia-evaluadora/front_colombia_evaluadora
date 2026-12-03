import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { AxiosRequestConfig } from "axios"

import { evalCol } from "@/lib/eval-col-client"
import { encolable } from "@/lib/offline/outbox/encolable"
import type { MutationConfig } from "@/lib/react-query"
import { chatKeys } from "@/features/comunicaciones/chat/api/query-keys"
import type { Mensaje } from "@/features/comunicaciones/chat/api/types"
import { postMultipart } from "@/lib/files"
import { upsertMensaje } from "@/features/comunicaciones/chat/api/use-chat-tiempo-real"

export interface EnviarMensajeInput {
  conversacionId: number
  texto: string
  // Hasta 3 (`MAX_ADJUNTOS`), en el orden en que se muestran.
  archivos?: File[]
  // Mensaje al que responde (respuesta citada).
  respuestaA?: number | null
  /**
   * UUID del intento (`CLIENT_MESSAGE_ID`): comms-service lo usa para que un
   * reintento del mismo mensaje no lo duplique. Quien reintenta debe reusar el
   * mismo valor; si falta se genera uno nuevo.
   */
  clientMessageId?: string
  /** Pedir confirmación de lectura (HU 7). Sin valor, comms-service usa el ajuste por defecto. */
  solicitaConfirmacion?: boolean
}

/**
 * Con archivo, el mismo POST viaja como multipart por file-service
 * (`/files/eval-col/...`): sube el binario, lo registra en TARCHIVO y reenvía
 * el JSON a comms-service con `ADJUNTO` = su `pk_tarchivo`. Con varios archivos el
 * campo `ADJUNTO` se repite y llega como lista (`TransformadorMultipart`). Nombre,
 * formato y peso los toma el servidor del archivo, no del cliente.
 */
async function enviarDirecto(
  { conversacionId, texto, archivos = [], respuestaA, clientMessageId, solicitaConfirmacion }: EnviarMensajeInput,
  req?: AxiosRequestConfig,
) {
  const ruta = `/comunicaciones/conversaciones/${conversacionId}/mensajes`
  const campos = {
    // Las menciones viajan dentro del texto como `<@id>`; el servidor las valida.
    TEXTO: texto,
    CLIENT_MESSAGE_ID: clientMessageId ?? crypto.randomUUID(),
    ...(respuestaA && { FK_MENSAJE_RESPUESTA: respuestaA }),
    ...(solicitaConfirmacion !== undefined && { SOLICITA_CONFIRMACION_LECTURA: solicitaConfirmacion ? "S" : "N" }),
  }
  if (archivos.length === 0) return evalCol.postRow<Mensaje>(ruta, campos, req)
  const crudo = await postMultipart<string | { rows: Mensaje[] } | Mensaje[]>(`/eval-col${ruta}`, campos, {
    ADJUNTO: archivos,
  }, req)
  // file-service reenvía el cuerpo de comms-service tal cual; por si llega como texto.
  const body = typeof crudo === "string" ? (JSON.parse(crudo) as { rows: Mensaje[] }) : crudo
  const [mensaje] = Array.isArray(body) ? body : (body?.rows ?? [])
  if (!mensaje) throw new Error("La respuesta del envío no trajo el mensaje.")
  return mensaje
}

/** Mensaje provisional (id negativo) que se ve en la conversación mientras está en la cola sin red. */
const ID_PROVISIONAL_BASE = -1_000_000_000

/**
 * Fase 2 offline: sin red el mensaje (con sus adjuntos, cifrados) queda en la cola y se envía solo
 * al reconectar. `CLIENT_MESSAGE_ID` se fija ANTES de encolar: comms-service no lo duplica aunque
 * el envío se reintente. Mientras tanto se ve en la conversación como provisional; al enviarse, el
 * refresco de la conversación lo reemplaza por el real.
 */
const enviarConCola = encolable({
  kind: "chat.enviarMensaje",
  // Los mensajes de una conversación salen en el orden en que se escribieron.
  entityKey: (p: EnviarMensajeInput) => `chat:${p.conversacionId}`,
  describe: (p) => ({
    titulo: "Mensaje de chat",
    detalle: p.texto.slice(0, 80) || (p.archivos?.length ? "Archivo adjunto" : ""),
    ruta: "/app/comunicaciones/chat",
  }),
  invalidates: (p) => [chatKeys.mensajes(p.conversacionId), chatKeys.archivos],
  applyOptimistic: (queryClient, p) => {
    const provisional: Mensaje = {
      id: ID_PROVISIONAL_BASE - (Date.now() % 1_000_000_000),
      conversacionId: p.conversacionId,
      autor: { id: 0, nombre: "Usted", enLinea: true },
      esPropio: true,
      texto: p.texto,
      fecha: new Date().toISOString(),
      adjunto: null,
      editado: false,
      fijado: false,
    }
    queryClient.setQueryData<Mensaje[]>(chatKeys.mensajes(p.conversacionId), (prev) => [...(prev ?? []), provisional])
  },
  send: enviarDirecto,
})

/** Con red devuelve el mensaje; sin red, `{ queued: true }` (el mensaje ya se ve como provisional). */
async function enviarMensaje(input: EnviarMensajeInput): Promise<Mensaje & { queued?: boolean }> {
  // Fijo antes de encolar: el reintento desde la cola usa el mismo y comms-service no lo duplica.
  return enviarConCola({ ...input, clientMessageId: input.clientMessageId ?? crypto.randomUUID() })
}

export function useEnviarMensaje({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof enviarMensaje> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: enviarMensaje,
    networkMode: "always",
    ...rest,
    onSuccess: (mensaje, ...args) => {
      if (mensaje.queued) {
        onSuccess?.(mensaje, ...args)
        return
      }
      // Se agrega al final sin esperar el refetch para que el envío se sienta inmediato.
      // `upsert`: el evento en vivo `mensaje.creado` pudo llegar antes que la respuesta.
      queryClient.setQueryData<Mensaje[]>(chatKeys.mensajes(mensaje.conversacionId), (prev) =>
        prev ? upsertMensaje(prev, mensaje) : [mensaje],
      )
      // Con adjunto, el archivo aparece en "Archivos": se refresca su lista (`chatKeys.archivos` es
      // la key exacta de `useArchivosQuery`). Sin esto solo se veía al recargar.
      if (mensaje.adjunto) void queryClient.invalidateQueries({ queryKey: chatKeys.archivos })
      onSuccess?.(mensaje, ...args)
    },
  })
}
