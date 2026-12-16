/**
 * Ayudas para armar las tarjetas de los mocks del Inicio con la forma del back (`TarjetaRow`,
 * docs/inicio/contrato-back.md). Cada rol vive en su archivo `tarjetas-<rol>.ts` y exporta un `RolInicioMock`.
 */
import type { GraficaRow, ListaRowItem, TarjetaRow } from "@/features/inicio/api/rows"
import { textosDelPrototipo } from "@/mocks/db/inicio/textos-prototipo"

/** Ver ↗ hacia el desglose del indicador (H.1.IND.*). */
export const verDesglose = (codigo: string) => ({
  ruta: `/app/inicio/desglose/${codigo}`,
  destino: "Desglose del indicador",
  filtros: null,
})

/** Ver ↗ hacia la vista de origen con el filtro aplicado. */
export const verVista = (ruta: string, destino: string, filtros: Record<string, unknown> | null = null) => ({ ruta, destino, filtros })

/** Lista corta (patrón 4): a lo sumo 5 ítems; `total` puede ser mayor («Mostrando 5 de M»). */
export const lista = (total: number, items: (Partial<ListaRowItem> & Pick<ListaRowItem, "texto">)[]) => ({
  total,
  items: items.slice(0, 5).map((i) => ({ detalle: null, fecha: null, ruta: null, ...i })),
})

export const SEMANAS = ["Semana 1", "Semana 2", "Semana 3", "Semana 4", "Semana 5", "Semana 6"]

/** Tarjeta con los valores por defecto; cada entrada pisa solo lo suyo. */
export function tarjeta(t: Partial<TarjetaRow> & Pick<TarjetaRow, "codigo" | "titulo" | "patron">): TarjetaRow {
  const base: TarjetaRow = {
    ficha: null,
    ver: null,
    ampliar: false,
    engranaje: null,
    linea_grupo: null,
    estado: "CON_DATOS",
    estado_mensaje: null,
    estado_accion: null,
    aviso_periodo: null,
    aviso_escalas: false,
    marca: null,
    cifras: [],
    variacion: null,
    nivel: null,
    grafica: null,
    lista: null,
    ...t,
  }
  const conColor = conTiposDeValoracion(base)
  // Lo que define el prototipo manda: la ficha del ⓘ (también en Requiere su atención) y el mensaje bajo la cifra.
  const p = textosDelPrototipo(t.titulo)
  if (!p) return conColor
  const [primera, ...resto] = conColor.cifras
  return {
    ...conColor,
    ficha: p.ficha ? { que_mide: p.ficha, como_se_lee: "", como_se_calcula: "" } : base.ficha,
    cifras: primera && primera.mensaje == null && p.msg ? [{ ...primera, mensaje: p.msg }, ...resto] : conColor.cifras,
  }
}

/** Nombres de valoración de la escala del mock (Regla 46): aprobatorias y no aprobatorias. */
const APROBATORIAS = new Set(["Superior", "Alto", "Básico", "Aprobatoria", "Desempeño superior", "Desempeño alto", "Desempeño básico"])
const NO_APROBATORIAS = new Set(["Bajo", "No aprobatoria", "Desempeño bajo"])

/** Marca el tipo de valoración de las series y la escala desfavorable de los mapas de ausentismo. */
function conTiposDeValoracion(t: TarjetaRow): TarjetaRow {
  const g = t.grafica
  if (!g) return t
  const esValoracion = g.series.length > 1 && g.series.every((s) => APROBATORIAS.has(s.nombre) || NO_APROBATORIAS.has(s.nombre))
  return {
    ...t,
    grafica: {
      ...g,
      series: esValoracion
        ? g.series.map((s) => ({ ...s, tipo: APROBATORIAS.has(s.nombre) ? ("APROBATORIA" as const) : ("NO_APROBATORIA" as const) }))
        : g.series,
      escala_mapa: g.tipo === "MAPA_CALOR" && /ausentismo/i.test(t.titulo) ? "DESFAVORABLE" : g.escala_mapa,
      niveles: nivelesDeBarras(t),
    },
  }
}

/**
 * Nivel de cada barra con los umbrales de la tarjeta, solo si la barra mide el mismo porcentaje (serie «% …», p. ej.
 * eficiencia por sede); una barra de conteos (estudiantes con deserción) no se compara con un umbral de porcentaje.
 */
export function nivelesDeBarras(t: TarjetaRow) {
  const g = t.grafica
  if (!t.nivel || !g || g.tipo !== "BARRAS" || g.series.length !== 1 || !g.series[0].nombre.startsWith("%")) return null
  const { umbral_medio: medio, umbral_alto: alto } = t.nivel
  return g.valores.map(([v]) => (v == null ? null : v >= alto ? ("ALTO" as const) : v >= medio ? ("MEDIO" as const) : ("BAJO" as const)))
}

export const pct = (valor: number, mensaje: string, estilo: "GRANDE" | "ANILLO" = "GRANDE") => ({
  valor,
  unidad: "PORCENTAJE" as const,
  texto: null,
  estilo,
  mensaje,
})

export const cant = (valor: number, mensaje: string | null) => ({
  valor,
  unidad: "CANTIDAD" as const,
  texto: null,
  estilo: "GRANDE" as const,
  mensaje,
})

/** Promedio en la escala del establecimiento («3,8»). */
export const promedio = (valor: number, mensaje: string) => ({ ...cant(valor, mensaje), unidad: "PROMEDIO" as const })

/** Valoración de cada barra («4,1 · Alto»). */
export const conValoraciones = (g: GraficaRow, nombres: string[]): GraficaRow => ({
  ...g,
  valoraciones: nombres.map((nombre) => ({ nombre, tipo: NO_APROBATORIAS.has(nombre) ? ("NO_APROBATORIA" as const) : ("APROBATORIA" as const) })),
})

export const nivel = (
  rotulo: string,
  valor: "BAJO" | "MEDIO" | "ALTO",
  textoLectura: string,
  lectura: "MAYOR_MEJOR" | "MAYOR_PEOR" | "SIN_JUICIO" = "MAYOR_MEJOR",
  umbralMedio = 70,
  umbralAlto = 90,
) => ({ rotulo, valor, lectura, texto_lectura: textoLectura, umbral_medio: umbralMedio, umbral_alto: umbralAlto })

export const ficha = (queMide: string, comoSeLee: string, comoSeCalcula: string) => ({
  que_mide: queMide,
  como_se_lee: comoSeLee,
  como_se_calcula: comoSeCalcula,
})

export const barras = (
  categorias: string[],
  series: string[],
  valores: number[][],
  tipo: "BARRAS" | "BARRAS_APILADAS" = series.length > 1 ? "BARRAS_APILADAS" : "BARRAS",
  titulo: string | null = null,
): GraficaRow => ({
  tipo,
  titulo,
  series: series.map((nombre, i) => ({ id: `s${i}`, nombre, tono: i + 1 })),
  categorias,
  columnas: null,
  valores,
  escala_mapa: null,
})

export const linea = (categorias: string[], series: string[], valores: number[][], tipo: "LINEA" | "AREA" = "LINEA"): GraficaRow => ({
  tipo,
  titulo: null,
  series: series.map((nombre, i) => ({ id: `s${i}`, nombre, tono: i + 1 })),
  categorias,
  columnas: null,
  valores,
  escala_mapa: null,
})
