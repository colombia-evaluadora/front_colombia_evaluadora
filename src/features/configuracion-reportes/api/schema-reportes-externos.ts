import { z } from "zod"

import { diaExisteEnMes } from "@/features/configuracion-reportes/lib/calidad"
import { LIMITES_CALIDAD, type CalidadValores } from "@/features/configuracion-reportes/api/types-calidad"
import {
  ESTADOS_REPORTE,
  LIMITES_REPORTE,
  ORDEN_REPORTES,
  PESTANAS_REPORTES,
  type CabeceraReporteValores,
  type ColumnaValores,
} from "@/features/configuracion-reportes/api/types-reportes-externos"
import { maxLength, minLength, required } from "@/lib/forms/messages"

/** Reportes externos: pestaña, filtros, orden y página en la URL; una URL inválida cae a «sin filtro». */
export const reportesExternosSearchSchema = z.object({
  pestana: z.enum(PESTANAS_REPORTES).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  estado: z.enum(ESTADOS_REPORTE).optional().catch(undefined),
  unidad: z.coerce.number().int().positive().optional().catch(undefined),
  sortBy: z.string().optional().catch(undefined),
  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
  version: z.coerce.number().int().positive().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).catch(10).default(10),
})

export const reporteConfigurarSearchSchema = z.object({
  nombre: z.string().optional().catch(undefined),
})

export type ReportesExternosSearch = z.infer<typeof reportesExternosSearchSchema>

export const esOrdenReporte = (columna: string | undefined): columna is keyof typeof ORDEN_REPORTES => Boolean(columna && columna in ORDEN_REPORTES)

const entero = (v: string) => v.trim() !== "" && Number.isInteger(Number(v))

