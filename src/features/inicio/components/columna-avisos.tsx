import { Link } from "@tanstack/react-router"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { ArrowSquareOutIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"

import { useNotificacionesInfiniteQuery } from "@/features/notificaciones/api/query/use-notificaciones-query"
import { tiempoRelativo } from "@/features/notificaciones/lib/agrupar-por-dia"

/** Avisos de la columna derecha: los 5 más recientes de la campana, sin duplicarla, con un enlace a todos. */
export function ColumnaAvisos() {
  const { data, isPending, isError } = useNotificacionesInfiniteQuery()
  const avisos = data?.pages[0]?.items.slice(0, 5) ?? []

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
        {isPending ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-8" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-muted-foreground">No se pudieron cargar los avisos.</p>
        ) : avisos.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tiene avisos.</p>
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
