import { z } from "zod"

import { CUPO_ADICIONAL_MAX, MOTIVO_MAX, MOTIVO_MIN } from "@/features/administration/licencia/api/types"

// Mensajes literales de la Sección 7.4.
const CUPO_INVALIDO = "El cupo adicional debe ser un número entero mayor que cero."
const MOTIVO_INVALIDO = `El motivo debe tener entre ${MOTIVO_MIN} y ${MOTIVO_MAX} caracteres.`

export const solicitudAmpliacionSchema = z.object({
  cupoAdicional: z.string().refine((v) => {
    const n = Number(v)
    return v !== "" && Number.isInteger(n) && n >= 1 && n <= CUPO_ADICIONAL_MAX
  }, CUPO_INVALIDO),
  motivo: z.string().refine((v) => {
    const largo = v.trim().length
    return largo >= MOTIVO_MIN && largo <= MOTIVO_MAX
  }, MOTIVO_INVALIDO),
})

export type SolicitudAmpliacionForm = z.infer<typeof solicitudAmpliacionSchema>

export const SOLICITUD_AMPLIACION_VACIA: SolicitudAmpliacionForm = { cupoAdicional: "", motivo: "" }
