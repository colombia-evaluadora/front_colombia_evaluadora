import { FILTROS_ESTADO, type IngresosFiltros, type ResumenIngresos } from "@/features/administration/ingresos/api/types/ingreso"

/** Los filtros puestos, con nombres, para el encabezado de la pantalla y del archivo exportado. */
export function describirAlcance(
  filters: IngresosFiltros,
  roles: ResumenIngresos["roles"],
  establecimiento: string | undefined,
): string {
  const rol = roles.find((r) => r.codigo === filters.rol)?.nombre
  return [
    filters.estado ? FILTROS_ESTADO[filters.estado] : "Todos los usuarios",
    establecimiento && `Establecimiento: ${establecimiento}`,
    rol && `Rol: ${rol}`,
  ]
    .filter(Boolean)
    .join(" · ")
}

export function avisoSinRegistro(cuantos: number): string {
  return cuantos === 1
    ? "1 usuario aparece «Sin registro»: su cuenta es anterior a este control y no se puede saber si ingresó antes."
    : `${new Intl.NumberFormat("es-CO").format(cuantos)} usuarios aparecen «Sin registro»: sus cuentas son anteriores a este control y no se puede saber si ingresaron antes.`
}
