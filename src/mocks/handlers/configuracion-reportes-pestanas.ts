import { delay, http, HttpResponse } from "msw"

import {
  archivosMarcaAguaDb,
  definicionesDocumentosDb,
  LIBRO_NUEVO_CADA_MOCK,
  REINICIO_NUMERACION_MOCK,
  type AjusteDetalleMock,
  type DefinicionDocumentoMock,
} from "@/mocks/db/configuracion-reportes/detalle-documentos"

/**
 * Presentación, Numeración y Opciones del detalle de un documento (sso V830.5) con las validaciones y los mensajes de
 * V830.4 sobre el cuerpo del PUT; además modelos-opciones, la subida de la marca de agua y las listas de valores de la numeración.
 */
const BASE = "*/api/eval-col/configuracion-reportes/documentos/:id"
const MAX_MARCA_BYTES = 2 * 1024 * 1024

interface Rechazo {
  message: string
  status: number
}

export interface PresentacionBody {
  MARCA_AGUA?: number | null
  MARGEN_MM?: number | null
  FK_MODELO?: number | null
}

export interface NumeracionBody {
  LIBRO_EN_CURSO?: number | null
  SIGUIENTE_FOLIO?: number | null
  LIBRO_NUEVO_CADA?: string | null
  SIGUIENTE_NUMERO?: number | null
  PREFIJO?: string | null
  REINICIO?: string | null
}

export interface PestanasBody {
  PRESENTACION?: PresentacionBody | null
  NUMERACION?: NumeracionBody | null
  OPCIONES?: { CODIGO?: string; VALOR?: unknown }[] | null
}

const rows = <T>(data: T[]) => HttpResponse.json({ rows: data, outParams: {} })
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
const nombreLista = (lista: { valor: string; nombre: string }[], valor: string | null | undefined) => lista.find((v) => v.valor === valor)?.nombre ?? null
const rango = (n: number | null | undefined, min: number, max: number) => n != null && Number.isInteger(n) && n >= min && n <= max
const rechazo = (message: string): Rechazo => ({ message, status: 400 })
const folioCon3Cifras = (n: number) => (n >= 1000 ? String(n) : String(n).padStart(3, "0"))

const activos = (def: DefinicionDocumentoMock) => (def.presentacion?.modelos ?? []).filter((m) => m.activo)

export function filaPresentacion(def: DefinicionDocumentoMock, ajuste: AjusteDetalleMock) {
  const base = def.presentacion
  if (!base || !def.pestanas.includes("PRESENTACION")) return { admite: false }
  const modelos = activos(def)
  const propio = ajuste.presentacion
  const fk = propio ? propio.fkModelo : (modelos.find((m) => m.predeterminado)?.id ?? null)
  const marca = propio?.marcaAgua ?? null
  return {
    admite: true,
    ajustable: true,
    ajustado: propio != null,
    admite_margenes: base.margenes,
    requiere_modelo: base.modelos.length > 0,
    marca_agua: marca,
    marca_agua_nombre: marca != null ? (archivosMarcaAguaDb[marca] ?? "marca-agua.png") : null,
    margen_mm: base.margenes ? (propio?.margenMm ?? base.margenBase) : null,
    margen_base_mm: base.margenes ? base.margenBase : null,
    fk_modelo: fk,
    modelo: modelos.find((m) => m.id === fk)?.nombre ?? null,
    modelos: modelos.map((m) => ({ id: m.id, nombre: m.nombre, predeterminado: m.predeterminado })),
    tamanio_papel: "Carta",
    orientacion: "Vertical",
  }
}

export function filaNumeracion(def: DefinicionDocumentoMock, ajuste: AjusteDetalleMock) {
  const base = def.numeracion
  if (!base || !def.pestanas.includes("NUMERACION")) return { admite: false }
  const propio = ajuste.numeracion ?? {}
  const comun = { admite: true, ajustable: true, ajustado: ajuste.numeracion != null, tipo: base.tipo }
  if (base.tipo === "LIBRO") {
    const libro = Number(propio.libro ?? base.libro)
    const libroNuevoCada = String(propio.libroNuevoCada ?? base.libroNuevoCada)
    return {
      ...comun,
      libro_en_curso: libro,
      siguiente_folio: Number(propio.folio ?? base.folio),
      ultimo_folio: libro === base.libro ? base.ultimoFolio : null,
      libro_nuevo_cada: libroNuevoCada,
      libro_nuevo_cada_nombre: nombreLista(LIBRO_NUEVO_CADA_MOCK, libroNuevoCada),
    }
  }
  const reinicio = String(propio.reinicio ?? base.reinicio)
  const prefijo = String(propio.prefijo ?? base.prefijo)
  return {
    ...comun,
    siguiente_numero: Number(propio.numero ?? base.numero),
    ultimo_numero: base.ultimoNumero,
    ultimo_texto: base.ultimoTexto,
    prefijo: prefijo || null,
    reinicio,
    reinicio_nombre: nombreLista(REINICIO_NUMERACION_MOCK, reinicio),
  }
}

