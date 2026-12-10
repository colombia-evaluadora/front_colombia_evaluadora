import type {
  Actividad,
  Criterio,
  EscalaValoracion,
  ListaCotejo,
  Nivel,
  Rubrica,
} from "@/features/planeador/api/types/actividad"
import { faltantesCuestionario, NOMBRE_INSTRUMENTO_CUESTIONARIO } from "@/features/planeador/lib/cuestionario-validaciones"

/**
 * Qué le falta a la definición del instrumento de evaluación (Bloque 5) para
 * que `PUT .../actividades/:id/instrumento` la acepte — espejo, en el front,
 * de los validadores del backend (sso V496.5:
 * `fn_actividad_validar_rubrica_definicion`, `..._cotejo_definicion`,
 * `..._escala_definicion`, `..._otro_definicion`).
 *
 * Por qué hace falta: el guardado de la actividad es multi-paso (actividad →
 * … → instrumento) y la definición del instrumento viaja en un PUT APARTE,
 * DESPUÉS de crear/actualizar la actividad. Si el front dejaba pasar un
 * instrumento incompleto, la actividad quedaba guardada y recién ahí el
 * backend rechazaba el instrumento. Con esta validación el guardado no
 * arranca hasta que el instrumento esté completo.
 *
 * Todo instrumento de una actividad evaluativa lleva puntaje por nivel o elemento (Regla 99): el
 * puntaje es obligatorio, sin tope (>= 0 en niveles; > 0 en los elementos de la lista de cotejo).
 *
 * Función pura (sin hooks): la usan el `onSubmit` del form (para frenar el
 * guardado y armar el aviso) y sus tests.
 */

/** Longitudes de la spec (Bloque 5): criterio 4-150, nivel 1-50, descripción de nivel 10-500, elemento 10-200. */
export const CRITERIO_NOMBRE_MIN = 4
export const CRITERIO_NOMBRE_MAX = 150
export const NIVEL_NOMBRE_MAX = 50
export const DESCRIPCION_NIVEL_MIN = 10
export const DESCRIPCION_NIVEL_MAX = 500
export const ELEMENTO_DESCRIPCION_MIN = 10
export const ELEMENTO_DESCRIPCION_MAX = 200

