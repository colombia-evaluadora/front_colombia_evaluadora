/**
 * Qué rutas de `/app` puede abrir el usuario, según el mismo menú del sidebar
 * (`GET /eval-col/my-menus`): sin el módulo en el menú, tampoco por URL. Lo
 * usan el guard de `/app`, el ítem activo del sidebar y las migas.
 */

/** Lo único que este módulo necesita de un ítem del menú (`NavItem`). */
export interface MenuUrlSource {
  url: string
  items?: { url: string }[]
}

/**
 * Abiertas a cualquier sesión: `/app` redirige, `/app/sin-acceso` y `/app/modulo-no-disponible` son los destinos del guard y `/app/pendientes` lista lo guardado sin conexión.
 * La bandeja de notificaciones y sus preferencias son de cada usuario (la campana está en el header de todos), así que no dependen de un ítem de menú.
 */
export const ALWAYS_ALLOWED_PATHS: readonly string[] = [
  "/app",
  "/app/sin-acceso",
  "/app/modulo-no-disponible",
  "/app/pendientes",
  "/app/sincronizar",
  "/app/mis-dispositivos",
  "/app/mi-cuenta",
  "/app/notificaciones",
  "/app/notificaciones/preferencias",
]

/** Abiertas con todo lo que cuelga de ellas: el centro de ayuda es de toda persona con sesión (S.8.AYU.1) y una evidencia la autoriza file-service por archivo. */
export const ALWAYS_ALLOWED_PREFIXES: readonly string[] = ["/app/ayuda", "/app/evidencia"]

/**
 * Rutas que no cuelgan de la URL de su ítem del menú, con la URL de ese ítem.
 * Una ruta nueva en ese caso va acá, o el guard la bloquea (lo avisa el test).
 */
export const NAV_PATH_ALIASES: ReadonlyArray<readonly [from: string, to: string]> = [
  // Agregar, detalle y editar establecimiento viven al lado de `/general`.
  ["/app/establecimiento-educativo/agregar", "/app/establecimiento-educativo/general"],
  ["/app/establecimiento-educativo/detalle", "/app/establecimiento-educativo/general"],
  ["/app/establecimiento-educativo/editar", "/app/establecimiento-educativo/general"],
  // El PIAR cuelga de Inclusión y orientación; sus avisos enlazan a /inclusion/piar/:id (V601).
  ["/app/gestion-estudiantil/inclusion", "/app/gestion-estudiantil/inclusion-orientacion"],
  // Un solo ítem de menú para sesiones y tablas.
  ["/app/registro-de-actividad", "/app/registro-de-actividad/sesiones"],
  // Un solo ítem de menú (actividades) para todas las vistas del Planeador.
  ["/app/planeador/unidades", "/app/planeador/actividades"],
  ["/app/planeador/planilla", "/app/planeador/actividades"],
  ["/app/planeador/recursos", "/app/planeador/actividades"],
  ["/app/planeador/aprobaciones", "/app/planeador/actividades"],
  ["/app/planeador/estadistica", "/app/planeador/actividades"],
  // Espacios académicos cuelgan del único ítem de Comunicaciones (sin menú propio).
  ["/app/comunicaciones/espacios", "/app/comunicaciones/chat"],
  // La URL vieja del catálogo redirige a la pestaña Catálogo de Configuración (menú CONFIGURACION_GE).
  ["/app/gestion-estudiantil/catalogo-anotaciones", "/app/gestion-estudiantil/configuracion"],
]

/**
 * El Responsable de una actividad extracurricular la gestiona aunque su rol no tenga el menú (Gestión Estudiantil,
 * Regla 38). Solo el listado y el detalle: el backend le muestra las suyas y responde 403 a los demás. Es una excepción
 * del guard, no de `canAccessPath`: la preparación sin conexión no debe bajar actividades a quien no tiene el menú.
 */
const RUTAS_DEL_RESPONSABLE = /^\/app\/gestion-estudiantil\/actividades-extracurriculares(?:\/\d+)?$/

export const isRutaDelResponsable = (pathname: string) => RUTAS_DEL_RESPONSABLE.test(normalizePath(pathname))

/** Sin query, hash ni barras finales. */
function normalizePath(path: string): string {
  const withoutQuery = path.split(/[?#]/, 1)[0].trim()
  const trimmed = withoutQuery.replace(/\/+$/, "")
  return trimmed === "" ? "/" : trimmed
}

/** `pathname` es `base` o cuelga de él (con límite de segmento). */
export function isUnder(pathname: string, base: string): boolean {
  const path = normalizePath(pathname)
  const prefix = normalizePath(base)
  return path === prefix || path.startsWith(`${prefix}/`)
}

export function resolveNavPathname(pathname: string): string {
  const alias = NAV_PATH_ALIASES.find(([from]) => isUnder(pathname, from))
  return alias ? alias[1] : pathname
}

/** URLs de ítems y sub-ítems; `/` y `/app` se descartan porque abrirían todo. */
export function getMenuUrls(items: readonly MenuUrlSource[]): string[] {
  const urls = items.flatMap((item) => [item.url, ...(item.items ?? []).map((sub) => sub.url)])
  return urls
    .filter((url): url is string => typeof url === "string" && url.trim() !== "")
    .map(normalizePath)
    .filter((url) => url !== "/" && url !== "/app")
}

export function isAlwaysAllowedPath(pathname: string): boolean {
  const path = normalizePath(pathname)
  return ALWAYS_ALLOWED_PATHS.includes(path) || ALWAYS_ALLOWED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
}

/**
 * El estudiante del portal no trae los menús de Comunicaciones (`toNavItemDtos` se los quita del lateral), pero sus
 * espacios académicos y el cuestionario en línea viven ahí (Comunicaciones 5.10, W.19.CUE.1). El backend decide por
 * pertenencia a la actividad.
 */
const RUTA_ESPACIOS = "/app/comunicaciones/espacios"
const RUTA_PORTAL_COMUNICADOS = "/app/portal/comunicados"

/** Se prueba la ruta y su alias, por si el alias también es un ítem propio. */
export function canAccessPath(pathname: string, menuUrls: readonly string[]): boolean {
  return (
    isAlwaysAllowedPath(pathname) ||
    cuelgaDeAlguna(pathname, menuUrls) ||
    (isUnder(pathname, RUTA_ESPACIOS) && menuUrls.includes(RUTA_PORTAL_COMUNICADOS))
  )
}

/** También con su alias: así se decide si la vista es de un módulo que la licencia no incluye. */
export function cuelgaDeAlguna(pathname: string, urls: readonly string[]): boolean {
  const aliased = resolveNavPathname(pathname)
  return urls.some((url) => isUnder(pathname, url) || isUnder(aliased, url))
}
