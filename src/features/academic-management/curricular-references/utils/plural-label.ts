import { pluralizarRotulo as pluralizar } from "@/features/academic-management/commons/utils/rotulos"

/** Plural, en minúscula, de un rótulo del referente ("Unidad temática" -> "unidades temáticas"). */
export function pluralizarRotulo(rotulo: string): string {
  // Las siglas ("DBA") no cambian de forma en plural.
  return esSigla(rotulo) ? rotulo.trim() : pluralizar(rotulo.trim().toLowerCase())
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
