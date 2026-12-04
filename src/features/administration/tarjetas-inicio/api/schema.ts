import { z } from "zod"

import { maxLength, minLength, required } from "@/lib/forms/messages"

import {
  LIMITES,
  type Grafica,
  type IndicadorOpcion,
  type Tarjeta,
  type TarjetaConfig,
} from "@/features/administration/tarjetas-inicio/api/types"

/**
 * Valores del formulario: los niveles van como texto (se escriben a mano) y los opcionales como "" cuando no
 * aplican. Se convierten a `TarjetaConfig` al guardar con `toConfig`.
 */
export interface TarjetaFormValues {
  titulo: string
  ficha: string
  bloque: TarjetaConfig["bloque"]
  queMide: string
  indicador: string
  listado: string
  agruparPor: string
  filtrosFijos: string[]
  grafica: string
  mensaje: string
  textoFila: string
  detalleFila: string
  ordenLista: string
  agruparColumnasPor: string
  escalaColor: string
  estiloCifra: string
  estiloTendencia: string
  barras: string
  mostrarNivel: boolean
  nivelMedio: string
  nivelAlto: string
  mostrarVariacion: boolean
  compararCon: string
  mostrarComo: string
  lectura: string
  rotuloNivel: string
  roles: number[]
}

export function toFormValues(t: Tarjeta | null): TarjetaFormValues {
  return {
    titulo: t?.titulo ?? "",
    ficha: t?.ficha ?? "",
    bloque: t?.bloque ?? "INDICADORES",
    queMide: t?.queMide ?? "",
    indicador: t?.indicador ?? "",
    listado: t?.listado ?? "",
    agruparPor: t?.agruparPor ?? "",
    filtrosFijos: t?.filtrosFijos ?? [],
    grafica: t?.grafica ?? "",
    mensaje: t?.mensaje ?? "",
    textoFila: t?.textoFila ?? "",
    detalleFila: t?.detalleFila ?? "",
    ordenLista: t?.ordenLista ?? "",
    agruparColumnasPor: t?.agruparColumnasPor ?? "",
    escalaColor: t?.escalaColor ?? "RELATIVA",
    estiloCifra: t?.estiloCifra ?? "GRANDE",
    estiloTendencia: t?.estiloTendencia ?? "LINEA",
    barras: t?.barras ?? "NORMALES",
    mostrarNivel: t?.mostrarNivel ?? false,
    nivelMedio: t?.nivelMedio != null ? String(t.nivelMedio) : "",
    nivelAlto: t?.nivelAlto != null ? String(t.nivelAlto) : "",
    mostrarVariacion: t?.mostrarVariacion ?? false,
    compararCon: t?.compararCon ?? "",
    mostrarComo: t?.mostrarComo ?? "",
    lectura: t?.lectura ?? "",
    rotuloNivel: t?.rotuloNivel ?? "",
    roles: t?.roles ?? [],
  }
}

const vacioANull = (v: string) => (v.trim() === "" ? null : v.trim())

