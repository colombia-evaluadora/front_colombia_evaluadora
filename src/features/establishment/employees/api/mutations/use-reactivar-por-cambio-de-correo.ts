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

/** Tras guardar un cambio de correo, deja la cuenta pendiente y envía la activación al nuevo. */
export async function reactivarPorCambioDeCorreo(input: CambioCorreoInput, req?: AxiosRequestConfig): Promise<void> {
  if (env.ENABLE_API_MOCKING) return
  await api.post("/auth/register/cval/funcionario/reactivar-por-cambio-de-correo", input, req)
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
