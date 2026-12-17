import { useMutation } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { toEmailInput } from "@/lib/text-input"
import type { MutationConfig } from "@/lib/react-query"

export interface CambioCorreoInput {
  correoAnterior: string
  correoNuevo: string
}

/** Regla 30: con la cuenta ya activada el correo anterior sigue vigente hasta que se confirme el nuevo. */
export type ResultadoCambioCorreo = "CONFIRMACION_PENDIENTE" | "ACTIVACION_ENVIADA"

export const AVISO_CONFIRMAR_CORREO =
  "Se envió un enlace al correo nuevo para confirmarlo. Mientras no se confirme, sigue vigente el correo anterior."

/** Tras guardar un cambio de correo: pide confirmarlo (cuenta activada) o reenvía la activación al nuevo. */
export async function reactivarPorCambioDeCorreo(
  input: CambioCorreoInput,
  req?: AxiosRequestConfig,
): Promise<{ resultado: ResultadoCambioCorreo }> {
  if (env.ENABLE_API_MOCKING) return { resultado: "ACTIVACION_ENVIADA" }
  const body: { resultado?: ResultadoCambioCorreo } | "" | undefined = await api.post(
    "/auth/register/cval/funcionario/reactivar-por-cambio-de-correo",
    input,
    req,
  )
  const resultado = typeof body === "object" && body?.resultado
  return { resultado: resultado === "CONFIRMACION_PENDIENTE" ? resultado : "ACTIVACION_ENVIADA" }
}

export function useReactivarPorCambioDeCorreo({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof reactivarPorCambioDeCorreoCola> } = {}) {
  return useMutation({ mutationFn: reactivarPorCambioDeCorreoCola, ...mutationConfig })
}

/** true si el correo cambió de verdad (sin distinguir mayúsculas, espacios ni caracteres invisibles). */
export function correoCambio(anterior: string | null | undefined, nuevo: string | null | undefined) {
  const a = toEmailInput(anterior ?? "").toLowerCase()
  const n = toEmailInput(nuevo ?? "").toLowerCase()
  return a !== "" && n !== "" && a !== n
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const reactivarPorCambioDeCorreoCola = encolable({
  kind: "establecimiento.reactivarPorCambioDeCorreo",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Reactivar por cambio de correo", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: reactivarPorCambioDeCorreo,
})
