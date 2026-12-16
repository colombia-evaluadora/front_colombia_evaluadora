const MIN_LETRAS_NOMBRE = 3

const sinTildes = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** Solo con sesión se conocen el documento y los nombres; sin ellos la regla la comprueba el servidor. */
export function contieneDatosPersonales(valor: string, documento?: string, nombres: string[] = []): boolean {
  const v = sinTildes(valor)
  const doc = documento?.trim()
  if (doc && v.includes(sinTildes(doc))) return true
  return nombres
    .flatMap((n) => sinTildes(n).split(/\s+/))
    .some((parte) => parte.length >= MIN_LETRAS_NOMBRE && v.includes(parte))
}
