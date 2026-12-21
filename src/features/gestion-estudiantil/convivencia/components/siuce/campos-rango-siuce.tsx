import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Checkbox } from "@/components/ui/checkbox"
import { DatePicker } from "@/components/date-picker"
import { parseDateValue } from "@/lib/date-value"

import { MarcoOpciones } from "@/components/marco-opciones"

interface Props {
  desde: string
  hasta: string
  onDesde: (d: Date | undefined) => void
  onHasta: (d: Date | undefined) => void
  soloPendientes: boolean
  onSoloPendientes: (v: boolean) => void
  errorRango?: string
}

/** G.2.CAS.SIU.1: «Fecha de los hechos» como un rango (desde → hasta) y la casilla de pendientes de reporte. */
export function CamposRangoSiuce({ desde, hasta, onDesde, onHasta, soloPendientes, onSoloPendientes, errorRango }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(errorRango) || undefined}>
        <FieldLabel htmlFor="siuce-desde">Fecha de los hechos*</FieldLabel>
        <div className="flex min-w-0 items-center gap-2">
          <DatePicker
            id="siuce-desde"
            aria-label="Desde"
            value={parseDateValue(desde)}
            maxDate={hasta ? parseDateValue(hasta) : undefined}
            onChange={onDesde}
            aria-invalid={Boolean(errorRango)}
          />
          <span aria-hidden="true" className="shrink-0 text-muted-foreground">
            →
          </span>
          <DatePicker
            id="siuce-hasta"
            aria-label="Hasta"
            value={parseDateValue(hasta)}
            minDate={desde ? parseDateValue(desde) : undefined}
            onChange={onHasta}
            aria-invalid={Boolean(errorRango)}
          />
        </div>
        {errorRango && <FieldError>{errorRango}</FieldError>}
      </Field>
      <MarcoOpciones id="siuce-solo-pendientes">
        <label className="flex items-center gap-2">
          <Checkbox checked={soloPendientes} onCheckedChange={(v) => onSoloPendientes(Boolean(v))} />
          Con afectados pendientes de reporte
        </label>
      </MarcoOpciones>
    </div>
  )
}
