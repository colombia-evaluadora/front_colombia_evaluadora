import {
  PAPEL_TARJETA,
  type BorradorGeneral,
  type BorradorPlantilla,
  type FuenteDatos,
  type PlantillaDetalle,
} from "@/features/configuracion-reportes/api/types-plantillas"
import type { PestanaPlantilla } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { camposDelTexto } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { contarCaracteres, MAX_TEXTO, MIN_TEXTO, textoDeCampo } from "@/features/configuracion-reportes/lib/texto-campos"
import { MARGEN_MAX, MARGEN_MIN } from "@/features/configuracion-reportes/lib/validacion-pestanas"

export const NOMBRE_MIN = 3
export const NOMBRE_MAX = 80

export type CampoConErrorPlantilla = Extract<keyof BorradorGeneral, "nombre" | "fuente" | "estados" | "roles" | "estado" | "salidas" | "margenMm"> | "texto" | "marcaAgua"
export type ErroresPlantilla = Partial<Record<CampoConErrorPlantilla, string>>

export const PESTANA_DE_CAMPO: Record<CampoConErrorPlantilla, PestanaPlantilla> = {
  nombre: "GENERAL",
  fuente: "GENERAL",
  estados: "GENERAL",
  roles: "GENERAL",
  estado: "GENERAL",
  salidas: "GENERAL",
  margenMm: "GENERAL",
  texto: "TEXTO",
  marcaAgua: "PRESENTACION",
}

const PATRON_CAMPO = /\[([^[\]]{1,60})\]/g
export const camposEscritos = (texto: string) => [...new Set([...texto.matchAll(PATRON_CAMPO)].map((m) => m[1]))]

/** Activar exige el campo principal de la fuente entre los obligatorios y en el texto (R.2.CRE.3). */
export function errorAlActivar(borrador: BorradorPlantilla, fuente: FuenteDatos | undefined): string | null {
  const principal = fuente?.campos.find((c) => c.principal)?.etiqueta
  if (!principal) return null
  const listo = borrador.texto.includes(textoDeCampo(principal)) && borrador.obligatorios.includes(principal)
  return listo ? null : `Para activar el documento, el texto debe incluir el campo ${principal}.`
}

function validarTextoPlantilla(detalle: PlantillaDetalle, inicial: BorradorPlantilla, b: BorradorPlantilla, fuente: FuenteDatos | undefined): string | null {
  const creado = detalle.origen === "CREADO"
  const activo = b.general.estado === "ACTIVO"
  if (!detalle.texto.admite) return null
  // Al cambiar la fuente el back no vuelve a mirar el texto guardado: sus campos podrían ser los de la otra.
  const cambiaFuente = b.general.fuente !== inicial.general.fuente && b.texto !== ""
  if (b.texto !== inicial.texto || cambiaFuente || (creado && activo)) {
    if (contarCaracteres(b.texto.trim()) < MIN_TEXTO || contarCaracteres(b.texto) > MAX_TEXTO) return `El texto debe tener entre ${MIN_TEXTO} y ${MAX_TEXTO} caracteres.`
    const conocidos = new Set(camposDelTexto(detalle, fuente).map((c) => c.etiqueta))
    const ajeno = camposEscritos(b.texto).find((c) => !conocidos.has(c))
    if (ajeno) return `El campo ${textoDeCampo(ajeno)} no está disponible en este documento.`
  }
  // Un creado en Borrador se guarda sin sus obligatorios: los exige Activar.
  const cambia = b.texto !== inicial.texto || JSON.stringify(b.obligatorios) !== JSON.stringify(inicial.obligatorios)
  if (activo || (!creado && cambia)) {
    const falta = b.obligatorios.find((o) => !b.texto.includes(textoDeCampo(o)))
    if (falta) return `El texto debe incluir el campo ${textoDeCampo(falta)}.`
  }
  return null
}