export function filaOpciones(def: DefinicionDocumentoMock, ajuste: AjusteDetalleMock) {
  if (!def.opciones || !def.pestanas.includes("OPCIONES")) return { admite: false }
  return {
    admite: true,
    ajustable: true,
    ajustado: ajuste.opciones != null,
    opciones: def.opciones.map((o) => ({
      codigo: o.codigo,
      etiqueta: o.etiqueta,
      enfoque: o.enfoque,
      valor_base: o.defecto,
      valor: ajuste.opciones?.[o.codigo] ?? o.defecto,
    })),
  }
}

function validarPresentacion(nombre: string, def: DefinicionDocumentoMock, p: PresentacionBody): Rechazo | null {
  const base = def.presentacion
  if (!base || !def.pestanas.includes("PRESENTACION")) return rechazo(`El documento "${nombre}" no tiene la pestaña Presentación.`)
  if (p.MARGEN_MM != null) {
    if (!base.margenes) return rechazo(`"${nombre}" no admite márgenes.`)
    if (!rango(p.MARGEN_MM, 5, 40)) return rechazo("El margen debe estar entre 5 y 40 mm.")
  }
  if (p.MARCA_AGUA != null && !(p.MARCA_AGUA in archivosMarcaAguaDb)) return rechazo("El archivo de la marca de agua no se encontró; vuelva a cargarlo.")
  const requiere = base.modelos.length > 0
  if (requiere && p.FK_MODELO == null) return rechazo("Elija el modelo gráfico del documento.")
  if (!requiere && p.FK_MODELO != null) return rechazo("El documento no usa modelo gráfico.")
  if (p.FK_MODELO != null && !activos(def).some((m) => m.id === p.FK_MODELO)) return rechazo("Elija un modelo gráfico activo del documento.")
  return null
}

function validarNumeracion(nombre: string, def: DefinicionDocumentoMock, n: NumeracionBody): Rechazo | null {
  const base = def.numeracion
  if (!base || !def.pestanas.includes("NUMERACION")) return rechazo(`El documento "${nombre}" no tiene la pestaña Numeración.`)
  const llevaLibro = n.LIBRO_EN_CURSO != null || n.SIGUIENTE_FOLIO != null || n.LIBRO_NUEVO_CADA != null
  const llevaNumero = n.SIGUIENTE_NUMERO != null || n.PREFIJO != null || n.REINICIO != null
  if (base.tipo === "LIBRO" && llevaNumero) return rechazo(`"${nombre}" se numera por libro y folio: no lleva número, prefijo ni reinicio.`)
  if (base.tipo === "NUMERO" && llevaLibro) return rechazo(`"${nombre}" se numera con un número propio: no lleva libro ni folio.`)

  if (base.tipo === "LIBRO") {
    if (n.LIBRO_EN_CURSO == null) return rechazo("Indique el libro en curso.")
    if (n.SIGUIENTE_FOLIO == null) return rechazo("Indique el siguiente folio.")
    if (!n.LIBRO_NUEVO_CADA) return rechazo("Elija cuándo se abre un libro nuevo.")
    if (!rango(n.LIBRO_EN_CURSO, 1, 999)) return rechazo("El libro en curso debe estar entre 1 y 999.")
    if (!rango(n.SIGUIENTE_FOLIO, 1, 9999)) return rechazo("El siguiente folio debe estar entre 1 y 9999.")
    if (!LIBRO_NUEVO_CADA_MOCK.some((v) => v.valor === n.LIBRO_NUEVO_CADA)) {
      return rechazo(`Elija cuándo se abre un libro nuevo: el valor "${n.LIBRO_NUEVO_CADA}" no es válido.`)
    }
    if (base.ultimoFolio != null && n.LIBRO_EN_CURSO === base.libro && n.SIGUIENTE_FOLIO <= base.ultimoFolio) {
      return rechazo(`El siguiente folio debe ser mayor que ${folioCon3Cifras(base.ultimoFolio)}, el último emitido en el Libro ${n.LIBRO_EN_CURSO}.`)
    }
    return null
  }
  if (n.SIGUIENTE_NUMERO == null) return rechazo("Indique el siguiente número.")
  if (!n.REINICIO) return rechazo("Elija cuándo se reinicia la numeración.")
  if (!rango(n.SIGUIENTE_NUMERO, 1, 999999)) return rechazo("El siguiente número debe estar entre 1 y 999999.")
  if (n.PREFIJO && !/^[A-Za-z0-9-]{1,10}$/.test(n.PREFIJO)) {
    return rechazo("El prefijo admite solo letras, números y guion, sin espacios, hasta 10 caracteres.")
  }
  if (!REINICIO_NUMERACION_MOCK.some((v) => v.valor === n.REINICIO)) {
    return rechazo(`Elija cuándo se reinicia la numeración: el valor "${n.REINICIO}" no es válido.`)
  }
  if (base.ultimoNumero != null && n.SIGUIENTE_NUMERO <= base.ultimoNumero) {
    return rechazo(`El siguiente número debe ser mayor que ${base.ultimoNumero}, el último emitido (${base.ultimoTexto ?? base.ultimoNumero}).`)
  }
  return null
}