/** Crear y guardar la cabecera (R.3.REP.4, CFG.1): mismos límites y mensajes que el back (V830.23). */
export const cabeceraReporteSchema = z
  .object({
    nombre: z.string(),
    sistemaDestino: z.string(),
    unidad: z.string(),
    formato: z.string(),
    periodicidad: z.string(),
    vigenteDesde: z.string(),
  })
  .superRefine((v: CabeceraReporteValores, ctx) => {
    const error = (path: keyof CabeceraReporteValores, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    const nombre = v.nombre.trim()
    if (!nombre) error("nombre", required("El nombre"))
    else if (nombre.length < LIMITES_REPORTE.nombreMin) error("nombre", minLength(LIMITES_REPORTE.nombreMin, "El nombre"))
    else if (nombre.length > LIMITES_REPORTE.nombreMax) error("nombre", maxLength(LIMITES_REPORTE.nombreMax, "El nombre"))
    const sistema = v.sistemaDestino.trim()
    if (!sistema) error("sistemaDestino", required("El sistema destino"))
    else if (sistema.length < LIMITES_REPORTE.sistemaMin) error("sistemaDestino", minLength(LIMITES_REPORTE.sistemaMin, "El sistema destino"))
    else if (sistema.length > LIMITES_REPORTE.sistemaMax) error("sistemaDestino", maxLength(LIMITES_REPORTE.sistemaMax, "El sistema destino"))
    if (!v.unidad) error("unidad", "Elija la unidad de reporte.")
    if (!v.formato) error("formato", "Elija el formato del archivo.")
    if (v.periodicidad.length > LIMITES_REPORTE.periodicidadMax) error("periodicidad", maxLength(LIMITES_REPORTE.periodicidadMax, "La periodicidad"))
  })

/** Agregar o modificar una columna (R.3.CFG.1 a 3); `otros` son los órdenes de las demás columnas. */
export const columnaSchema = (otros: readonly number[]) =>
  z
    .object({ orden: z.string(), encabezado: z.string(), dato: z.string(), formato: z.string(), obligatorio: z.boolean() })
    .superRefine((v: ColumnaValores, ctx) => {
      const error = (path: keyof ColumnaValores, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
      const orden = Number(v.orden)
      if (!entero(v.orden) || orden < LIMITES_REPORTE.ordenMin || orden > LIMITES_REPORTE.ordenMax) {
        error("orden", `El orden debe estar entre ${LIMITES_REPORTE.ordenMin} y ${LIMITES_REPORTE.ordenMax}.`)
      } else if (otros.includes(orden)) error("orden", `Ya hay una columna con el orden ${orden}.`)
      const encabezado = v.encabezado.trim()
      if (!encabezado) error("encabezado", required("El encabezado"))
      else if (encabezado.length > LIMITES_REPORTE.encabezadoMax) error("encabezado", maxLength(LIMITES_REPORTE.encabezadoMax, "El encabezado"))
      if (!v.dato) error("dato", "Elija el dato de la plataforma.")
      if (v.formato.length > LIMITES_REPORTE.formatoColumnaMax) error("formato", maxLength(LIMITES_REPORTE.formatoColumnaMax, "El formato"))
    })

const edadValida = (v: string) => entero(v) && Number(v) >= LIMITES_CALIDAD.edadMin && Number(v) <= LIMITES_CALIDAD.edadMax
const MENSAJE_EDAD = `Las edades deben estar entre ${LIMITES_CALIDAD.edadMin} y ${LIMITES_CALIDAD.edadMax}.`

/** Primer mensaje de error del borrador de parámetros de calidad (V830.23), o null si se puede guardar. */
export function errorCalidad(v: CalidadValores): string | null {
  if (!v.vigenteDesde) return "Indique la fecha de vigencia."
  const umbral = Number(v.umbral)
  if (!entero(v.umbral) || umbral < LIMITES_CALIDAD.umbralMin || umbral > LIMITES_CALIDAD.umbralMax) {
    return `El umbral de dirección repetida debe estar entre ${LIMITES_CALIDAD.umbralMin} y ${LIMITES_CALIDAD.umbralMax}.`
  }
  if (v.cortes.length === 0) return "Agregue al menos un corte."
  const nombres = new Set<string>()
  for (const c of v.cortes) {
    const nombre = c.nombre.trim()
    if (nombre.length < LIMITES_CALIDAD.corteNombreMin || nombre.length > LIMITES_CALIDAD.corteNombreMax) {
      return `El nombre del corte debe tener entre ${LIMITES_CALIDAD.corteNombreMin} y ${LIMITES_CALIDAD.corteNombreMax} caracteres.`
    }
    if (!c.mes) return "El mes debe estar entre 1 y 12."
    if (!entero(c.dia) || !diaExisteEnMes(Number(c.mes), Number(c.dia))) return "El día no existe en el mes elegido."
    const clave = nombre.toLowerCase()
    if (nombres.has(clave)) return "Ya hay un corte con ese nombre."
    nombres.add(clave)
  }
  if (v.edades.length === 0) return "Agregue al menos un límite de edad."
  const grados = new Set<string>()
  for (const e of v.edades) {
    if (!e.grado) return "Elija un grado de la lista."
    if (!edadValida(e.edadMinima) || !edadValida(e.edadMaxima)) return MENSAJE_EDAD
    if (Number(e.edadMinima) > Number(e.edadMaxima)) return "La edad mínima no puede ser mayor que la máxima."
    if (grados.has(e.grado)) return "El grado ya tiene un límite."
    grados.add(e.grado)
  }
  if (v.ciclos.length === 0) return "Agregue al menos un ciclo de adultos."
  const ciclos = new Set<string>()
  for (const c of v.ciclos) {
    if (!c.grado) return "Elija un ciclo de adultos (grados 21 a 26)."
    if (!edadValida(c.edadMinima)) return MENSAJE_EDAD
    if (ciclos.has(c.grado)) return "El ciclo ya tiene una edad mínima."
    ciclos.add(c.grado)
  }
  return null
}
