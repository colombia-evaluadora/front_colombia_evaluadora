import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import type { AxiosRequestConfig } from "axios"
import { postMultipart } from "@/lib/files"
import { altaNueva, encolable, subirArchivos } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { BASE, PIAR } from "@/features/gestion-estudiantil/inclusion/piar/api/query-keys"
import { clavesAfectadas, invalidarModulos } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

/** `POST /soporte` (file-service, V605): devuelve el `pk_tarchivo` que luego va en el endpoint de negocio. */
export async function subirSoportePiar(file: File): Promise<number> {
  const raw = await postMultipart<{ rows?: Record<string, unknown>[] } | Record<string, unknown>>(
    `/eval-col${BASE}/soporte`,
    {},
    { SOPORTE: file },
  )
  const fila = (raw && "rows" in raw && Array.isArray(raw.rows) ? raw.rows[0] : raw) as Record<string, unknown>
  const pk = fila?.pk_tarchivo
  if (typeof pk !== "number") throw new Error("No se pudo cargar el soporte.")
  return pk
}

export interface Operacion {
  method: "post" | "put" | "patch"
  /** Relativa a `/gestion-estudiantil/inclusion/piar`. */
  url: string
  body?: unknown
}

// Los soportes viajan como archivo en el cuerpo y se suben aquí, antes de la operación.
const enviarDirecto = async ({ method, url, body }: Operacion, req?: AxiosRequestConfig) =>
  api[method](`/eval-col${PIAR}${url}`, await subirArchivos(body ?? {}, subirSoportePiar), req)

/**
 * Fase 2 offline: toda escritura del PIAR se encola sin red (cifrada con el PIN) y se envía sola
 * al reconectar. Las del mismo expediente (primer número de la URL) salen en orden.
 */
export const enviar = encolable({
  kind: "piar.operacion",
  entityKey: (p: Operacion) => {
    const id = /^\/(\d+)/.exec(p.url)?.[1]
    return id ? `piar:${id}` : altaNueva("piar", p)
  },
  describe: (p) => ({ titulo: "Cambio en el PIAR", detalle: p.url, ruta: "/app/gestion-estudiantil/inclusion-orientacion" }),
  invalidates: () => clavesAfectadas("piar"),
  send: enviarDirecto,
})

/** Toda escritura del expediente recalcula lista, ficha, historial y opciones: las reglas cruzan bloques. */
export function usePiarMutation() {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: enviar,
    networkMode: "always",
    onSuccess: (r) => {
      invalidarModulos(queryClient, "piar")
      avisarSiEncolado(r)
    },
  })
}

/** Forma corta para los modales: `ejecutar("post", "/1/cerrar", cuerpo)`. */
export function useEjecutarPiar() {
  const { mutateAsync } = usePiarMutation()
  return (method: Operacion["method"], url: string, body?: unknown) => mutateAsync({ method, url, body })
}
