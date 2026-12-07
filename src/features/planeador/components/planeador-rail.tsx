import { useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"

import { LoadingLabel } from "@/components/offline/loading-label"
import { Button } from "@/components/ui/button"
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import {
  formatDate,
  parseLocalDate,
  todayDateOnly,
} from "@/features/academic-management/commons/utils/fechas"
import { prefetchActividadDetalle } from "@/features/planeador/api/query/use-actividad-detalle-query"
import { ActividadCard } from "@/features/planeador/components/actividad-card"
import type { usePlaneadorRailDatos } from "@/features/planeador/hooks/use-planeador-rail-datos"
import { PlaneadorSoloLecturaScope } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { esAjena } from "@/features/planeador/lib/docente-dueno"
import { getErrorMessage } from "@/lib/api-client"

interface PlaneadorRailProps {
  rail: ReturnType<typeof usePlaneadorRailDatos>
  dia: string
  setDia: (dia: string) => void
  buscar: string | undefined
  mostrarDocente: boolean
  actividadId: string | undefined
  setActividadId: (id: string | undefined) => void
  setMode: (id: string, modo: "grades" | "approval") => void
}

/** Rail izquierdo: actividades del día activo con su navegación de día a día. */
export function PlaneadorRail({
  rail,
  dia,
  setDia,
  buscar,
  mostrarDocente,
  actividadId,
  setActividadId,
  setMode,
}: PlaneadorRailProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { actividades, diaAnterior, diaSiguiente, isPending, isError, error, refetch } = rail

  return (
    <div className="flex flex-col gap-3 md:absolute md:inset-0">
      {/* El rail mide 180/210 px: los botones se achican por className (h-6/size-6) bajo el xs del DS. */}
      <div className="flex items-center justify-between gap-0.5">
        <Button
          variant="soft"
          color="muted"
          size="xs"
          disabled={dia === todayDateOnly()}
          className="h-6 rounded-none px-2 text-[11px] tracking-wide uppercase"
          onClick={() => setDia(todayDateOnly())}
        >
          Hoy
        </Button>
        <span className="text-muted-foreground text-[11px] font-medium tracking-wide whitespace-nowrap uppercase">
          {(parseLocalDate(dia) ?? new Date()).toLocaleDateString("es-CO", { weekday: "long", day: "2-digit" })}
        </span>
        <div className="flex gap-0">
          {[
            { etiqueta: "Día anterior", destino: diaAnterior, Icon: CaretLeftIcon, clase: "border-r-0" },
            { etiqueta: "Día siguiente", destino: diaSiguiente, Icon: CaretRightIcon, clase: "" },
          ].map(({ etiqueta, destino, Icon, clase }) => (
            <Tooltip key={etiqueta}>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    color="neutral"
                    size="icon-xs"
                    aria-label={etiqueta}
                    className={`size-6 rounded-none ${clase}`}
                    disabled={!destino}
                    onClick={() => destino && setDia(destino)}
                  />
                }
              >
                <Icon />
              </TooltipTrigger>
              <TooltipContent>{etiqueta}</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>

      <div className="scrollbar-slim min-h-0 flex-1 overflow-y-auto">
        {isPending && (
          <div className="text-muted-foreground flex items-center justify-center gap-2 px-6 py-8 text-sm">
            <LoadingLabel>Cargando…</LoadingLabel>
          </div>
        )}
        {isError && (
          <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
            <p className="text-red text-sm">{getErrorMessage(error)}</p>
            <Button variant="outline" color="neutral" size="sm" onClick={() => refetch()}>
              Reintentar
            </Button>
          </div>
        )}
        {!isPending && !isError && actividades.length === 0 && (
          <div className="text-muted-foreground px-6 py-8 text-center text-sm">
            {buscar ? `Sin registros que coincidan con "${buscar}".` : `Sin registros vigentes el ${formatDate(dia)}.`}
          </div>
        )}
        {!isPending && !isError && actividades.length > 0 && (
          <ul className="flex flex-col gap-2">
            {actividades.map((actividad) => (
              // Precarga el detalle al apuntar/enfocar la card.
              <li
                key={actividad.id}
                onPointerEnter={() => prefetchActividadDetalle(queryClient, actividad.id)}
                onFocus={() => prefetchActividadDetalle(queryClient, actividad.id)}
              >
                {/* Actividad de otro docente (Coordinador): solo lectura. */}
                <PlaneadorSoloLecturaScope activo={esAjena(actividad)}>
                  <ActividadCard
                    actividad={actividad}
                    mostrarDocente={mostrarDocente}
                    selected={String(actividad.id) === actividadId}
                    onSelect={() => setActividadId(String(actividad.id))}
                    onShowGrades={() => setMode(String(actividad.id), "grades")}
                    onShowApproval={() => setMode(String(actividad.id), "approval")}
                    onEdit={() =>
                      navigate({ to: paths.app.planeadorActividadEditar.getHref(String(actividad.id)) })
                    }
                    // Si se borró la abierta, se cierra el panel (mismo path que `onClose`).
                    onDeleted={() => {
                      if (actividadId === String(actividad.id)) setActividadId(undefined)
                    }}
                  />
                </PlaneadorSoloLecturaScope>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
