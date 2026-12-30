import { Link } from "@tanstack/react-router"

import { EstadoVacio } from "@/components/estado-vacio"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { ArrowSquareOutIcon, BellIcon, WarningIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"

import { useAvisosLicencia } from "@/features/administration/licencia/hooks/use-avisos-licencia"
import { useNotificacionesInfiniteQuery } from "@/features/notificaciones/api/query/use-notificaciones-query"
import { TIPO_LICENCIA } from "@/features/notificaciones/api/ui-mappings"
import { tiempoRelativo } from "@/features/notificaciones/lib/agrupar-por-dia"

const MAXIMO = 5

/** Avisos de la columna derecha: los 5 más recientes de la campana, sin duplicarla, con un enlace a todos. */
export function ColumnaAvisos() {
  const { data, isPending, isError, error, refetch } = useNotificacionesInfiniteQuery()
  const deLicencia = useAvisosLicencia()
  // Los vigentes de la licencia van arriba con su efecto; su copia de la campana no se repite.
  const avisos = (data?.pages[0]?.items ?? [])
    .filter((a) => deLicencia.length === 0 || a.tipo !== TIPO_LICENCIA)
    .slice(0, MAXIMO - deLicencia.length)

  return (
    <section aria-labelledby="inicio-avisos" className="flex flex-col gap-3">
      <h2 id="inicio-avisos" className="text-base font-semibold">
        Avisos
      </h2>
      <div className="rounded-lg border border-border bg-card p-4">
        <div className={`mb-2 flex items-center justify-between gap-2 ${ACTIONS_BUTTON_HOVER_CLASS}`}>
          <h3 className="text-sm font-semibold">Últimos 5 avisos</h3>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  aria-label="Ver todos los avisos"
                  nativeButton={false}
                  render={<Link to={paths.app.notificaciones.getHref()} />}
                />
              }
            >
              <ArrowSquareOutIcon />
            </TooltipTrigger>
            <TooltipContent>Ver todos los avisos</TooltipContent>
          </Tooltip>
        </div>
        {deLicencia.length > 0 && (
          <ul className={cn("divide-y divide-border text-sm", avisos.length > 0 && "border-b border-border")}>
            {deLicencia.map((a) => (
              <li key={a.titulo} className="py-2">
                <Link
                  to={paths.app.licencia.getHref()}
                  className="flex items-start gap-2 rounded-sm hover:underline"
                >
                  <WarningIcon
                    aria-hidden
                    className={cn("mt-0.5 size-4 shrink-0", a.variante === "destructive" ? "text-red" : "text-yellow")}
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-medium">{a.titulo}</span>
                    <span className="text-xs text-muted-foreground">{a.efecto}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {isPending ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-8" />
            ))}
          </div>
        ) : isError ? (
          <ErrorNoticeBanner error={error} fallback="No se pudieron cargar los avisos." action={{ label: "Reintentar", onClick: () => void refetch() }} />
        ) : avisos.length === 0 ? (
          deLicencia.length === 0 && (
            <EstadoVacio icono={<BellIcon />} className="py-4">
              No tiene avisos.
            </EstadoVacio>
          )
        ) : (
          <ul className="divide-y divide-border text-sm">
            {avisos.map((a) => (
              <li key={a.id} className="py-2">
                <Link to={a.deepLink} className="flex items-baseline justify-between gap-3 rounded-sm hover:underline">
                  <span className="min-w-0">{a.titulo}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{tiempoRelativo(a.creadaEn)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
