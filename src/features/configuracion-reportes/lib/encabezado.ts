import {
  LEMA_MAX,
  TEXTO_PIE_MAX,
  type BorradorEncabezado,
  type DatosEstablecimientoEncabezado,
  type EncabezadoPie,
} from "@/features/configuracion-reportes/api/types"

export const borradorEncabezadoInicial = (e: EncabezadoPie): BorradorEncabezado => ({
  tipo: e.tipo,
  encCodigoDane: e.encCodigoDane,
  encNit: e.encNit,
  encResolucion: e.encResolucion,
  encSede: e.encSede,
  encMunicipio: e.encMunicipio,
  lema: e.lema,
  pieDireccion: e.pieDireccion,
  pieTelefono: e.pieTelefono,
  pieCorreo: e.pieCorreo,
  piePaginaWeb: e.piePaginaWeb,
  textoPie: e.textoPie,
  fkMembrete: e.fkMembrete,
  membreteNombre: e.membreteNombre ?? "",
})

export const hayCambiosEncabezado = (inicial: BorradorEncabezado, actual: BorradorEncabezado) => JSON.stringify(inicial) !== JSON.stringify(actual)

export interface ErroresEncabezado {
  lema?: string
  textoPie?: string
  membrete?: string
}

/** Mismas reglas y mensajes que el back (V830.4): lema hasta 150, texto del pie hasta 200 y membrete obligatorio con Membrete propio. */
export function validarEncabezado(b: BorradorEncabezado): ErroresEncabezado {
  const errores: ErroresEncabezado = {}
  if (b.lema.trim().length > LEMA_MAX) errores.lema = `El lema no puede superar ${LEMA_MAX} caracteres.`
  if (b.textoPie.trim().length > TEXTO_PIE_MAX) errores.textoPie = `El texto adicional del pie no puede superar ${TEXTO_PIE_MAX} caracteres.`
  if (b.tipo === "MEMBRETE_PROPIO" && b.fkMembrete == null) errores.membrete = "Cargue el membrete del establecimiento."
  return errores
}

/** El membrete ocupa el ancho de la hoja: solo sirve apaisado. Sin medidas (no es una imagen) decide el servidor. */
export const errorMembreteVertical = (nombre: string, ancho: number, alto: number): string | null =>
  ancho > 0 && alto >= ancho ? `El membrete debe ser una imagen horizontal (más ancha que alta): "${nombre}" mide ${ancho} × ${alto}.` : null

export const hayErroresEncabezado = (errores: ErroresEncabezado) => Object.keys(errores).length > 0

/** El error del back que habla de un campo del formulario, para pintarlo junto a él. */
export function campoDelErrorEncabezado(mensaje: string | null): keyof ErroresEncabezado | null {
  if (!mensaje) return null
  if (/^El lema/.test(mensaje)) return "lema"
  if (/^El texto adicional del pie/.test(mensaje)) return "textoPie"
  if (/membrete/i.test(mensaje)) return "membrete"
  return null
}

const lleno = (texto: string | null) => (texto && texto.trim() ? texto.trim() : null)

/** Las iniciales del escudo cuando no hay imagen: las dos primeras palabras que no son de enlace. */
export function inicialesDe(nombre: string): string {
  const palabras = nombre.split(/\s+/).filter((p) => p.length > 2)
  return (palabras.length ? palabras : nombre.split(/\s+/))
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("")
}

/** Líneas del encabezado de la vista previa: solo los datos encendidos y que el establecimiento tiene. */
export function lineasEncabezado(b: BorradorEncabezado, e: DatosEstablecimientoEncabezado) {
  const datos = [
    b.encCodigoDane ? lleno(e.codigoDane) && `DANE ${e.codigoDane}` : null,
    b.encNit ? lleno(e.nit) && `NIT ${e.nit}` : null,
    b.encResolucion ? lleno(e.resolucion) && `Res. ${e.resolucion}` : null,
    b.encMunicipio ? lleno(e.municipio) : null,
  ].filter((d): d is string => Boolean(d))
  return {
    nombre: e.nombre,
    datos: datos.join(" · "),
    sede: b.encSede && lleno(e.sede) ? `Sede ${e.sede}` : null,
    lema: lleno(b.lema),
  }
}

/** Líneas del pie de la vista previa: los datos encendidos que el establecimiento tiene y el texto adicional. */
export function lineasPie(b: BorradorEncabezado, e: DatosEstablecimientoEncabezado) {
  const datos = [
    b.pieDireccion ? lleno(e.direccion) : null,
    b.pieTelefono ? lleno(e.telefono) : null,
    b.pieCorreo ? lleno(e.correo) : null,
    b.piePaginaWeb ? lleno(e.paginaWeb) : null,
  ].filter((d): d is string => Boolean(d))
  return { datos: datos.join(" · "), texto: lleno(b.textoPie) }
}
