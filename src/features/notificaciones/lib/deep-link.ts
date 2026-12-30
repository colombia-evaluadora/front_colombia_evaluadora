/** Invitación a un grupo del chat (acudientes): la notificación ofrece Aceptar / Rechazar. */
export const TIPO_INVITACION_GRUPO = "CHAT_GRUPO_INVITACION"

/** Destino cuando el deep link no es válido (spec "Deep link externo"). */
export const DEEP_LINK_FALLBACK = "/app/notificaciones"

/**
 * Solo se aceptan rutas internas de la app (`/app/...`). Cualquier otra cosa
 * —URL absoluta, `//host`, `javascript:`, `/app` sin barra final, rutas con
 * `..`— cae a la bandeja: el deep link lo arma el backend a partir de eventos
 * de dominio y no debe poder sacar al usuario de la app.
 */
export function safeDeepLink(link: string | null | undefined): string {
  if (!link) return DEEP_LINK_FALLBACK
  const trimmed = link.trim()
  if (!trimmed.startsWith("/app/")) return DEEP_LINK_FALLBACK
  if (trimmed.startsWith("//") || trimmed.includes("\\")) return DEEP_LINK_FALLBACK
  const pathname = trimmed.split(/[?#]/)[0]
  if (pathname.split("/").some((segment) => segment === ".." || segment === ".")) return DEEP_LINK_FALLBACK
  return conAlias(trimmed, pathname)
}

/**
 * Rutas que el backend arma con otro nombre que el del router. `AUTORIZACION_PENDIENTE`
 * (sso #1004) llevaba a `/app/cuenta?seccion=autorizaciones`; Mi cuenta vive en `/app/mi-cuenta`.
 * El SSO ya manda `/app/mi-cuenta`, pero los avisos entregados antes conservan el enlace viejo en
 * la bandeja: este alias se queda por compatibilidad.
 */
const DEEP_LINK_ALIAS: Record<string, string> = {
  "/app/cuenta": "/app/mi-cuenta",
  "/app/gestion-estudiantil/inclusion/piar": "/app/gestion-estudiantil/inclusion-orientacion",
}

/**
 * Igual que `DEEP_LINK_ALIAS`, para rutas con id: el proceso disciplinario conserva el suyo; la
 * remisión y la próxima cita abren la pestaña Orientación, que no tiene ruta por registro.
 */
const DEEP_LINK_ALIAS_PATRON: [RegExp, string][] = [
  [/^\/app\/gestion-estudiantil\/convivencia\/proceso\/(\d+)$/, "/app/gestion-estudiantil/convivencia/procesos/$1"],
  [
    /^\/app\/gestion-estudiantil\/orientacion(?:\/remisiones\/\d+)?$/,
    "/app/gestion-estudiantil/inclusion-orientacion?tab=orientacion",
  ],
]

function conAlias(link: string, pathname: string): string {
  const ruta = pathname.endsWith("/") ? pathname.slice(0, -1) : pathname
  const patron = DEEP_LINK_ALIAS_PATRON.find(([re]) => re.test(ruta))
  const destino = DEEP_LINK_ALIAS[ruta] ?? (patron && ruta.replace(patron[0], patron[1]))
  return destino ? destino + link.slice(pathname.length) : link
}

/** Etiqueta del contador de la campana: tope `9+` (requerimiento: el badge no crece a dos cifras). */
export function formatContador(n: number): string {
  if (!n || n < 0) return "0"
  return n > 9 ? "9+" : String(n)
}

/** "Ana y 4 más reaccionaron…": prefijo de actores de una entrada agrupada (D-2.4). */
export function formatActores(actores: string[], conteo: number): string | null {
  if (actores.length === 0) return null
  const total = Math.max(conteo, actores.length)
  if (total <= 1) return actores[0]
  return `${actores[0]} y ${total - 1} más`
}

/**
 * Tipos cuyo actor es siempre el propio dueño de la bandeja: `APP_ACCION` es la
 * confirmación de una escritura que hizo el usuario (sso V590 encola el aviso
 * para quien actuó, con `app.user_id` como actor). Anteponer su nombre
 * ("Laura Martínez: Áreas oficiales: …") no aporta nada. Los avisos del sistema
 * (`INFORME_DESACTUALIZADO`, `CIERRE_ACADEMICO`) tampoco tienen un actor que nombrar.
 */
const TIPOS_SIN_PREFIJO_DE_ACTOR = new Set(["APP_ACCION", "INFORME_DESACTUALIZADO", "CIERRE_ACADEMICO"])

/** El backend a veces manda como actor el id de la cuenta («197867») o el proceso («reintegracion»): no es un nombre. */
const esNombre = (actor: string) => /\p{Lu}/u.test(actor)

/** Título visible: con el prefijo de actores solo si los actores son otras personas. */
export function tituloNotificacion(n: { tipo: string; titulo: string; actores: string[]; conteo: number }): string {
  const actores = TIPOS_SIN_PREFIJO_DE_ACTOR.has(n.tipo) || !n.actores.every(esNombre) ? null : formatActores(n.actores, n.conteo)
  return actores ? `${actores}: ${n.titulo}` : n.titulo
}

/** El comunicado se anuló: el backend reescribe el aviso y no hay nada que abrir. */
export function esAvisoNoDisponible(n: { titulo: string }): boolean {
  return n.titulo.trim().toLowerCase() === "comunicado no disponible"
}

const CONSULTAR_INSCRIPCION = "/consultar-inscripcion"

const RUTAS_PORTAL: { origen: RegExp; destino: (m: RegExpMatchArray, query: URLSearchParams, tipo?: string) => string }[] = [
  {
    origen: /^\/app\/comunicaciones\/comunicados\/detalle\/([^/]+)$/,
    destino: (m) => `/app/portal/comunicados?comunicado=${m[1]}`,
  },
  {
    origen: /^\/app\/comunicaciones\/comunicados$/,
    destino: (_, q) => (q.get("comunicado") ? `/app/portal/comunicados?comunicado=${q.get("comunicado")}` : "/app/portal/comunicados"),
  },
  {
    origen: /^\/app\/comunicaciones\/chat$/,
    destino: (_, q, tipo) => {
      const canal = q.get("canal") ?? q.get("conversacion")
      if (!canal) return "/app/portal/mensajes"
      if (tipo === "CHAT_COMUNICADO") return `/app/portal/comunicados?comunicado=${canal}`
      const mensaje = q.get("mensaje")
      return `/app/portal/mensajes?conversacion=${canal}${mensaje ? `&mensaje=${mensaje}` : ""}`
    },
  },
  {
    origen: /^\/app\/comunicaciones\/procesos\/detalle\/([^/]+)$/,
    destino: (m) => `/app/portal/mis-procesos?proceso=${m[1]}`,
  },
  { origen: /^\/app\/comunicaciones\/procesos$/, destino: () => "/app/portal/mis-procesos" },
]

/**
 * Avisos de Gestión estudiantil que solo recibe el acudiente (V265, V613): el backend los enlaza a la pantalla del
 * funcionario. Se decide por tipo, así el aviso de un funcionario que también es acudiente no cambia de destino.
 */
const AVISOS_DEL_ACUDIENTE: Record<string, string> = {
  CITACION_PROGRAMADA: "/app/portal/citaciones",
  CITACION_REPROGRAMADA: "/app/portal/citaciones",
  CITACION_CANCELADA: "/app/portal/citaciones",
  CITACION_RECORDATORIO: "/app/portal/citaciones",
  COMPROMISO_NUEVO: "/app/portal/compromisos",
  PROCESO_DISCIPLINARIO_CARGOS: "/app/portal/procesos-disciplinarios",
  PROCESO_DISCIPLINARIO_DECISION: "/app/portal/procesos-disciplinarios",
  PROCESO_DISCIPLINARIO_ARCHIVADO: "/app/portal/procesos-disciplinarios",
  PROCESO_DISCIPLINARIO_RECURSO: "/app/portal/procesos-disciplinarios",
  PROCESO_DISCIPLINARIO_FECHAS: "/app/portal/procesos-disciplinarios",
}

/**
 * Para quien tiene el portal en su menú, los enlaces del backoffice (comunicados, chat, procesos)
 * se abren en su pantalla del portal. El tipo decide comunicado o mensaje porque ambos comparten
 * la URL del chat. Sin el menú del portal el enlace no cambia.
 */
export function traducirDeepLinkPortal(link: string, tienePortal: boolean, tipo?: string): string {
  if (!tienePortal) return link
  if (tipo && AVISOS_DEL_ACUDIENTE[tipo] && link.startsWith("/app/gestion-estudiantil/")) return AVISOS_DEL_ACUDIENTE[tipo]
  if (tipo?.startsWith("COMPLEMENTARIA_")) {
    const matricula = link.match(/[?&]matricula=(\d+)/)?.[1]
    return matricula ? `/app/portal/postulacion?matricula=${matricula}` : "/app/portal/postulacion"
  }
  // La autorización de un traslado o de una complementaria no tiene inscripción: se da en Mi cuenta.
  if (tipo === "AUTORIZACION_PENDIENTE" && /[?&]proceso=/.test(link)) return link
  if (tipo?.startsWith("INSCRIPCION_ADMITIDA") || tipo === "AUTORIZACION_PENDIENTE") return CONSULTAR_INSCRIPCION
  const [pathname, query = ""] = link.split("?")
  const ruta = pathname.endsWith("/") ? pathname.slice(0, -1) : pathname
  for (const { origen, destino } of RUTAS_PORTAL) {
    const m = ruta.match(origen)
    if (m) return destino(m, new URLSearchParams(query), tipo)
  }
  return link
}