function validarOpciones(nombre: string, def: DefinicionDocumentoMock, lista: NonNullable<PestanasBody["OPCIONES"]>): Rechazo | null {
  if (!def.opciones || !def.pestanas.includes("OPCIONES")) return rechazo(`El documento "${nombre}" no tiene la pestaña Opciones.`)
  if (!Array.isArray(lista)) return rechazo("Las opciones deben enviarse como una lista.")
  for (const o of lista) {
    if (!o.CODIGO || !def.opciones.some((b) => b.codigo === o.CODIGO)) return rechazo(`La opción "${o.CODIGO ?? "(vacía)"}" no corresponde al documento.`)
    if (typeof o.VALOR !== "boolean") return rechazo(`La opción "${o.CODIGO}" solo admite Sí o No.`)
  }
  if (new Set(lista.map((o) => o.CODIGO)).size !== lista.length) return rechazo("Una opción no puede repetirse.")
  return null
}

/** Rechazo de la primera sección que no cumple (presentación, numeración, opciones), o null. */
export function validarPestanasGuardar(nombre: string, def: DefinicionDocumentoMock, body: PestanasBody): Rechazo | null {
  if (body.PRESENTACION != null) {
    const r = validarPresentacion(nombre, def, body.PRESENTACION)
    if (r) return r
  }
  if (body.NUMERACION != null) {
    const r = validarNumeracion(nombre, def, body.NUMERACION)
    if (r) return r
  }
  return body.OPCIONES != null ? validarOpciones(nombre, def, body.OPCIONES) : null
}

/** Aplica al ajuste lo que el PUT ya validó. */
export function aplicarPestanas(nuevas: AjusteDetalleMock, def: DefinicionDocumentoMock, body: PestanasBody) {
  if (body.PRESENTACION != null) {
    nuevas.presentacion = {
      marcaAgua: body.PRESENTACION.MARCA_AGUA ?? null,
      margenMm: body.PRESENTACION.MARGEN_MM ?? null,
      fkModelo: body.PRESENTACION.FK_MODELO ?? null,
    }
  }
  if (body.NUMERACION != null) {
    const n = body.NUMERACION
    nuevas.numeracion =
      def.numeracion?.tipo === "LIBRO"
        ? { libro: n.LIBRO_EN_CURSO!, folio: n.SIGUIENTE_FOLIO!, libroNuevoCada: n.LIBRO_NUEVO_CADA! }
        : { numero: n.SIGUIENTE_NUMERO!, prefijo: n.PREFIJO ?? "", reinicio: n.REINICIO! }
  }
  if (body.OPCIONES != null) {
    nuevas.opciones = { ...nuevas.opciones, ...Object.fromEntries(body.OPCIONES.map((o) => [o.CODIGO!, o.VALOR as boolean])) }
  }
}

let siguienteArchivo = 9000

export const configuracionReportesPestanasHandlers = [
  http.get(`${BASE}/modelos-opciones`, async ({ params }) => {
    await delay(100)
    const def = definicionesDocumentosDb[Number(params.id)]
    const modelos = (def?.presentacion?.modelos ?? []).filter((m) => m.activo)
    modelos.sort((a, b) => Number(b.predeterminado) - Number(a.predeterminado) || a.nombre.localeCompare(b.nombre))
    return rows(modelos.map((m) => ({ id: m.id, nombre: m.nombre, predeterminado: m.predeterminado })))
  }),

  http.post("*/api/files/eval-col/configuracion-reportes/documentos/:id/marca-agua", async ({ request }) => {
    await delay(200)
    const archivo = (await request.formData()).get("ARCHIVO")
    if (!(archivo instanceof File)) return error("Adjunte el archivo en el campo ARCHIVO.")
    if (!archivo.name.toLowerCase().endsWith(".png")) return error("El archivo de la marca de agua debe ser un PNG.")
    if (archivo.size > MAX_MARCA_BYTES) return error("El archivo de la marca de agua no puede pesar más de 2 MB.")
    siguienteArchivo += 1
    archivosMarcaAguaDb[siguienteArchivo] = archivo.name
    return rows([{ pk_tarchivo: siguienteArchivo }])
  }),

  http.get("*/api/eval-col/select/LIBRO_NUEVO_CADA", async () => {
    await delay(60)
    return rows(LIBRO_NUEVO_CADA_MOCK.map((v, i) => ({ pk_lista_valor: 8100 + i, nombre: v.nombre, valor: v.valor, accion: null })))
  }),

  http.get("*/api/eval-col/select/REINICIO_NUMERACION", async () => {
    await delay(60)
    return rows(REINICIO_NUMERACION_MOCK.map((v, i) => ({ pk_lista_valor: 8200 + i, nombre: v.nombre, valor: v.valor, accion: null })))
  }),
]
