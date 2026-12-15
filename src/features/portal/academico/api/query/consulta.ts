/** Arma `/ruta?A=1&B=2` sin los parámetros vacíos. */
export function conParametros(ruta: string, params: Record<string, string | number | null | undefined>) {
  const query = new URLSearchParams()
  for (const [clave, valor] of Object.entries(params)) {
    if (valor != null && valor !== "") query.set(clave, String(valor))
  }
  return `${ruta}?${query.toString()}`
}

export const dia = (fecha: string | null | undefined) => fecha?.slice(0, 10) ?? ""
