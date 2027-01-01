import type { SeccionesModificadas } from "@/features/configuracion-reportes/api/rows"
import type {
  BorradorDocumento,
  BorradorNumeracion,
  BorradorPresentacion,
  DocumentoDetalle,
  NumeracionDocumento,
  PestanaDocumento,
  PresentacionDocumento,
} from "@/features/configuracion-reportes/api/types"

export const MARGEN_MIN = 5
export const MARGEN_MAX = 40
export const LIBRO_MAX = 999
export const FOLIO_MAX = 9999
export const NUMERO_MAX = 999999
export const PREFIJO_MAX = 10

export type CampoPresentacion = "marcaAgua" | "margenMm" | "fkModelo"
export type CampoNumeracion = "libroEnCurso" | "siguienteFolio" | "libroNuevoCada" | "siguienteNumero" | "prefijo" | "reinicio"
export type ErroresPestana<T extends string> = Partial<Record<T, string>>

const MENSAJE_PREFIJO = "El prefijo admite solo letras, números y guion, sin espacios, hasta 10 caracteres."
const PATRON_PREFIJO = /^[A-Za-z0-9-]*$/

/** Los folios de tres cifras llevan ceros a la izquierda, como los muestra el back («064»). */
export const formatoFolio = (folio: number) => (folio >= 1000 ? String(folio) : String(folio).padStart(3, "0"))

const esEntero = (texto: string) => /^\d+$/.test(texto.trim())

const fueraDeRango = (texto: string, minimo: number, maximo: number) => Number(texto) < minimo || Number(texto) > maximo

/** Las mismas reglas y mensajes del back (V830.4) sobre márgenes y modelo; el archivo de la marca lo valida la subida. */
export function validarPresentacion(base: PresentacionDocumento, borrador: BorradorPresentacion): ErroresPestana<CampoPresentacion> {
  const errores: ErroresPestana<CampoPresentacion> = {}
  const margen = borrador.margenMm.trim()
  if (base.admiteMargenes && margen !== "") {
    if (!esEntero(margen)) errores.margenMm = "El margen debe ser un número entero de milímetros."
    else if (fueraDeRango(margen, MARGEN_MIN, MARGEN_MAX)) errores.margenMm = `El margen debe estar entre ${MARGEN_MIN} y ${MARGEN_MAX} mm.`
  }
  if (base.requiereModelo && borrador.fkModelo == null) errores.fkModelo = "Elija el modelo gráfico del documento."
  return errores
}

/**
 * Rangos, obligatorios, prefijo y el mínimo (último emitido + 1) con los textos del back (V830.4). El último emitido que
 * trae el detalle es el del libro en curso y el del reinicio guardados: si el usuario los cambia, el mínimo lo decide el back.
 */
