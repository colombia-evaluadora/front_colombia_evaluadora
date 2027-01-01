/**
 * Menús que el SSO sigue entregando porque PIGSE los usa cuando se conecta a Colombia Evaluadora.
 * Aquí no tienen pantalla: no se dibujan ni se configuran.
 */
const RUTAS_DE_PIGSE: readonly string[] = [
  "/app/administracion/administradores-territoriales",
  "/app/administracion/supervisores-territoriales",
]

export function esMenuDePigse(menu: { path: string | null }): boolean {
  return RUTAS_DE_PIGSE.includes(menu.path ?? "")
}
