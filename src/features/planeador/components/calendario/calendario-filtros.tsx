import { Button } from "@/components/ui/button"
import { FunnelIcon } from "@/components/ui/icons"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SELECCIONE_VALUE, toSelectItemsMap, type SelectOption } from "@/lib/catalog-options"
import type { FiltrosCalendario } from "@/features/planeador/hooks/use-planeador-calendario-vista"

interface CampoFiltroProps {
  etiqueta: string
  opciones: SelectOption<number>[]
  valor: number | undefined
  onCambio: (valor: number | undefined) => void
}

function CampoFiltro({ etiqueta, opciones, valor, onCambio }: CampoFiltroProps) {
  const todas = [{ value: SELECCIONE_VALUE, label: "Todos" }, ...opciones]
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs">{etiqueta}</span>
      <Select
        items={toSelectItemsMap(todas)}
        value={valor ?? SELECCIONE_VALUE}
        onValueChange={(v) => onCambio(v === SELECCIONE_VALUE || v == null ? undefined : Number(v))}
      >
        <SelectTrigger variant="outlined" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {todas.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

interface CalendarioFiltrosProps {
  filtros: FiltrosCalendario
  opcionesGrupo: SelectOption<number>[]
  opcionesArea: SelectOption<number>[]
  opcionesPeriodo: SelectOption<number>[]
  onCambio: (filtros: FiltrosCalendario) => void
  cantidad: number
}

/** Panel «Filtros»: Grado/grupo, Área y Período de evaluación, con las opciones de los endpoints del Planeador. */
export function CalendarioFiltros({
  filtros,
  opcionesGrupo,
  opcionesArea,
  opcionesPeriodo,
  onCambio,
  cantidad,
}: CalendarioFiltrosProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" color="neutral" size="sm">
            <FunnelIcon data-icon="inline-start" />
            Filtros{cantidad > 0 ? ` (${cantidad})` : ""}
          </Button>
        }
      />
      <PopoverContent align="end" className="flex w-72 flex-col gap-3">
        <CampoFiltro
          etiqueta="Grado y grupo"
          opciones={opcionesGrupo}
          valor={filtros.grupoId}
          onCambio={(grupoId) => onCambio({ ...filtros, grupoId })}
        />
        {opcionesArea.length > 0 && (
          <CampoFiltro
            etiqueta="Área"
            opciones={opcionesArea}
            valor={filtros.asignaturaId}
            onCambio={(asignaturaId) => onCambio({ ...filtros, asignaturaId })}
          />
        )}
        <CampoFiltro
          etiqueta="Período de evaluación"
          opciones={opcionesPeriodo}
          valor={filtros.periodoId}
          onCambio={(periodoId) => onCambio({ ...filtros, periodoId })}
        />
      </PopoverContent>
    </Popover>
  )
}