/** Solo se guarda lo que aplica a Qué mide y Gráfica: lo demás va en null. */
export function toConfig(v: TarjetaFormValues): TarjetaConfig {
  const indicador = v.queMide === "INDICADOR"
  const conteo = v.queMide === "CONTEO"
  const g = v.grafica as Grafica
  const nivel = v.mostrarNivel && indicador
  const variacion = v.mostrarVariacion && (g === "CIFRA_LINEA" || g === "CIFRA_BARRAS")
  return {
    titulo: v.titulo.trim(),
    ficha: v.ficha.trim(),
    bloque: v.bloque,
    queMide: v.queMide as TarjetaConfig["queMide"],
    indicador: indicador ? vacioANull(v.indicador) : null,
    listado: conteo ? vacioANull(v.listado) : null,
    agruparPor: g === "CIFRA_BARRAS" || g === "CIFRA_MAPA" ? vacioANull(v.agruparPor) : null,
    filtrosFijos: conteo ? v.filtrosFijos : [],
    grafica: g,
    mensaje: conteo ? vacioANull(v.mensaje) : null,
    textoFila: g === "CIFRA_LISTA" ? vacioANull(v.textoFila) : null,
    detalleFila: g === "CIFRA_LISTA" ? vacioANull(v.detalleFila) : null,
    ordenLista: g === "CIFRA_LISTA" ? (vacioANull(v.ordenLista) as TarjetaConfig["ordenLista"]) : null,
    agruparColumnasPor: g === "CIFRA_MAPA" ? vacioANull(v.agruparColumnasPor) : null,
    escalaColor: g === "CIFRA_MAPA" ? (v.escalaColor as TarjetaConfig["escalaColor"]) : null,
    estiloCifra: g === "CIFRA_LINEA" ? (v.estiloCifra as TarjetaConfig["estiloCifra"]) : null,
    estiloTendencia: g === "CIFRA_TENDENCIA" ? (v.estiloTendencia as TarjetaConfig["estiloTendencia"]) : null,
    barras: g === "CIFRA_BARRAS" ? (v.barras as TarjetaConfig["barras"]) : null,
    mostrarNivel: nivel,
    nivelMedio: nivel ? Number(v.nivelMedio.replace(",", ".")) : null,
    nivelAlto: nivel ? Number(v.nivelAlto.replace(",", ".")) : null,
    mostrarVariacion: variacion,
    compararCon: variacion ? (v.compararCon as TarjetaConfig["compararCon"]) : null,
    mostrarComo: variacion ? (v.mostrarComo as TarjetaConfig["mostrarComo"]) : null,
    lectura: nivel || variacion ? (v.lectura as TarjetaConfig["lectura"]) : null,
    rotuloNivel: nivel ? v.rotuloNivel.trim() : null,
    roles: v.roles,
  }
}

/** Gráficas que admite la combinación elegida (Sección 4.5, campo Gráfica). */
export function graficasPermitidas(
  queMide: TarjetaFormValues["queMide"],
  bloque: TarjetaFormValues["bloque"],
  indicador: IndicadorOpcion | undefined,
  conFecha: boolean,
): Grafica[] {
  if (bloque === "ATENCION") return ["CIFRA", "CIFRA_LISTA"]
  const todas: Grafica[] = ["CIFRA", "CIFRA_LINEA", "CIFRA_TENDENCIA", "CIFRA_BARRAS", "CIFRA_LISTA", "CIFRA_MAPA"]
  return todas.filter((g) => {
    if (g === "CIFRA_LINEA") return queMide === "INDICADOR" && indicador?.porcentaje !== false
    if (g === "CIFRA_LISTA") return queMide === "CONTEO"
    if (g === "CIFRA_TENDENCIA") return conFecha
    return true
  })
}

const PORCENTAJE = /^\d{1,3}([.,]\d)?$/

