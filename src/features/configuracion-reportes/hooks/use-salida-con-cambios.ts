import { useBlocker } from "@tanstack/react-router"

export interface Ubicacion {
  pathname: string
  search: object
}

const cambiaDeRuta = (actual: Ubicacion, siguiente: Ubicacion) => actual.pathname !== siguiente.pathname

/**
 * Salir con cambios sin guardar (menú, miga, Atrás, «Cerrar» o recargar) pregunta antes. `seSale` dice qué navegación
 * deja el formulario: por defecto, cambiar de ruta (no de pestaña dentro de la misma).
 */
export function useSalidaConCambios(
  hayCambios: boolean,
  seSale: (actual: Ubicacion, siguiente: Ubicacion) => boolean = cambiaDeRuta,
) {
  const salida = useBlocker({
    shouldBlockFn: ({ current, next }) => hayCambios && seSale(current, next),
    enableBeforeUnload: () => hayCambios,
    withResolver: true,
  })

  return {
    preguntando: salida.status === "blocked",
    seguir: () => salida.reset?.(),
    descartar: () => salida.proceed?.(),
  }
}
