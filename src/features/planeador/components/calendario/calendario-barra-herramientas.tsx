import { ChipsSeleccion } from "@/components/chips-seleccion"
import { Button } from "@/components/ui/button"
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/icons"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import type { SelectOption } from "@/lib/catalog-options"
import { CalendarioFiltros } from "@/features/planeador/components/calendario/calendario-filtros"
import type { PlaneadorCalendarioVista } from "@/features/planeador/hooks/use-planeador-calendario-vista"
import { etiquetaRango, type VistaCalendario } from "@/features/planeador/lib/calendario-fechas"

const AYUDA =
  "Pulse una barra para ver la actividad, una clase para registrar la asistencia y un día vacío para crear una actividad en esa fecha. Los días sin clase o inhábiles se ven atenuados."

interface CalendarioBarraHerramientasProps {
  estado: PlaneadorCalendarioVista
  opcionesGrupo: SelectOption<number>[]
  opcionesArea: SelectOption<number>[]
  opcionesPeriodo: SelectOption<number>[]
  /** Texto del (i) del rango; la agenda de solo lectura no ofrece registrar ni crear. */
  ayuda?: string
}

interface Chip {
  clave: string
  texto: string
  quitar: () => void
}

export function CalendarioBarraHerramientas({
  estado,
  opcionesGrupo,
  opcionesArea,
  opcionesPeriodo,
  ayuda = AYUDA,
}: CalendarioBarraHerramientasProps) {
  const { vista, ancla, filtros, setFiltros } = estado
  const nombre = (opciones: SelectOption<number>[], id: number | undefined) =>
    opciones.find((o) => o.value === id)?.label ?? ""
  const chips: Chip[] = [
    filtros.periodoId != null && {
      clave: "periodo",
      texto: `Período: ${nombre(opcionesPeriodo, filtros.periodoId)}`,
      quitar: () => setFiltros({ ...filtros, periodoId: undefined }),
    },
    filtros.grupoId != null && {
      clave: "grupo",
      texto: nombre(opcionesGrupo, filtros.grupoId),
      quitar: () => setFiltros({ ...filtros, grupoId: undefined }),
    },
    filtros.asignaturaId != null && {
      clave: "area",
      texto: nombre(opcionesArea, filtros.asignaturaId),
      quitar: () => setFiltros({ ...filtros, asignaturaId: undefined }),
    },
  ].filter((c): c is Chip => c !== false)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" color="neutral" size="sm" onClick={estado.irHoy}>
        Hoy
      </Button>
      <div className="flex items-center">
        {([-1, 1] as const).map((sentido) => (
          <Tooltip key={sentido}>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  aria-label={sentido === -1 ? "Anterior" : "Siguiente"}
                  onClick={() => estado.mover(sentido)}
                />
              }
            >
              {sentido === -1 ? <CaretLeftIcon /> : <CaretRightIcon />}
            </TooltipTrigger>
            <TooltipContent>{sentido === -1 ? "Anterior" : "Siguiente"}</TooltipContent>
          </Tooltip>
        ))}
      </div>
      <span className="text-sm font-semibold">
        <TituloConAyuda titulo="calendario" ayuda={ayuda}>
          {etiquetaRango(vista, ancla)}
        </TituloConAyuda>
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {chips.length > 0 && (
          <div className="flex min-w-0 flex-1">
            <ChipsSeleccion
              elementos={chips.map((c) => ({ id: c.clave, label: c.texto }))}
              onQuitar={(clave) => chips.find((c) => c.clave === clave)?.quitar()}
            />
          </div>
        )}
        <CalendarioFiltros
          filtros={filtros}
          opcionesGrupo={opcionesGrupo}
          opcionesArea={opcionesArea}
          opcionesPeriodo={opcionesPeriodo}
          onCambio={setFiltros}
          cantidad={chips.length}
        />
        <ToggleGroup
          value={[vista]}
          onValueChange={(valor) => valor[0] && estado.setVista(valor[0] as VistaCalendario)}
          multiple={false}
          spacing={0}
          variant="outline"
        >
          <ToggleGroupItem value="semana" size="sm" aria-label="Vista semana">
            Semana
          </ToggleGroupItem>
          <ToggleGroupItem value="mes" size="sm" aria-label="Vista mes">
            Mes
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  )
}
