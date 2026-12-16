import { paths } from "@/config/paths"
import { useNavItemsQuery } from "@/features/navigation/api/query/use-nav-items-query"
import { safeDeepLink, traducirDeepLinkPortal } from "@/features/notificaciones/lib/deep-link"

const PORTAL_HREF = paths.app.portalComunicados.getHref()

/** La persona tiene Comunicaciones del portal en su menú (acudiente y estudiante). */
export function useTienePortal(): boolean {
  const { data } = useNavItemsQuery()
  return !!data?.some((i) => i.url.startsWith(PORTAL_HREF) || i.items?.some((s) => s.url.startsWith(PORTAL_HREF)))
}

/** Resuelve el destino de un deep link: validado y, si la persona tiene el portal, traducido a él. */
export function useDestinoNotificacion() {
  const tienePortal = useTienePortal()
  return (link: string | null | undefined, tipo?: string) => traducirDeepLinkPortal(safeDeepLink(link), tienePortal, tipo)
}
