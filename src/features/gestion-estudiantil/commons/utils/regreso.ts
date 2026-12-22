import type { AnyRouter } from "@tanstack/react-router"

import { resolveBreadcrumbTrail, type Crumb } from "@/config/breadcrumbs"

/** Una pantalla visitada, tal como la nombra su miga. */
export interface Pagina {
  ruta: string
  /** Módulo al que pertenece (Observador, Convivencia…). */
  seccion: string
  /** Nombre de la pantalla dentro del módulo; `null` si es el listado. */
  detalle: string | null
}

/** Posición en el historial del navegador → pantalla. */
export type Recorrido = Record<number, Pagina>

const GRUPO = "Gestión estudiantil"
const CLAVE = "ge-recorrido"
/** Formularios: ya se guardaron o se cancelaron, así que nunca son el destino de «Volver». */
const FORMULARIO = /\/(nuevo|nueva|nuevo-compromiso|abrir|valorar|editar|caso-convivencia)(\/|$)|\/caso\/[^/]+\/convivencia$/

export function describirPagina(ruta: string, migas: readonly Crumb[]): Pagina | null {
  const ultima = migas.at(-1)
  if (!ultima) return null
  if (migas[0].label !== GRUPO || migas.length < 2) return { ruta, seccion: ultima.label, detalle: null }
  return { ruta, seccion: migas[1].label, detalle: migas.length > 2 ? ultima.label : null }
}

/** La pantalla más cercana hacia atrás a la que tiene sentido volver: ni formularios ni la misma pantalla. */
export function buscarRegreso(recorrido: Recorrido, indice: number, rutaActual: string) {
  for (let i = indice - 1; i >= 0; i--) {
    const pagina = recorrido[i]
    if (!pagina) return null
    if (pagina.ruta !== rutaActual && !FORMULARIO.test(pagina.ruta)) return { pagina, pasos: i - indice }
  }
  return null
}

/** Por pestaña del navegador: sobrevive a recargar, como el propio historial. */
export function leerRecorrido(): Recorrido {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE) ?? "{}") as Recorrido
  } catch {
    return {}
  }
}

export const indiceDe = (state: unknown) => (state as { __TSR_index?: number } | undefined)?.__TSR_index ?? 0

/** Anota cada pantalla visitada en su posición del historial. Se llama una vez, al crear el router. */
export function registrarRecorrido(router: AnyRouter) {
  return router.subscribe("onResolved", ({ toLocation }) => {
    const indice = indiceDe(toLocation.state)
    // Lo que quedaba hacia adelante ya no aplica.
    const recorrido = Object.fromEntries(Object.entries(leerRecorrido()).filter(([i]) => Number(i) < indice)) as Recorrido
    const pagina = describirPagina(toLocation.pathname, resolveBreadcrumbTrail(router.state.matches))
    if (pagina) recorrido[indice] = pagina
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(recorrido))
    } catch {
      // Sin almacenamiento, «Volver» lleva al listado del módulo.
    }
  })
}
