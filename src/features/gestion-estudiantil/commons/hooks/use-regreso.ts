import { useLocation, useMatches, useNavigate, useRouter } from "@tanstack/react-router"

import { resolveBreadcrumbTrail } from "@/config/breadcrumbs"

import { buscarRegreso, describirPagina, indiceDe, leerRecorrido } from "@/features/gestion-estudiantil/commons/utils/regreso"

interface Listado {
  /** Rótulo del listado del módulo: el regreso cuando se entra directo. */
  ruta: string
  to: string
  search?: Record<string, unknown>
}

/**
 * Regreso de una pantalla de detalle, para `ruta` y `onVolver` de `TableScreenTitle`: nombra la pantalla desde la que
 * se abrió («Observador» si el caso se abrió desde una anotación) y lleva justo a ella, con sus filtros en la URL.
 */
export function useRegreso({ ruta, to, search }: Listado) {
  const router = useRouter()
  const navigate = useNavigate()
  const location = useLocation()
  const migas = resolveBreadcrumbTrail(useMatches())
  const actual = describirPagina(location.pathname, migas)
  const previa = buscarRegreso(leerRecorrido(), indiceDe(location.state), location.pathname)

  if (!previa) return { ruta, volver: () => navigate({ to, search } as never) }
  const { pagina, pasos } = previa
  const mismaSeccion = pagina.seccion === actual?.seccion
  return {
    ruta: mismaSeccion ? (pagina.detalle ?? ruta) : pagina.seccion,
    volver: () => router.history.go(pasos),
  }
}
