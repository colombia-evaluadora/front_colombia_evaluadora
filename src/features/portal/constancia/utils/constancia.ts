import { maxLength, required } from "@/lib/forms/messages"
import type { MotivoNoDisponible } from "@/features/portal/constancia/api/types"

export const DIRIGIDA_A_MAX = 150

const MENSAJE_MOTIVO: Record<MotivoNoDisponible, string> = {
  SIN_MATRICULA: "No hay una matrícula vigente para expedir la constancia.",
  NO_HABILITADA: "Su establecimiento no ofrece la constancia de estudio en el portal.",
  NIVEL: "La constancia de estudio está disponible para el estudiante de Básica secundaria y Media.",
}

export const mensajeNoDisponible = (motivo: MotivoNoDisponible | null) =>
  MENSAJE_MOTIVO[motivo ?? "NO_HABILITADA"]

export function validarDirigidaA(valor: string) {
  const texto = valor.trim()
  if (!texto) return required("El campo Dirigida a")
  if (texto.length > DIRIGIDA_A_MAX) return maxLength(DIRIGIDA_A_MAX, "El campo Dirigida a")
  return null
}

export const colorEstadoMatricula = (estado: string) =>
  estado === "Cursando" ? ("success" as const) : ("neutral" as const)
