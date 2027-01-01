
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowSquareOutIcon, SparkleIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"

import type {
  AreaFormativa,
  EstudianteFormativo,
  ObjetivoObservacion,
  RegistroFormativo,
} from "@/features/academic-management/reports/api/types/formativo"
import { AdjuntoEnlace } from "@/features/academic-management/reports/components/formativo/adjunto-enlace"
import { EstadoObservacionBadge } from "@/features/academic-management/reports/components/formativo/estado-observacion-badge"
import { objetivosObservacion } from "@/features/academic-management/reports/utils/agrupar-formativo"
import { fechaCorta } from "@/features/academic-management/reports/utils/fecha-corta"

function TarjetaActividad({ registro }: { registro: RegistroFormativo }) {
  const fecha = fechaCorta(registro.actualizadoEn)
  return (
    <li className="flex flex-col gap-1 rounded-md border border-input bg-background px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">{registro.actividad}</span>
        {registro.momentoNombre && (
          <Badge variant="soft" color="info">
            {registro.momentoNombre}
          </Badge>
        )}
        {fecha && <span className="text-xs text-muted-foreground">{fecha}</span>}
      </div>
      {registro.observacion && <p className="text-sm whitespace-pre-line">{registro.observacion}</p>}
      {(registro.archivos.length > 0 || registro.enlace) && (
        <div className="flex flex-wrap gap-x-3">
          {registro.enlace && (
            <Button
              variant="link"
              size="sm"
              nativeButton={false}
              render={<a href={registro.enlace} target="_blank" rel="noopener noreferrer" />}
            >
              <ArrowSquareOutIcon data-icon="inline-start" />
              Abrir enlace
            </Button>
          )}
          {registro.archivos.map((archivoId, i) => (
            <AdjuntoEnlace key={archivoId} archivoId={archivoId} numero={i + 1} />
          ))}
        </div>
      )}
    </li>
  )
}

interface BloqueAreaProps {
  area: AreaFormativa
  objetivo: ObjetivoObservacion
  puedeObservar: boolean
  onGenerar: (objetivo: ObjetivoObservacion) => void
}

function BloqueArea({ area, objetivo, puedeObservar, onGenerar }: BloqueAreaProps) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h4 className="text-sm font-semibold">{area.nombre}</h4>
        <EstadoObservacionBadge estado={area.estadoObservacion} />
        <span className={ACTIONS_BUTTON_HOVER_CLASS}>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  disabled={!puedeObservar}
                  aria-label={`Generar observación del período de ${area.nombre}`}
                  onClick={() => onGenerar(objetivo)}
                />
              }
            >
              <SparkleIcon />
            </TooltipTrigger>
            <TooltipContent>Generar observación del período</TooltipContent>
          </Tooltip>
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {area.registros.map((registro) => (
          <TarjetaActividad key={registro.actividadId} registro={registro} />
        ))}
      </ul>
    </section>
  )
}

interface DetalleFormativoEstudianteProps {
  estudiante: EstudianteFormativo
  puedeObservar: boolean
  onGenerar: (objetivo: ObjetivoObservacion) => void
}

/** Fila expandida: un bloque por área o dimensión con una tarjeta por actividad registrada en el período. */
export function DetalleFormativoEstudiante({ estudiante, puedeObservar, onGenerar }: DetalleFormativoEstudianteProps) {
  const objetivos = objetivosObservacion(estudiante)
  return (
    <div className="flex flex-col gap-4 bg-muted/30 px-6 py-4">
      {estudiante.areas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin registros formativos por el momento</p>
      ) : (
        estudiante.areas.map((area, i) => (
          <BloqueArea
            key={area.asignaturaId ?? "transversal"}
            area={area}
            objetivo={objetivos[i]}
            puedeObservar={puedeObservar}
            onGenerar={onGenerar}
          />
        ))
      )}
    </div>
  )
}
