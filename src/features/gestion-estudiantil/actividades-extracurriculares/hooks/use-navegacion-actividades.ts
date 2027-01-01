import { useCallback } from "react"
import { useNavigate } from "@tanstack/react-router"

import { paths } from "@/config/paths"

/** Navegación entre el listado, la actividad (nueva, detalle, edición) y el servicio social de un estudiante. */
export function useNavegacionActividades() {
  const navigate = useNavigate()

  const ir = useCallback((to: string, search?: Record<string, string>) => navigate({ to, search } as never), [navigate])

  const irListado = useCallback(
    (tab?: "servicio-social") => ir(paths.app.actividadesExtracurriculares.getHref(), tab ? { tab } : undefined),
    [ir],
  )
  // Nueva y Modificar son modales sobre la pantalla actual (listado o detalle): se abren con `?nueva` / `?modificar=id`.
  const irNueva = useCallback(
    () =>
      navigate({
        to: paths.app.actividadesExtracurriculares.getHref(),
        search: (prev: Record<string, unknown>) => ({ tab: prev.tab, nueva: true }),
      } as never),
    [navigate],
  )
  const irActividad = useCallback((id: number) => ir(paths.app.actividadDetalle.getHref(id)), [ir])
  const irEditar = useCallback(
    (id: number) => navigate({ to: ".", search: (prev: Record<string, unknown>) => ({ ...prev, modificar: id }) } as never),
    [navigate],
  )
  const cerrarFormulario = useCallback(
    () =>
      navigate({
        to: ".",
        search: (prev: Record<string, unknown>) => ({ ...prev, nueva: undefined, modificar: undefined }),
        replace: true,
      } as never),
    [navigate],
  )
  const irServicioSocial = useCallback(
    (matricula: number) => ir(paths.app.servicioSocialEstudiante.getHref(matricula)),
    [ir],
  )

  return { irListado, irNueva, irActividad, irEditar, cerrarFormulario, irServicioSocial }
}
