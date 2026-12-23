import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ArrowsLeftRightIcon } from "@/components/ui/icons"
import { EstadoVacio } from "@/components/estado-vacio"

import type { ComiteDetalle, IntegranteComite } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { AvisoCargosVacios } from "@/features/gestion-estudiantil/convivencia/components/comite/aviso-cargos-vacios"
import { DialogReemplazarIntegrante } from "@/features/gestion-estudiantil/convivencia/components/comite/dialog-reemplazar-integrante"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { dia } from "@/features/gestion-estudiantil/convivencia/utils/comite"

interface Props {
  comite: ComiteDetalle
  puedeGestionar: boolean
}

/** «Integrantes del Comité» en el orden en que llegan: Cargo, Nombre, Desde y Reemplazar (G.2.COM.SES.1). */
export function RecuadroIntegrantes({ comite, puedeGestionar }: Props) {
  const [reemplazando, setReemplazando] = useState<IntegranteComite | null>(null)
  const vigentes = comite.integrantes.filter((i) => i.vigente)
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        <SeccionPlegable
          titulo={`Integrantes del comité (${vigentes.length})`}
        >
          {vigentes.length === 0 ? (
            <EstadoVacio>No hay integrantes vigentes.</EstadoVacio>
          ) : (
            <ul className="divide-y divide-border">
              {vigentes.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <span className="w-48 shrink-0 font-medium">{i.cargo_nombre}</span>
                  <span className="min-w-0 flex-1 truncate">{i.nombre}</span>
                  {i.estamento && <span className="shrink-0 text-xs text-muted-foreground">{i.estamento}</span>}
                  <span className="shrink-0 text-xs text-muted-foreground">Desde {formatFecha(dia(i.desde))}</span>
                  {/* Siempre visible: sin permiso queda deshabilitada, no oculta. */}
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          color="neutral"
                          aria-label={`Reemplazar ${i.cargo_nombre}`}
                          disabled={!puedeGestionar}
                          onClick={() => setReemplazando(i)}
                        />
                      }
                    >
                      <ArrowsLeftRightIcon />
                    </TooltipTrigger>
                    <TooltipContent>Reemplazar</TooltipContent>
                  </Tooltip>
                </li>
              ))}
            </ul>
          )}
        </SeccionPlegable>
      </div>
      <AvisoCargosVacios cargos={comite.cargos_vacios} accion={puedeGestionar ? "Agréguelos en Integrantes." : undefined} />
      <DialogReemplazarIntegrante integrante={reemplazando} periodo={comite.fk_periodo} onClose={() => setReemplazando(null)} />
    </div>
  )
}
