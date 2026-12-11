const ABREVIATURAS: readonly (readonly [string, string])[] = [
  ["retirad", "Ret"],
  ["promovid", "Pro"],
  ["reprobad", "Rep"],
  ["aprobad", "Apr"],
  ["graduad", "Gra"],
  ["reubicad", "Reu"],
  ["trasladad", "Tra"],
]

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
}

/** Etiqueta corta del estado de matrícula (Ret, Pro, Apr…); sin coincidencia, las tres primeras letras. */
export function abreviarEstadoMatricula(estado: string | null | undefined): string | null {
  if (!estado?.trim()) return null
  const texto = normalizar(estado)
  const coincide = ABREVIATURAS.find(([raiz]) => texto.startsWith(raiz))
  if (coincide) return coincide[1]
  const inicial = estado.trim().slice(0, 3)
  return inicial.charAt(0).toUpperCase() + inicial.slice(1).toLowerCase()
}
