// Must match the cookie name hardcoded inside src/components/ui/sidebar.tsx
// (SIDEBAR_COOKIE_NAME) — that constant isn't exported.
const SIDEBAR_COOKIE_NAME = "sidebar_state"

// Sin elección guardada, por debajo de este ancho (tableta) arranca en íconos para dejar sitio al contenido.
const ANCHO_MENU_ABIERTO = 1280

export function getInitialSidebarOpen(): boolean {
  const match = document.cookie.match(new RegExp(`${SIDEBAR_COOKIE_NAME}=([^;]+)`))
  return match ? match[1] === "true" : window.innerWidth >= ANCHO_MENU_ABIERTO
}
