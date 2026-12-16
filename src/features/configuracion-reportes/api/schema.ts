import { z } from "zod"

import { ESTADOS_DOCUMENTO, MAXIMO_FIRMANTES, PESTANAS_DOCUMENTO, PESTANAS_PAGINA, type Firmante } from "@/features/configuracion-reportes/api/types"
import { MAX_CARGO_MOSTRADO, MIN_CARGO_MOSTRADO, requiereFuncionario } from "@/features/configuracion-reportes/lib/firmas"

/** Documentos (R.1.LIS): filtros y paginación en la URL; una URL inválida cae a «sin filtro». */
export const documentosSearchSchema = z.object({
  buscar: z.string().optional().catch(undefined),
  modulo: z.string().optional().catch(undefined),
  estado: z.enum(ESTADOS_DOCUMENTO).optional().catch(undefined),
  establecimiento: z.coerce.number().int().positive().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).catch(10).default(10),
  pestana: z.enum(PESTANAS_PAGINA).optional().catch(undefined),
})

/** Configurar un documento: el establecimiento que eligió el Superadministrador (solo lectura), el nombre para el título y la pestaña viajan en la URL. */
export const documentoConfigurarSearchSchema = z.object({
  nombre: z.string().optional().catch(undefined),
  establecimiento: z.coerce.number().int().positive().optional().catch(undefined),
  pestana: z.enum(PESTANAS_DOCUMENTO).optional().catch(undefined),
})

export interface FirmanteFormValues {
  cargo: string
  fkFuncionario: string
  cargoMostrado: string
  orden: string
}

export interface EncargadoFormValues {
  cargo: string
  fkFuncionario: string
  cargoMostrado: string
  desde: string
  hasta: string
}

const cargoMostradoValido = (texto: string) => texto.trim().length >= MIN_CARGO_MOSTRADO && texto.length <= MAX_CARGO_MOSTRADO

/**
 * Agregar o modificar un firmante (R.1.FIR.2): mismas reglas y mensajes que el back (V830.4). `otros` son los demás firmantes del
 * documento. En la plantilla base (`deBase`) no se elige funcionario: lo pone cada establecimiento.
 */
export const firmanteFormSchema = (otros: readonly Firmante[], maximo = MAXIMO_FIRMANTES, deBase = false) =>
  z
    .object({
      cargo: z.string(),
      fkFuncionario: z.string(),
      cargoMostrado: z.string(),
      orden: z.string(),
    })
    .superRefine((v, ctx) => {
      const error = (path: keyof FirmanteFormValues, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
      if (!v.cargo) error("cargo", "Elija el cargo del firmante.")
      else if (otros.some((f) => f.cargo === v.cargo)) error("cargo", "Cada cargo solo puede aparecer una vez en el documento.")
      if (!deBase && requiereFuncionario(v.cargo) && !v.fkFuncionario) error("fkFuncionario", "Elija el funcionario que firma.")
      if (!cargoMostradoValido(v.cargoMostrado)) {
        error("cargoMostrado", `El cargo que se muestra debe tener entre ${MIN_CARGO_MOSTRADO} y ${MAX_CARGO_MOSTRADO} caracteres.`)
      }
      const orden = Number(v.orden)
      if (!Number.isInteger(orden) || orden < 1 || orden > maximo) error("orden", `El orden del firmante debe estar entre 1 y ${maximo}.`)
      else if (otros.some((f) => f.orden === orden)) error("orden", "Dos firmantes no pueden tener el mismo orden.")
    })

/** Firmante encargado (R.1.FIR.3): reemplaza a un cargo del documento entre dos fechas (`YYYY-MM-DD`). */
export const encargadoFormSchema = z
  .object({
    cargo: z.string(),
    fkFuncionario: z.string(),
    cargoMostrado: z.string(),
    desde: z.string(),
    hasta: z.string(),
  })
  .superRefine((v, ctx) => {
    const error = (path: keyof EncargadoFormValues, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    if (!v.cargo) error("cargo", "Elija a quién reemplaza.")
    if (!v.fkFuncionario) error("fkFuncionario", "Elija el funcionario encargado.")
    if (!cargoMostradoValido(v.cargoMostrado)) {
      error("cargoMostrado", `El cargo que se muestra debe tener entre ${MIN_CARGO_MOSTRADO} y ${MAX_CARGO_MOSTRADO} caracteres.`)
    }
    if (!v.desde) error("desde", "Indique desde cuándo es vigente el firmante encargado.")
    if (!v.hasta) error("hasta", "Indique hasta cuándo es vigente el firmante encargado.")
    else if (v.desde && v.hasta < v.desde) error("hasta", 'La fecha "Vigente hasta" debe ser igual o posterior a "Vigente desde".')
  })

export type DocumentosSearch = z.infer<typeof documentosSearchSchema>
