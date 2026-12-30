import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Checkbox } from "@/components/ui/checkbox"
import { DatePicker } from "@/components/date-picker"
import { parseDateValue } from "@/lib/date-value"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

import { MarcoOpciones } from "@/components/marco-opciones"
import type { BaseFechaSiuce } from "@/features/gestion-estudiantil/convivencia/api/comite-types"

interface Props {
  base: BaseFechaSiuce
  onBase: (b: BaseFechaSiuce) => void
  desde: string
  hasta: string
  onDesde: (d: Date | undefined) => void
  onHasta: (d: Date | undefined) => void
  soloPendientes: boolean
  onSoloPendientes: (v: boolean) => void
  errorRango?: string
}

/** Base de fecha (§3.4), rango (desde → hasta) y la casilla de pendientes de reporte. */
export function CamposRangoSiuce({ base, onBase, desde, hasta, onDesde, onHasta, soloPendientes, onSoloPendientes, errorRango }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <MarcoOpciones id="siuce-base" label="Base de fecha" required>
        <RadioGroup aria-labelledby="siuce-base-label" value={base} onValueChange={(v) => onBase(v as BaseFechaSiuce)}>
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="HECHOS" />
            Fecha de los hechos
          </label>
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="CONOCIMIENTO" />
            Fecha de conocimiento
          </label>
        </RadioGroup>
      </MarcoOpciones>
      <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(errorRango) || undefined}>
        <FieldLabel htmlFor="siuce-desde">Rango de fechas*</FieldLabel>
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