export function validarNumeracion(base: NumeracionDocumento, borrador: BorradorNumeracion): ErroresPestana<CampoNumeracion> {
  const errores: ErroresPestana<CampoNumeracion> = {}
  if (borrador.tipo === "LIBRO") {
    if (borrador.libroEnCurso.trim() === "") errores.libroEnCurso = "Indique el libro en curso."
    else if (!esEntero(borrador.libroEnCurso)) errores.libroEnCurso = "El libro en curso debe ser un número entero."
    else if (fueraDeRango(borrador.libroEnCurso, 1, LIBRO_MAX)) errores.libroEnCurso = `El libro en curso debe estar entre 1 y ${LIBRO_MAX}.`

    const folio = Number(borrador.siguienteFolio)
    if (borrador.siguienteFolio.trim() === "") errores.siguienteFolio = "Indique el siguiente folio."
    else if (!esEntero(borrador.siguienteFolio)) errores.siguienteFolio = "El siguiente folio debe ser un número entero."
    else if (fueraDeRango(borrador.siguienteFolio, 1, FOLIO_MAX)) errores.siguienteFolio = `El siguiente folio debe estar entre 1 y ${FOLIO_MAX}.`
    else if (base.ultimoFolio != null && Number(borrador.libroEnCurso) === base.libroEnCurso && folio <= base.ultimoFolio) {
      errores.siguienteFolio = `El siguiente folio debe ser mayor que ${formatoFolio(base.ultimoFolio)}, el último emitido en el Libro ${base.libroEnCurso}.`
    }

    if (!borrador.libroNuevoCada) errores.libroNuevoCada = "Elija cuándo se abre un libro nuevo."
  } else if (borrador.tipo === "NUMERO") {
    const numero = Number(borrador.siguienteNumero)
    if (borrador.siguienteNumero.trim() === "") errores.siguienteNumero = "Indique el siguiente número."
    else if (!esEntero(borrador.siguienteNumero)) errores.siguienteNumero = "El siguiente número debe ser un número entero."
    else if (fueraDeRango(borrador.siguienteNumero, 1, NUMERO_MAX)) errores.siguienteNumero = `El siguiente número debe estar entre 1 y ${NUMERO_MAX}.`
    else if (base.ultimoNumero != null && borrador.reinicio === base.reinicio && numero <= base.ultimoNumero) {
      errores.siguienteNumero = `El siguiente número debe ser mayor que ${base.ultimoNumero}, el último emitido (${base.ultimoTexto ?? base.ultimoNumero}).`
    }

    if (borrador.prefijo.length > PREFIJO_MAX || !PATRON_PREFIJO.test(borrador.prefijo)) errores.prefijo = MENSAJE_PREFIJO
    if (!borrador.reinicio) errores.reinicio = "Elija cuándo se reinicia la numeración."
  }
  return errores
}

/** Errores de las secciones que cambiaron; una sección intacta no se valida (lo guardado ya lo aceptó el back). */
export function erroresDePestanas(detalle: DocumentoDetalle, borrador: BorradorDocumento, cambios: SeccionesModificadas) {
  return {
    presentacion: cambios.presentacion ? validarPresentacion(detalle.presentacion, borrador.presentacion) : {},
    numeracion: cambios.numeracion ? validarNumeracion(detalle.numeracion, borrador.numeracion) : {},
  } as { presentacion: ErroresPestana<CampoPresentacion>; numeracion: ErroresPestana<CampoNumeracion> }
}

export const primerErrorDePestanas = (errores: ReturnType<typeof erroresDePestanas>): string | null =>
  Object.values(errores.presentacion)[0] ?? Object.values(errores.numeracion)[0] ?? null

export type CampoConError =
  | { pestana: Extract<PestanaDocumento, "PRESENTACION">; campo: CampoPresentacion }
  | { pestana: Extract<PestanaDocumento, "NUMERACION">; campo: CampoNumeracion }

/** Reglas por texto del mensaje del back, de la más específica a la más general («Libro 5» también está en el mensaje del folio). */
const REGLAS_DEL_BACK: { patron: RegExp; destino: CampoConError }[] = [
  { patron: /margen/i, destino: { pestana: "PRESENTACION", campo: "margenMm" } },
  { patron: /modelo gr/i, destino: { pestana: "PRESENTACION", campo: "fkModelo" } },
  { patron: /marca de agua/i, destino: { pestana: "PRESENTACION", campo: "marcaAgua" } },
  { patron: /siguiente folio/i, destino: { pestana: "NUMERACION", campo: "siguienteFolio" } },
  { patron: /libro nuevo/i, destino: { pestana: "NUMERACION", campo: "libroNuevoCada" } },
  { patron: /libro en curso/i, destino: { pestana: "NUMERACION", campo: "libroEnCurso" } },
  { patron: /siguiente número/i, destino: { pestana: "NUMERACION", campo: "siguienteNumero" } },
  { patron: /prefijo/i, destino: { pestana: "NUMERACION", campo: "prefijo" } },
  { patron: /reinici/i, destino: { pestana: "NUMERACION", campo: "reinicio" } },
]

/** A qué campo de Presentación o Numeración habla un rechazo del back; null si no habla de ninguno. */
export const campoDelError = (mensaje: string | null): CampoConError | null =>
  (mensaje ? REGLAS_DEL_BACK.find((r) => r.patron.test(mensaje))?.destino : null) ?? null
