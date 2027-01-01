export interface CorteCalidadOpcion {
  nombre: string
  mes: number
  dia: number
  /** `YYYY-MM-DD` en el año del período. */
  fecha: string
}

export interface CortesCalidad {
  hayVersion: boolean
  version: string | null
  cortes: CorteCalidadOpcion[]
}

/** Fila de `GET /informes-reportes/calidad/parametros` (V830.24, `fn_calidad_parametro_cortes`): el JSONB viene en `parametros`. */
interface CortesCalidadRow {
  hay_version: boolean
  version: string | null
  cortes: { nombre: string; mes: number | string; dia: number | string; fecha: string }[] | null
}

export const MENSAJE_SIN_PARAMETROS = "No hay parámetros de calidad vigentes. Pida al Superadministrador que los configure."

export function toCortesCalidad(fila: object): CortesCalidad {
  const registro = fila as { parametros?: CortesCalidadRow | string }
  const valor = registro.parametros ?? (fila as CortesCalidadRow)
  const row: CortesCalidadRow = typeof valor === "string" ? JSON.parse(valor) : valor
  return {
    hayVersion: Boolean(row.hay_version),
    version: row.version ?? null,
    cortes: (row.cortes ?? []).map((c) => ({ nombre: c.nombre, mes: Number(c.mes), dia: Number(c.dia), fecha: c.fecha.slice(0, 10) })),
  }
}

const aFechaLegible = (fecha: string) => fecha.split("-").reverse().join("/")

/** Opciones del selector Corte: el valor es la fecha del corte en el año del período. */
export const opcionesCorte = (cortes: readonly CorteCalidadOpcion[]) =>
  cortes.map((c) => ({ value: c.fecha, label: `${c.nombre} · ${aFechaLegible(c.fecha)}` }))

/** El corte elegido solo vale si sigue entre los de la versión Activa del período. */
export const corteElegido = (cortes: readonly CorteCalidadOpcion[], elegido: string | undefined) =>
  cortes.find((c) => c.fecha === elegido)?.fecha ?? ""

/** Generar necesita período y una versión Activa de parámetros. */
export const puedeGenerarCalidad = ({ periodo, hayVersion }: { periodo: number | undefined; hayVersion: boolean }) => Boolean(periodo) && hayVersion

export const motivoSinGenerarCalidad = ({ periodo, hayVersion }: { periodo: number | undefined; hayVersion: boolean }) =>
  !hayVersion ? MENSAJE_SIN_PARAMETROS : !periodo ? "Elija el período académico primero" : null
