import type { RequestHandler } from "msw"

/**
 * MSW lee las cookies y evalúa la URL en cada handler, uno por uno. Con más de mil, cada petición
 * bloquea el navegador. Este filtro descarta antes los que no pueden coincidir.
 */
type Entrada = { handler: RequestHandler; metodo: RegExp | string | null; prefijo: string }

/** Tramo fijo del path hasta el primer parámetro o comodín. Vacío = no se puede descartar por URL. */
export function prefijoFijo(path: unknown): string {
  if (typeof path !== "string") return ""
  const relativo = path.replace(/^\*(?=\/)/, "")
  if (!relativo.startsWith("/")) return ""
  return relativo
    .match(/^[\w/.-]*/)![0]
    .replace(/\/$/, "")
    .toLowerCase()
}

function indexar(handler: RequestHandler): Entrada {
  const info = handler.info as { method?: RegExp | string; path?: unknown }
  return { handler, metodo: info.method ?? null, prefijo: prefijoFijo(info.path) }
}

const aceptaMetodo = (metodo: Entrada["metodo"], pedido: string) =>
  metodo === null || (typeof metodo === "string" ? metodo.toUpperCase() === pedido : metodo.test(pedido))

/** Devuelve, en el mismo orden, los handlers que podrían responder a la petición. */
export function crearFiltro(handlers: readonly RequestHandler[]) {
  const entradas = handlers.map(indexar)
  return (request: Request): RequestHandler[] => {
    const metodo = request.method.toUpperCase()
    const ruta = new URL(request.url).pathname.toLowerCase()
    return entradas
      .filter((e) => aceptaMetodo(e.metodo, metodo) && ruta.includes(e.prefijo))
      .map((e) => e.handler)
  }
}
