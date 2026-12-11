import { MENSAJES, type ListadoOpcion, type Tarjeta, type TarjetaConfig } from "@/features/administration/tarjetas-inicio/api/types"

/**
 * Lo que impide publicar (Sección 4.5, Publicar; Regla 54): sin roles, el bloque Requiere su atención, un
 * listado que no acepta los filtros del Inicio o una configuración que el back aún no calcula. El front lo usa para deshabilitar Publicar con su motivo; el
 * back (y el mock) lo vuelven a revisar.
 */
export function motivoNoPublicable(t: TarjetaConfig & Pick<Tarjeta, "noPublicable">, listados: ListadoOpcion[]): string | null {
  if (t.roles.length === 0) return MENSAJES.sinRoles
  if (t.bloque === "ATENCION") return "Una tarjeta del bloque Requiere su atención no se puede publicar."
  const listado = listados.find((l) => l.codigo === t.listado)
  if (t.queMide === "CONTEO" && listado && !listado.aceptaFiltros)
    return "Su listado no acepta los filtros del Inicio: no se puede publicar."
  return t.noPublicable ?? null
}