/** Mismas reglas y mensajes que el back (V830.14) sobre el borrador que se va a guardar. */
export function validarPlantilla(
  detalle: PlantillaDetalle,
  inicial: BorradorPlantilla,
  b: BorradorPlantilla,
  fuente: FuenteDatos | undefined,
): ErroresPlantilla {
  const errores: ErroresPlantilla = {}
  const g = b.general
  if (detalle.origen === "CREADO") {
    const largo = g.nombre.trim().length
    if (largo < NOMBRE_MIN || largo > NOMBRE_MAX) errores.nombre = `El nombre debe tener entre ${NOMBRE_MIN} y ${NOMBRE_MAX} caracteres.`
    if (!g.fuente) errores.fuente = "Elija la fuente de datos."
    if (g.estados.length === 0) errores.estados = "Elija al menos un estado en que se genera el documento."
    if (g.roles.length === 0) errores.roles = "Elija al menos un rol que genera el documento."
    if (g.estado === "ACTIVO") {
      const error = errorAlActivar(b, fuente)
      if (error) errores.estado = error
    }
  }
  if (g.salidas.length === 0) errores.salidas = "Elija al menos una salida."
  if (g.tamanioPapel !== PAPEL_TARJETA && g.margenMm !== inicial.general.margenMm) {
    const margen = Number(g.margenMm)
    if (g.margenMm.trim() === "" || !Number.isInteger(margen) || margen < MARGEN_MIN || margen > MARGEN_MAX) {
      errores.margenMm = `El margen debe estar entre ${MARGEN_MIN} y ${MARGEN_MAX} mm.`
    }
  }
  if (!errores.estado) {
    const texto = validarTextoPlantilla(detalle, inicial, b, fuente)
    if (texto) errores.texto = texto
  }
  return errores
}

/** Reglas por texto del mensaje del back, de la más específica a la más general. */
const REGLAS_DEL_BACK: { patron: RegExp; campo: CampoConErrorPlantilla }[] = [
  { patron: /^Para activar el documento/i, campo: "estado" },
  { patron: /ya existe un documento llamado|^El nombre debe/i, campo: "nombre" },
  { patron: /fuente de datos no se cambia/i, campo: "fuente" },
  { patron: /estado en que se genera|^El estado ".*" no es válido/i, campo: "estados" },
  { patron: /^El rol |rol que genera/i, campo: "roles" },
  { patron: /salida|^Excel solo/i, campo: "salidas" },
  { patron: /margen/i, campo: "margenMm" },
  { patron: /marca de agua/i, campo: "marcaAgua" },
  { patron: /^El texto debe|no está disponible en este documento/i, campo: "texto" },
]

export const campoDelErrorPlantilla = (mensaje: string | null): CampoConErrorPlantilla | null =>
  (mensaje ? REGLAS_DEL_BACK.find((r) => r.patron.test(mensaje))?.campo : null) ?? null

/** El 409 de apagar un nivel que alguien ajustó mientras se editaba: se confirma y se reenvía. */
export const esErrorDeApagar = (mensaje: string | null) => Boolean(mensaje && /sus ajustes se descartan/i.test(mensaje))

const establecimientos = (n: number) => (n === 1 ? "1 establecimiento" : `${n.toLocaleString("es-CO")} establecimientos`)

/** Cantidad en negrita y el resto del texto de R.2.DOC.5. */
export const textoDeApagar = (nivel: string, n: number) => ({
  cantidad: establecimientos(n),
  resto: `${n === 1 ? "ajustó" : "ajustaron"} ${nivel} de este documento. Al apagarla, sus ajustes se descartan y usarán la base.`,
})

/** Aviso tras guardar (R.2.DOC.3), con las cifras que devuelve el back. */
export function avisoGuardada({ aplicaA, conservan }: { aplicaA: number; conservan: number }): string {
  const aplica = `Plantilla base guardada. Se aplica a ${establecimientos(aplicaA)}`
  if (conservan === 0) return `${aplica}.`
  return `${aplica}; ${conservan === 1 ? "1 que ajustó este documento conserva" : `${conservan.toLocaleString("es-CO")} que ajustaron este documento conservan`} su versión.`
}
