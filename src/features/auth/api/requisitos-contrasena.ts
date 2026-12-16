import { env } from "@/config/env"
import { api } from "@/lib/api-client"

/** Requisitos que solo comprueba el SSO: `true` se cumple, `false` no, `null` sin comprobar. */
export interface RequisitosServidor {
  sinDatosPersonales: boolean | null
  distintaDeUltimas: boolean | null
}

export interface EnlaceContrasena {
  token: string
  activacion: boolean
}

export function consultarRequisitos(enlace: EnlaceContrasena, password: string): Promise<RequisitosServidor> {
  return api.post("/sso-admin/passwordRequirements", { ...enlace, password }, { params: { app: env.NAME } })
}
