import { format } from "date-fns"

/** Sección del portal que abre una ruta: `/app/portal/informes/12` → `informes`. Fuera del portal, null. */
export function seccionPortal(pathname: string): string | null {
  return /^\/app\/portal\/([a-z][a-z0-9-]{1,39})(?:\/|$)/.exec(pathname)?.[1] ?? null
}

/** Una consulta cuenta una vez por estudiante, sección y día: con la misma clave no se vuelve a enviar. */
export const claveConsulta = (matriculaId: number, seccion: string, hoy = new Date()) =>
  `${matriculaId}|${seccion}|${format(hoy, "yyyy-MM-dd")}`
