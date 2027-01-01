import type { NavItemDto, NavMaxLines } from "@/features/navigation/api/types/nav-item"
import { esMenuDePigse } from "@/features/navigation/lib/menus-de-pigse"

/**
 * Lo que el mapper necesita de un menú. Lo cumplen tanto `MenuDto` de eval-col
 * (`GET /menus`) como el viejo `RouteResponseDto` de `/sso-admin/myMenu`: lista
 * plana, jerarquía por `idParent` (null = raíz), orden por `menuOrder`.
 */
export interface MenuSource {
  id: number
  name: string
  icon: string | null
  path: string | null
  menuOrder: number
  idParent: number | null
  visible?: boolean
  maxLines?: NavMaxLines
}

/**
 * Entradas del menú que no se pintan si el usuario ya tiene otro menú que las cubre (el catálogo del backend solo
 * trae los menús del usuario). «Mis reportes de consumo» es la pestaña del mismo nombre dentro de Prevención y
 * retención: solo quien no tiene ese menú (el Gestor administrativo) la necesita en el lateral.
 */
const OCULTAR_SI_TIENE: ReadonlyArray<{ ruta: string; siTiene: string }> = [
  {
    ruta: "/app/gestion-estudiantil/prevencion-retencion/consumo/mis-reportes",
    siTiene: "/app/gestion-estudiantil/prevencion-retencion",
  },
]

const RUTA_PORTAL_COMUNICACIONES = "/app/portal/comunicados"
const RUTA_NOTIFICACIONES = "/app/notificaciones"
const PREFIJO_COMUNICACIONES = "/app/comunicaciones/"

/** El grupo «Administración» trae esta misma ruta: sin el submódulo Registro de actividad no puede abrirla. */
const RUTA_REGISTRO_ACTIVIDAD = "/app/registro-de-actividad/sesiones"

/**
 * Aplana el catálogo a lo que pinta el sidebar: un árbol de un solo nivel
 * {title,url,icon,items?:{title,url}[]}.
 *
 * Dos reglas que salen del dato real:
 *
 * - **Un grupo (raíz, `idParent === null`) con hijos no tiene ruta propia
 *   navegable** — es un contenedor, no una pantalla. Hereda la de su primer
 *   hijo, que es a donde lleva al abrirlo. Se ignora el `path` propio del
 *   grupo aunque el backend lo traiga cargado: visto en real, un valor suelto
 *   ahí (que ni siquiera correspondía a ninguno de sus hijos) mandaba a una
 *   URL que no existe en el front.
 * - **Una raíz sin hijos visibles es una pantalla de primer nivel** y usa su
 *   propio `path`. Así se siembran `COMUNICADOS_TERRITORIAL` (V562: consulta
 *   territorial de comunicados del Supervisor y el Administrador territorial,
 *   fuera de Comunicaciones para no arrastrar el chat, en el que no
 *   participan) y `PROCESOS`. Antes se descartaban y el Supervisor territorial
 *   no tenía cómo llegar a sus comunicados desde el menú (QA 94). Los hijos
 *   ocultos (`PROCESOS_CREAR`) son permisos, no entradas del menú.
 * - **`visible: false` no se pinta.** Es el interruptor que maneja la pantalla
 *   de configuración de roles y menús; un grupo oculto se lleva a sus ítems.
 *
 * Lo que quede sin ruta después de eso (un grupo vacío, un ítem sin url) no se
 * puede navegar, así que no entra al menú.
 */
export function toNavItemDtos(menus: MenuSource[]): NavItemDto[] {
  const rutas = new Set(menus.map((menu) => menu.path))
  // El acudiente y el estudiante reciben también los menús legacy de Comunicaciones (el acceso por URL los exige),
  // pero su sidebar usa los del portal.
  const tienePortal = rutas.has(RUTA_PORTAL_COMUNICACIONES)
  const esComunicacionesLegacy = (m: MenuSource) => !!m.path?.startsWith(PREFIJO_COMUNICACIONES)
  // Un grupo legacy se va entero (la campana ya cubre Notificaciones); un grupo ajeno con ruta de Comunicaciones se conserva.
  const esGrupoLegacy = (m: MenuSource) => {
    if (m.idParent !== null) return false
    const hijos = menus.filter((h) => h.idParent === m.id && h.visible !== false && h.path)
    const soloLegacy = hijos.every((h) => esComunicacionesLegacy(h) || h.path === RUTA_NOTIFICACIONES)
    return esComunicacionesLegacy(m) || (hijos.length > 0 && soloLegacy && !m.path?.startsWith("/app/portal"))
  }
  const ocultoPorPortal = (m: MenuSource) => tienePortal && (esComunicacionesLegacy(m) || esGrupoLegacy(m))
  const visibles = menus.filter(
    (menu) =>
      menu.visible !== false &&
      !esMenuDePigse(menu) &&
      !ocultoPorPortal(menu) &&
      !OCULTAR_SI_TIENE.some((regla) => menu.path === regla.ruta && rutas.has(regla.siTiene)),
  )
  const sorted = [...visibles].sort((a, b) => a.menuOrder - b.menuOrder)

  const childrenByParent = new Map<number, MenuSource[]>()
  for (const menu of sorted) {
    if (menu.idParent === null) continue
    const siblings = childrenByParent.get(menu.idParent) ?? []
    siblings.push(menu)
    childrenByParent.set(menu.idParent, siblings)
  }

  return sorted
    .filter((menu) => menu.idParent === null)
    .map((menu): NavItemDto | null => {
      const children = (childrenByParent.get(menu.id) ?? []).filter((child) => child.path)
      const url = children[0]?.path ?? menu.path ?? null
      if (!url || (!children.length && url === RUTA_REGISTRO_ACTIVIDAD)) return null

      return {
        title: menu.name,
        url,
        icon: menu.icon,
        maxLines: menu.maxLines,
        ...(children.length
          ? {
              items: children.map((child) => ({
                title: child.name,
                url: child.path!,
                maxLines: child.maxLines,
              })),
            }
          : {}),
      }
    })
    .filter((item): item is NavItemDto => item !== null)
}
