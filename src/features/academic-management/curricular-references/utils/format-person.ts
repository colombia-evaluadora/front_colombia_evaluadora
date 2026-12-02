const PARTICULAS = new Set(["de", "del", "la", "las", "los", "y", "san", "santa", "da", "di", "van", "von"])

/**
 * «Cristian Andrés Gonzalez Franco» → «C. Gonzalez»; «María de los Ángeles Pérez» → «M. Pérez».
 * El backend manda un solo texto: con 4 palabras o más se asume «nombres nombres apellido apellido»;
 * con menos, «nombre apellido». Las partículas («de la», «del») se unen al apellido.
 */
export function formatPersonShort(fullName: string | null | undefined): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""
  if (words.length === 1) return words[0]

  const surnameStart = words.length >= 4 ? 2 : 1

  const surname: string[] = []
  for (let i = surnameStart; i < words.length; i += 1) {
    surname.push(words[i])
    if (!PARTICULAS.has(words[i].toLowerCase())) break
  }
  return `${words[0].charAt(0).toUpperCase()}. ${surname.join(" ")}`
}
