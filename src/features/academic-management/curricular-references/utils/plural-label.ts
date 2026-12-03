// Palabras que cortan el plural: "Secuencia de actividades" -> "secuencias de actividades".
const CONECTORES = new Set(["de", "del", "la", "el", "y", "en", "para", "por", "con", "a"])

function pluralizarPalabra(palabra: string): string {
  const ultima = palabra.slice(-1).toLowerCase()
  if (ultima === "s") return palabra
  if ("aeiouáéíóú".includes(ultima)) return `${palabra}s`
  if (ultima === "z") return `${palabra.slice(0, -1)}ces`
  // "Lección" -> "lecciones": el plural pierde la tilde de la última sílaba.
  const sinTilde = palabra.slice(0, -2) + palabra.slice(-2).normalize("NFD").replace(/[̀-ͯ]/g, "")
  return `${sinTilde}es`
}

/**
 * Plural, en minúscula, de un rótulo del referente ("Unidad temática" -> "unidades temáticas").
 * Se pluralizan las palabras previas al primer conector; el resto queda igual.
 */
export function pluralizarRotulo(rotulo: string): string {
  // Las siglas ("DBA") no cambian de forma en plural.
  if (esSigla(rotulo)) return rotulo.trim()
  const palabras = rotulo.trim().toLowerCase().split(/\s+/).filter(Boolean)
  let cortado = false
  return palabras
    .map((palabra) => {
      if (cortado || CONECTORES.has(palabra)) {
        cortado = true
        return palabra
      }
      return pluralizarPalabra(palabra)
    })
    .join(" ")
}

/** "1 actividad" / "14 unidades temáticas": cuenta con el rótulo en singular o plural. */
export function contarRotulo(cantidad: number, rotulo: string): string {
  return `${cantidad} ${cantidad === 1 ? enFrase(rotulo) : pluralizarRotulo(rotulo)}`
}

/** Rótulo dentro de una frase: "Evidencia" -> "evidencia"; las siglas ("DBA") se conservan. */
export function enFrase(rotulo: string): string {
  const texto = rotulo.trim()

  return esSigla(texto) ? texto : texto.charAt(0).toLowerCase() + texto.slice(1)
}

function esSigla(rotulo: string): boolean {
  const texto = rotulo.trim()
  return texto.length > 1 && texto === texto.toUpperCase() && !texto.includes(" ")
}
