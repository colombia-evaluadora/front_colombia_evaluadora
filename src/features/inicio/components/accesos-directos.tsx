import { Link } from "@tanstack/react-router"

import { EstadoVacio } from "@/components/estado-vacio"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { ArrowSquareOutIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { AccesoDirecto } from "@/features/inicio/api/types/inicio"

/**
 * Rol sin tarjetas propias (H.1.GES.1b): en lugar de Requiere su atención e Indicadores y gráficas, una tarjeta por
 * cada vista en la que el rol tiene Acceso, con Ver ↗ hacia ella, hasta que el Superadministrador le asigne
 * tarjetas en Tarjetas del Inicio (Regla 52).
 */
export function AccesosDirectos({ accesos }: { accesos: AccesoDirecto[] }) {
  return (
    <section aria-labelledby="inicio-accesos" className="flex flex-col gap-3">
      <h2 id="inicio-accesos" className="text-base font-semibold">
        Accesos directos
      </h2>
      {accesos.length === 0 ? (
        <EstadoVacio className="rounded-lg border border-border bg-card">Su rol todavía no tiene vistas con Acceso.</EstadoVacio>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {accesos.map((a) => (
            <li key={a.ruta} className={`flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-4 ${ACTIONS_BUTTON_HOVER_CLASS}`}>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{a.vista}</span>
                <span className="text-xs text-muted-foreground">{a.permiso}</span>
              </div>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      color="neutral"
                      size="icon-sm"
                      aria-label={`Ver ${a.vista}`}
                      nativeButton={false}
                      render={<Link to={a.ruta} />}
                    />
                  }
                >
                  <ArrowSquareOutIcon />
                </TooltipTrigger>
                <TooltipContent>Ver {a.vista}</TooltipContent>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
