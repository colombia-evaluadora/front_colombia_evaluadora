import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { CaretDownIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import type { ReferenteEnunciado } from "@/features/planeador/api/query/use-referente-curricular-query"
import { articuloIndefinidoRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"

/**
 * «Estructura de la unidad» (FRM.6): chips con la unidad, sus objetivos y fases, y un árbol plegable
 * por enunciado de nivel 1 con las casillas de nivel 2. Pinta solo los chips cuyos datos existan.
 */
export function EstructuraUnidad({
  tituloUnidad,
  nombre,
  objetivos,
  fases,
  nivel2Etiqueta,
  enunciados,
  seleccionadas,
  onToggle,
  disabled = false,
  invalid = false,
}: {
  /** «Estructura de la unidad temática». */
  tituloUnidad: string
  nombre: string
  objetivos: string[]
  fases: string[]
  nivel2Etiqueta: string
  enunciados: ReferenteEnunciado[]
  seleccionadas: number[]
  onToggle: (evidenciaId: number) => void
  disabled?: boolean
  invalid?: boolean
}) {
  const nivel2 = nivel2Etiqueta.trim().toLowerCase()
  return (
    <div data-invalid={invalid || undefined} className="flex flex-col gap-3">
      <h4 className="text-sm font-medium">{tituloUnidad}</h4>
      <div className="flex flex-wrap gap-2">
        <Badge variant="soft" color="muted" className="max-w-full text-xs normal-case tracking-normal">
          <span className="truncate">{nombre}</span>
        </Badge>
        {objetivos.map((o) => (
          <Badge key={o} variant="soft" color="muted" className="max-w-full text-xs normal-case tracking-normal">
            <span className="truncate">{`Objetivo: ${o}`}</span>
          </Badge>
        ))}
        {fases.map((f) => (
          <Badge key={f} variant="soft" color="muted" className="max-w-full text-xs normal-case tracking-normal">
            <span className="truncate">{f}</span>
          </Badge>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {enunciados.map((enunciado) => (
          <Collapsible key={enunciado.id} defaultOpen>
            <CollapsibleTrigger className="group flex w-full items-start gap-1 text-left text-sm font-semibold">
              <CaretDownIcon className="mt-0.5 size-4 shrink-0 group-data-[panel-closed]:-rotate-90" />
              <span>{enunciado.text}</span>
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <ul className="flex flex-col gap-2 py-2 pl-7">
                {enunciado.evidencias.map((evidencia) => (
                  <li key={evidencia.id} className="flex items-start gap-2">
                    <Checkbox
                      checked={seleccionadas.includes(evidencia.id)}
                      disabled={disabled}
                      onCheckedChange={() => onToggle(evidencia.id)}
                      aria-label={evidencia.text}
                      aria-invalid={invalid || undefined}
                    />
                    <span className="text-sm">{evidencia.text}</span>
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
      {enunciados.length > 0 && (
        <p role={invalid ? "alert" : undefined} className={cn("text-xs", invalid ? "text-red" : "text-muted-foreground")}>
          {`Debe quedar marcad${terminacionRotulo(nivel2)} al menos ${articuloIndefinidoRotulo(nivel2)} ${nivel2}.`}
        </p>
      )}
    </div>
  )
}
