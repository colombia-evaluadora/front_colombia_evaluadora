import { MarcoOpciones } from "@/components/marco-opciones"
import { SelectOpciones } from "@/components/select-opciones"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { EstadisticaSearch } from "@/features/academic-management/reports/api/schema"
import type { OpcionesEstadistica } from "@/features/academic-management/reports/hooks/use-estadistica-opciones"

interface InterruptorProps {
  id: string
  texto: string
  checked: boolean
  onChange: (valor: boolean) => void
  /** Motivo por el que no se puede cambiar; deshabilita el interruptor y se explica en el tooltip. */
  bloqueo?: string
}

function Interruptor({ id, texto, checked, onChange, bloqueo }: InterruptorProps) {
  const control = (
    <label htmlFor={id} className={bloqueo ? "flex cursor-not-allowed items-center gap-2" : "flex cursor-pointer items-center gap-2"}>
      <Switch id={id} size="sm" checked={checked} disabled={Boolean(bloqueo)} onCheckedChange={onChange} />
      <span className={bloqueo ? "text-muted-foreground" : undefined}>{texto}</span>
    </label>
  )
  if (!bloqueo) return control
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex" />}>{control}</TooltipTrigger>
      <TooltipContent>{bloqueo}</TooltipContent>
    </Tooltip>
  )
}

interface Props {
  opciones: OpcionesEstadistica
  search: EstadisticaSearch
  onCambio: (cambios: Partial<EstadisticaSearch>) => void
}

/** Interruptores de la vista: Incluir estudiantes y Desglosar son excluyentes; Niveles de detalle solo con Desglosar. */
export function EstadisticaOpcionesVista({ opciones, search, onCambio }: Props) {
  const estudiantes = Boolean(search.estudiantes)
  const sinNiveles = opciones.nivelesMax <= 1
  const bloqueoDesglosar = estudiantes
    ? "Con Incluir estudiantes no se puede desglosar."
    : !sinNiveles
      ? undefined
      : opciones.agrupar?.valor === "GRUPO"
        ? "Grupo es el último nivel: no tiene detalle."
        : "Esta agrupación no tiene niveles para desglosar."
  const bloqueoEstudiantes = opciones.desglosar ? "Incluir estudiantes y Desglosar no se combinan." : undefined
  // Se muestran los niveles de detalle bajo la agrupación; el valor que viaja incluye además el nivel raíz.
  const niveles = Array.from({ length: opciones.nivelesMax - 1 }, (_, i) => ({ value: String(i + 2), label: String(i + 1) }))

  return (
    <div className="flex flex-wrap items-end gap-4">
      <MarcoOpciones id="estadistica-vista" className="w-full sm:w-auto" contentClassName="gap-x-6">
        <Interruptor
          id="estadistica-estudiantes"
          texto="Incluir estudiantes"
          checked={estudiantes}
          bloqueo={bloqueoEstudiantes}
          onChange={(v) => onCambio({ estudiantes: v || undefined })}
        />
        <Interruptor
          id="estadistica-genero"
          texto="Resumen por género"
          checked={Boolean(search.genero)}
          onChange={(v) => onCambio({ genero: v || undefined })}
        />
        <Interruptor
          id="estadistica-desglosar"
          texto="Desglosar"
          checked={opciones.desglosar}
          bloqueo={bloqueoDesglosar}
          onChange={(v) => onCambio({ desglosar: v || undefined })}
        />
        {opciones.desglosar && (
          <span className="flex items-center gap-2">
            <label htmlFor="estadistica-niveles">Niveles de detalle</label>
            <SelectOpciones
              variant="outlined"
              id="estadistica-niveles"
              size="sm"
              className="w-20"
              opciones={niveles}
              value={String(opciones.niveles)}
              onValueChange={(v) => v && onCambio({ niveles: Number(v) })}
            />
            <span className="text-muted-foreground">de {opciones.nivelesMax - 1}</span>
          </span>
        )}
      </MarcoOpciones>
    </div>
  )
}