/** Reglas de la Sección 4.5; los obligatorios condicionales se revisan en `superRefine`. */
export const tarjetaFormSchema = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(1, required("El título"))
      .min(LIMITES.titulo.min, minLength(LIMITES.titulo.min, "El título"))
      .max(LIMITES.titulo.max, maxLength(LIMITES.titulo.max, "El título")),
    ficha: z
      .string()
      .trim()
      .min(1, required("La ficha", { femenino: true }))
      .min(LIMITES.ficha.min, minLength(LIMITES.ficha.min, "La ficha"))
      .max(LIMITES.ficha.max, maxLength(LIMITES.ficha.max, "La ficha")),
    bloque: z.enum(["ATENCION", "INDICADORES"]),
    queMide: z.string(),
    indicador: z.string(),
    listado: z.string(),
    agruparPor: z.string(),
    filtrosFijos: z.array(z.string()).max(LIMITES.filtros, `Hasta ${LIMITES.filtros} filtros fijos.`),
    grafica: z.string(),
    mensaje: z.string(),
    textoFila: z.string(),
    detalleFila: z.string(),
    ordenLista: z.string(),
    agruparColumnasPor: z.string(),
    escalaColor: z.string(),
    estiloCifra: z.string(),
    estiloTendencia: z.string(),
    barras: z.string(),
    mostrarNivel: z.boolean(),
    nivelMedio: z.string(),
    nivelAlto: z.string(),
    mostrarVariacion: z.boolean(),
    compararCon: z.string(),
    mostrarComo: z.string(),
    lectura: z.string(),
    rotuloNivel: z.string(),
    roles: z.array(z.number()),
  })
  .superRefine((v, ctx) => {
    const falta = (path: keyof TarjetaFormValues, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    if (!v.queMide) falta("queMide", required("Qué mide"))
    if (v.queMide === "INDICADOR" && !v.indicador) falta("indicador", required("El indicador"))
    if (v.queMide === "CONTEO" && !v.listado) falta("listado", required("El listado"))
    if (!v.grafica) falta("grafica", required("La gráfica", { femenino: true }))
    if (v.bloque === "ATENCION" && (v.queMide !== "CONTEO" || !["CIFRA", "CIFRA_LISTA"].includes(v.grafica)))
      falta("bloque", "Requiere su atención solo con Conteo de un listado y gráfica Cifra o Cifra con lista.")
    if (v.queMide === "CONTEO") {
      const m = v.mensaje.trim()
      if (!m) falta("mensaje", required("El mensaje bajo la cifra"))
      else if (m.length < LIMITES.mensaje.min) falta("mensaje", minLength(LIMITES.mensaje.min, "El mensaje"))
      else if (m.length > LIMITES.mensaje.max) falta("mensaje", maxLength(LIMITES.mensaje.max, "El mensaje"))
    }
    if (v.grafica === "CIFRA_BARRAS" && !v.agruparPor) falta("agruparPor", "Cifra con barras necesita Agrupar por.")
    if (v.grafica === "CIFRA_LISTA") {
      if (!v.textoFila) falta("textoFila", required("El texto de la fila"))
      if (!v.detalleFila) falta("detalleFila", required("El detalle de la fila"))
      if (!v.ordenLista) falta("ordenLista", required("El orden de la lista"))
    }
    if (v.grafica === "CIFRA_MAPA") {
      if (!v.agruparPor) falta("agruparPor", "Cifra con mapa de calor necesita Agrupar por (filas).")
      if (!v.agruparColumnasPor) falta("agruparColumnasPor", required("Agrupar columnas por"))
      else if (v.agruparColumnasPor === v.agruparPor)
        falta("agruparColumnasPor", "Debe ser distinta de la de las filas.")
    }
    const nivel = v.mostrarNivel && v.queMide === "INDICADOR"
    const variacion = v.mostrarVariacion && (v.grafica === "CIFRA_LINEA" || v.grafica === "CIFRA_BARRAS")
    if (nivel) {
      const medio = PORCENTAJE.test(v.nivelMedio) ? Number(v.nivelMedio.replace(",", ".")) : NaN
      const alto = PORCENTAJE.test(v.nivelAlto) ? Number(v.nivelAlto.replace(",", ".")) : NaN
      if (!v.nivelMedio) falta("nivelMedio", required("El Nivel Medio desde"))
      else if (!(medio >= 0 && medio <= 100)) falta("nivelMedio", "Escriba un porcentaje entre 0 y 100.")
      if (!v.nivelAlto) falta("nivelAlto", required("El Nivel Alto desde"))
      else if (!(alto >= 0 && alto <= 100)) falta("nivelAlto", "Escriba un porcentaje entre 0 y 100.")
      else if (medio >= alto) falta("nivelMedio", "Nivel Medio desde debe ser menor que Nivel Alto desde")
      const r = v.rotuloNivel.trim()
      if (!r) falta("rotuloNivel", required("El rótulo del nivel"))
      else if (r.length < LIMITES.rotulo.min) falta("rotuloNivel", minLength(LIMITES.rotulo.min, "El rótulo"))
      else if (r.length > LIMITES.rotulo.max) falta("rotuloNivel", maxLength(LIMITES.rotulo.max, "El rótulo"))
    }
    if (variacion) {
      if (!v.compararCon) falta("compararCon", required("Comparar con"))
      if (!v.mostrarComo) falta("mostrarComo", required("Mostrar como"))
    }
    if ((nivel || variacion) && !v.lectura) falta("lectura", required("La lectura de la cifra", { femenino: true }))
  })

/** Lo que cambia lo que mide una tarjeta publicada (Regla 55): pide confirmación. */
export function cambiaLoQueMide(a: TarjetaConfig, b: TarjetaConfig) {
  return (
    a.queMide !== b.queMide ||
    a.indicador !== b.indicador ||
    a.listado !== b.listado ||
    a.agruparPor !== b.agruparPor ||
    JSON.stringify([...a.filtrosFijos].sort()) !== JSON.stringify([...b.filtrosFijos].sort())
  )
}
