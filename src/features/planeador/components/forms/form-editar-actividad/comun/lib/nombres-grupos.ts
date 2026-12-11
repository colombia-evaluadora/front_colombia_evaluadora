/** «A», «A y B», «A, B y C»: nombres de grupo de una lista de réplicas. */
export function nombresGrupos(lista: { grupo: string }[]): string {
  if (lista.length <= 1) return lista.map((r) => r.grupo).join("")
  return `${lista
    .slice(0, -1)
    .map((r) => r.grupo)
    .join(", ")} y ${lista[lista.length - 1].grupo}`
}
