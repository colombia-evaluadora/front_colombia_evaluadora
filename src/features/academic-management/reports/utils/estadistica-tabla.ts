import type {
  FilaTablaEstadistica,
  FilaTransicion,
  NodoEstadistica,
  TramoDistribucion,
} from "@/features/academic-management/reports/api/types/estadistica"

export interface FilaVisible {
  nodo: NodoEstadistica
  profundidad: number
  tieneHijos: boolean
  abierto: boolean
}

const numero = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 2 })
const entero = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 })
const porcentaje = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 })

/** «4 · 13 %»: cantidad y porcentaje de un tramo de la distribución. */
export function formatoCantidadPct(tramo: Pick<TramoDistribucion, "cantidad" | "porcentaje"> | undefined): string {
  if (!tramo) return "0 · 0 %"
  return `${entero.format(tramo.cantidad)} · ${porcentaje.format(tramo.porcentaje)} %`
}

/** Promedio homologado; con escala no numérica se muestra la valoración (y su símbolo si lo hay). */
export function formatoPromedio(fila: Pick<FilaTablaEstadistica, "promedio" | "esNumerico" | "promedioValoracion" | "promedioSimbolo">): string {
  if (!fila.esNumerico) return fila.promedioSimbolo ?? fila.promedioValoracion ?? "—"
  return fila.promedio == null ? "—" : numero.format(fila.promedio)
}

export const formatoPorcentaje = (valor: number | null): string => (valor == null ? "—" : `${porcentaje.format(valor)} %`)

/** Promedio de un extremo de la transición; con escala no numérica, en % como en el reporte. */
export function formatoPromedioTransicion(fila: FilaTransicion, extremo: "inicial" | "final"): string {
  const [nota, pct] =
    extremo === "inicial" ? [fila.promedioInicial, fila.promedioInicialPct] : [fila.promedioFinal, fila.promedioFinalPct]
  if (fila.esNumerico && nota != null) return numero.format(nota)
  return formatoPorcentaje(pct)
}

/** Cabeceras de la transición: nombran el período si todos los grupos comparan los mismos; si no, primero y último. */
export function cabecerasTransicion(filas: FilaTransicion[], abreviar: (nombre: string) => string, dosPeriodos: boolean) {
  const comun = (nombres: string[]) => (new Set(nombres).size === 1 ? abreviar(nombres[0]) : null)
  const inicial = comun(filas.map((f) => f.periodoInicial))
  const final = comun(filas.map((f) => f.periodoFinal))
  return {
    promedioInicial: inicial ? `Promedio ${inicial}` : "Prom. primer período",
    promedioFinal: final ? `Promedio ${final}` : "Prom. último período",
    // Con más de dos períodos la cuenta suma varios pares y ya no es la del primero.
    noAprobatorios: dosPeriodos && inicial ? `No aprob. en ${inicial}` : "No aprobatorios",
  }
}

export const formatoEntero = (valor: number): string => entero.format(valor)

/** Una clave estable por fila: sus etiquetas hasta su nivel. */
export const claveFila = (fila: FilaTablaEstadistica): string =>
  `${fila.nivel}|${fila.etiquetas.slice(0, Math.max(fila.nivel, 1)).join("|")}`

/** Separa el total (nivel 0) y cuelga cada fila de la que comparte su prefijo de etiquetas: el orden en que llegan no
 *  garantiza que un hijo siga a su padre. */
export function armarArbol(filas: FilaTablaEstadistica[]): { raices: NodoEstadistica[]; total: FilaTablaEstadistica | null } {
  const raices: NodoEstadistica[] = []
  const nodos = new Map<string, NodoEstadistica>()
  const total = filas.find((f) => f.nivel === 0) ?? null
  for (const fila of filas.filter((f) => f.nivel > 0).sort((a, b) => a.nivel - b.nivel)) {
    const nodo: NodoEstadistica = { clave: claveFila(fila), fila, hijos: [] }
    nodos.set(nodo.clave, nodo)
    const padre = nodos.get(`${fila.nivel - 1}|${fila.etiquetas.slice(0, fila.nivel - 1).join("|")}`)
    if (padre) padre.hijos.push(nodo)
    else raices.push(nodo)
  }
  return { raices, total }
}

/** Filas a pintar: los hijos solo si su padre está abierto. */
export function aplanarArbol(raices: NodoEstadistica[], cerrados: ReadonlySet<string>): FilaVisible[] {
  const salida: FilaVisible[] = []
  const recorrer = (nodos: NodoEstadistica[], profundidad: number) => {
    for (const nodo of nodos) {
      const abierto = !cerrados.has(nodo.clave)
      salida.push({ nodo, profundidad, tieneHijos: nodo.hijos.length > 0, abierto })
      if (abierto) recorrer(nodo.hijos, profundidad + 1)
    }
  }
  recorrer(raices, 0)
  return salida
}

/** Columnas de valoración de la escala: la unión de las que traen las filas, conservando el orden de la escala. */
export function columnasValoracion(filas: FilaTablaEstadistica[]): string[] {
  const columnas: string[] = []
  for (const fila of filas) {
    let ultimo = -1
    for (const { valoracion } of fila.distribucion) {
      const existente = columnas.indexOf(valoracion)
      if (existente >= 0) ultimo = existente
      else {
        columnas.splice(ultimo + 1, 0, valoracion)
        ultimo += 1
      }
    }
  }
  return columnas
}

/** Máximo de niveles de una agrupación: viene en el `extra` de su opción. */
export function nivelesMaximos(extra: Record<string, unknown> | undefined): number {
  const max = Number(extra?.max_niveles)
  return Number.isFinite(max) && max > 0 ? Math.floor(max) : 1
}

/** Niveles efectivos, raíz incluida: entre 1 y el máximo; sin valor, un nivel de detalle. */
export function nivelesEfectivos(elegido: number | undefined, maximo: number): number {
  if (elegido == null || !Number.isFinite(elegido)) return Math.min(2, maximo)
  return Math.min(Math.max(Math.trunc(elegido), 1), maximo)
}

// Espejo de `fn_estadistica_cadena` del backend: los niveles bajo el primero de cada agrupación.
const NIVELES_INFERIORES: Record<string, string[]> = {
  GRADO: ["Grupo"],
  NIVEL: ["Grado", "Grupo"],
  SEDE: ["Jornada", "Nivel", "Grado", "Grupo"],
  JORNADA: ["Nivel", "Grado", "Grupo"],
  AREA: ["Grado", "Grupo"],
  PERIODO_EVALUACION: ["Grado", "Grupo"],
  ESTABLECIMIENTO: ["Sede", "Jornada", "Nivel", "Grado", "Grupo"],
}

/** Cabecera de la primera columna: en desglose, la cadena de niveles mostrados («Nivel › Grado»). */
export function cabeceraAgrupacion(valor: string, nombre: string, desglosada: boolean, niveles: number): string {
  if (!desglosada) return nombre
  const primero = valor === "NIVEL" ? "Nivel" : nombre
  return [primero, ...(NIVELES_INFERIORES[valor] ?? [])].slice(0, niveles).join(" › ")
}

/** Géneros presentes en la tabla, en el orden en que llegan, para sus columnas. */
export function generosPresentes(filas: FilaTablaEstadistica[]): string[] {
  const generos: string[] = []
  for (const fila of filas) for (const g of fila.porGenero) if (!generos.includes(g.genero)) generos.push(g.genero)
  return generos
}