/** Un decimal y coma, como el prototipo («30,0»). */
export function formatoPuntaje(valor: number): string {
  return valor.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

/** Al menos un nivel con puntaje mayor que 0 (si todos son 0, el criterio no puntúa). */
export function hayNivelConPuntaje(niveles: { ponderacion?: number }[]): boolean {
  return niveles.some((n) => (n.ponderacion ?? 0) > 0)
}

function puntajeInvalido(valor: number | undefined): boolean {
  return valor != null && (!Number.isFinite(valor) || valor < 0)
}

/** Posiciones de criterios de la escala con nombre repetido (sin distinguir mayúsculas). */
export function nombresRepetidos(nombres: string[]): Set<number> {
  const normalizados = nombres.map((n) => n.trim().toLowerCase())
  const repetidos = new Set<number>()
  normalizados.forEach((n, i) => {
    if (n && normalizados.indexOf(n) !== normalizados.lastIndexOf(n)) repetidos.add(i)
  })
  return repetidos
}

function hayRepetidos<T>(valores: T[]): boolean {
  return new Set(valores).size !== valores.length
}

/** Niveles tal como viajan al backend: "Excelente" (si tiene contenido) +
 *  los intermedios — mismo armado que `criterioABody` en
 *  `update-instrumento-actividad.ts`. */
function nivelesDeCriterio(criterio: Criterio): Pick<Nivel, "nombre" | "descripcion" | "ponderacion">[] {
  const niveles: Pick<Nivel, "nombre" | "descripcion" | "ponderacion">[] = []
  if (criterio.excelente.trim() || criterio.excelentePonderacion != null) {
    niveles.push({ nombre: "Excelente", descripcion: criterio.excelente, ponderacion: criterio.excelentePonderacion })
  }
  niveles.push(...criterio.niveles)
  return niveles
}

export function faltantesRubrica(rubrica: Rubrica): string[] {
  if (rubrica.criterios.length === 0) return ["La rúbrica necesita al menos un criterio."]
  const faltantes = new Set<string>()
  rubrica.criterios.forEach((criterio, index) => {
    const etiqueta = criterio.nombre.trim() ? `"${criterio.nombre.trim()}"` : `${index + 1}`
    if (!criterio.nombre.trim()) faltantes.add(`El criterio ${index + 1} de la rúbrica no tiene nombre.`)
    else if (criterio.nombre.trim().length < CRITERIO_NOMBRE_MIN) {
      faltantes.add(`El nombre del criterio ${etiqueta} debe tener al menos ${CRITERIO_NOMBRE_MIN} caracteres.`)
    }
    const niveles = nivelesDeCriterio(criterio)
    if (niveles.length === 0) {
      faltantes.add(`El criterio ${etiqueta} de la rúbrica necesita al menos un nivel de desempeño.`)
      return
    }
    if (niveles.some((n) => !n.nombre.trim())) {
      faltantes.add(`Cada nivel del criterio ${etiqueta} necesita su nombre.`)
    }
    if (niveles.some((n) => !n.descripcion.trim())) {
      faltantes.add(`Cada nivel del criterio ${etiqueta} necesita su descripción o juicio de valor.`)
    } else if (niveles.some((n) => n.descripcion.trim().length < DESCRIPCION_NIVEL_MIN)) {
      faltantes.add(`La descripción de cada nivel del criterio ${etiqueta} debe tener al menos ${DESCRIPCION_NIVEL_MIN} caracteres.`)
    }
    if (niveles.some((n) => n.ponderacion == null)) {
      faltantes.add(`Cada nivel del criterio ${etiqueta} necesita su puntaje.`)
    } else if (niveles.some((n) => puntajeInvalido(n.ponderacion))) {
      faltantes.add(`El puntaje de cada nivel del criterio ${etiqueta} no puede ser negativo.`)
    } else if (!hayNivelConPuntaje(niveles)) {
      faltantes.add(`El criterio ${etiqueta} necesita al menos un nivel con puntaje mayor que 0.`)
    }
  })
  return [...faltantes]
}

export function faltantesListaCotejo(listaCotejo: ListaCotejo): string[] {
  const { items } = listaCotejo
  if (items.length === 0) return ["La lista de cotejo necesita al menos un elemento."]
  const faltantes: string[] = []
  if (items.some((item) => !item.descripcion.trim())) {
    faltantes.push("Cada elemento de la lista de cotejo necesita su descripción.")
  } else if (items.some((item) => item.descripcion.trim().length < ELEMENTO_DESCRIPCION_MIN)) {
    faltantes.push(`La descripción de cada elemento debe tener al menos ${ELEMENTO_DESCRIPCION_MIN} caracteres.`)
  }
  if (items.some((item) => item.ponderacion == null)) {
    faltantes.push("Cada elemento de la lista de cotejo necesita su puntaje.")
  } else if (items.some((item) => !Number.isFinite(item.ponderacion) || (item.ponderacion as number) <= 0)) {
    faltantes.push("El puntaje de cada elemento de la lista de cotejo debe ser un número positivo.")
  }
  return faltantes
}

/** El backend acepta números de hasta tres cifras enteras (`^-?\d{1,3}`). */
function valorEscalaValido(valor: number): boolean {
  return Number.isFinite(valor) && Math.abs(valor) < 1000
}

/** Aviso cuando el período no tiene escala de valoración utilizable (lo muestra `SinEscalaAviso`). */
export const SIN_ESCALA_MENSAJE = "Configure primero la escala de valoración del período."

/** Mismas reglas que `fn_actividad_validar_escala_definicion` (V496.5), por criterio. */
export function faltantesEscala(escala: EscalaValoracion): string[] {
  if (escala.sinEscala) return [SIN_ESCALA_MENSAJE]
  const { criterios } = escala
  if (criterios.length === 0) return ["La escala de valoración necesita al menos un criterio."]
  const faltantes: string[] = []
  if (criterios.some((c) => !c.nombre.trim())) faltantes.push("Cada criterio de la escala necesita su nombre.")
  const nombres = criterios.map((c) => c.nombre.trim().toLowerCase()).filter(Boolean)
  if (hayRepetidos(nombres)) faltantes.push("La escala tiene dos criterios con el mismo nombre.")
  criterios.forEach((criterio, index) => {
    const quien = `el criterio ${criterio.nombre.trim() ? `"${criterio.nombre.trim()}"` : index + 1}`
    if (escala.tipo === "Numérica") {
      const { valorMinimo, valorMaximo } = criterio
      if (valorMinimo == null || valorMaximo == null) {
        faltantes.push(`En ${quien} falta el valor mínimo o el valor máximo.`)
      } else if (!valorEscalaValido(valorMinimo) || !valorEscalaValido(valorMaximo)) {
        faltantes.push(`En ${quien} los valores mínimo y máximo deben ser números de hasta tres cifras.`)
      } else if (valorMinimo >= valorMaximo) {
        faltantes.push(`En ${quien} el valor mínimo (${valorMinimo}) debe ser menor que el máximo (${valorMaximo}).`)
      }
      return
    }
    const { niveles } = criterio
    if (niveles.length === 0) {
      faltantes.push(`${mayuscula(quien)} necesita al menos un nivel.`)
      return
    }
    // El puntaje de cada nivel de la escala es SIEMPRE obligatorio en el backend, sin tope.
    if (niveles.some((n) => n.ponderacion == null || puntajeInvalido(n.ponderacion))) {
      faltantes.push(`Cada nivel de ${quien} necesita un puntaje (0 o más).`)
    }
    if (niveles.some((n) => !n.descripcion.trim())) {
      faltantes.push(`Cada nivel de ${quien} necesita su descriptor.`)
    }
    if (niveles.every((n) => n.ponderacion != null) && !hayNivelConPuntaje(niveles)) {
      faltantes.push(`${mayuscula(quien)} necesita al menos un nivel con puntaje mayor que 0.`)
    }
  })
  return faltantes
}

function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function faltantesPorMetodo(metodo: string, actividad: Actividad): string[] {
  if (metodo === "Lista de cotejo") return faltantesListaCotejo(actividad.listaCotejo)
  if (metodo === "Escala de valoración") return faltantesEscala(actividad.escalaValoracion)
  return faltantesRubrica(actividad.rubrica)
}

/**
 * Faltantes del instrumento ACTUALMENTE elegido. Vacío si la actividad no es
 * sumativa o todavía no tiene instrumento (eso lo avisa
 * `camposObligatoriosFaltantes` del form, si el referente lo exige).
 */
export function faltantesInstrumento(actividad: Actividad): string[] {
  if (!actividad.esEvaluativa || !actividad.instrumento) return []
  if (actividad.instrumento === NOMBRE_INSTRUMENTO_CUESTIONARIO) return faltantesCuestionario(actividad.cuestionario)
  if (actividad.instrumento === "Lista de cotejo") return faltantesListaCotejo(actividad.listaCotejo)
  if (actividad.instrumento === "Escala de valoración") return faltantesEscala(actividad.escalaValoracion)
  if (actividad.instrumento === "Otro") {
    const { tipoEvidenciaEsperada, metodoValoracion, descripcion } = actividad.instrumentoPersonalizado
    const faltantes: string[] = []
    if (!descripcion.trim()) faltantes.push("Describa el instrumento personalizado.")
    else if (descripcion.trim().length < ELEMENTO_DESCRIPCION_MIN) {
      faltantes.push(`La descripción del instrumento debe tener al menos ${ELEMENTO_DESCRIPCION_MIN} caracteres.`)
    }
    if (!tipoEvidenciaEsperada) faltantes.push("Indique el tipo de evidencia esperada del instrumento personalizado.")
    if (!actividad.instrumentoPersonalizado.requiereArchivo && !actividad.instrumentoPersonalizado.requiereRespuestaTexto) {
      faltantes.push("Marque al menos una opción de entrega.")
    }
    if (!metodoValoracion) {
      faltantes.push("Indique el método de valoración del instrumento personalizado.")
      return faltantes
    }
    return [...faltantes, ...faltantesPorMetodo(metodoValoracion, actividad)]
  }
  return faltantesRubrica(actividad.rubrica)
}
