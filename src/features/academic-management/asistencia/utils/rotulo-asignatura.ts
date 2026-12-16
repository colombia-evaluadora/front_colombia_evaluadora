/**
 * Artículo definido del rótulo configurable de [Área] («Asignatura» → «la», «Campo» → «el»,
 * «Área» → «el»: el femenino con «a» tónica lleva «el»). Se decide por la primera palabra.
 */
export function articuloRotulo(rotulo: string): "el" | "la" {
  const [primera = ""] = rotulo.trim().toLocaleLowerCase("es").split(" ")
  return /o$/.test(primera) || /^á/.test(primera) ? "el" : "la"
}

/** «Elija el Grado/Grupo y la Asignatura para ver la asistencia.» */
export function textoElijaGrupoYArea(rotulo: string): string {
  return `Elija el Grado/Grupo y ${articuloRotulo(rotulo)} ${rotulo.trim()} para ver la asistencia.`
}
