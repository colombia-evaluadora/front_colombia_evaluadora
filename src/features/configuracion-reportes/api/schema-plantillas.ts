import { z } from "zod"

import { fileTooLarge, invalidFileType } from "@/lib/forms/messages"

import { PESTANAS_PLANTILLA } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import {
  ESTADOS_MODELO,
  ESTADOS_PLANTILLA,
  ORIGENES_PLANTILLA,
  PESTANAS_PLANTILLAS,
  type EstadoModelo,
} from "@/features/configuracion-reportes/api/types-plantillas"

const siNo = z.enum(["S", "N"]).optional().catch(undefined)

/** Plantillas base (R.2): la pestaña, sus filtros, el orden y la página viajan en la URL; una URL inválida cae a «sin filtro». */
export const plantillasBaseSearchSchema = z.object({
  pestana: z.enum(PESTANAS_PLANTILLAS).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  modulo: z.string().optional().catch(undefined),
  origen: z.enum(ORIGENES_PLANTILLA).optional().catch(undefined),
  estado: z.enum(ESTADOS_PLANTILLA).optional().catch(undefined),
  destinatario: z.string().optional().catch(undefined),
  predeterminado: siNo,
  enUso: siNo,
  sortBy: z.string().optional().catch(undefined),
  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).catch(10).default(10),
})

/** Configurar o crear un documento de la base: el nombre para el título mientras carga y la pestaña abierta. */
export const plantillaConfigurarSearchSchema = z.object({
  nombre: z.string().optional().catch(undefined),
  pestana: z.enum(PESTANAS_PLANTILLA).optional().catch(undefined),
})

/** Configurar un aviso: el nombre para el título mientras carga. */
export const avisoConfigurarSearchSchema = z.object({ nombre: z.string().optional().catch(undefined) })

export const NOMBRE_MODELO_MIN = 3
export const NOMBRE_MODELO_MAX = 60
const DISENO_MAX_MB = 2

export interface ModeloFormValues {
  documentoId: string
  nombre: string
  diseno: File | null
  predeterminado: boolean
  estado: EstadoModelo
}

/**
 * Nuevo modelo o modificarlo (R.2.MOD.3): mismas reglas y mensajes que el back (V830.14). El diseño solo se exige al crear;
 * al modificar, sin archivo nuevo se conserva el guardado (o ninguno, en los sembrados).
 */
export const modeloFormSchema = (modificando: boolean) =>
  z
    .object({
      documentoId: z.string().min(1, "Elija un documento que use modelo gráfico."),
      nombre: z.string(),
      diseno: z.custom<File | null>(),
      predeterminado: z.boolean(),
      estado: z.enum(ESTADOS_MODELO),
    })
    .superRefine((v, ctx) => {
      const error = (path: keyof ModeloFormValues, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
      const largo = v.nombre.trim().length
      if (largo < NOMBRE_MODELO_MIN || largo > NOMBRE_MODELO_MAX) {
        error("nombre", `El nombre del modelo debe tener entre ${NOMBRE_MODELO_MIN} y ${NOMBRE_MODELO_MAX} caracteres.`)
      }
      if (!v.diseno && !modificando) error("diseno", "Cargue el diseño del modelo.")
      else if (v.diseno && !v.diseno.name.toLowerCase().endsWith(".png")) error("diseno", invalidFileType(["PNG"]))
      else if (v.diseno && v.diseno.size > DISENO_MAX_MB * 1024 * 1024) error("diseno", fileTooLarge(DISENO_MAX_MB, v.diseno.size))
      if (v.predeterminado && v.estado === "INACTIVO") {
        error("estado", "El modelo predeterminado debe estar Activo: marque otro como predeterminado antes de inactivarlo.")
      }
    })

export type PlantillasBaseSearch = z.infer<typeof plantillasBaseSearchSchema>
