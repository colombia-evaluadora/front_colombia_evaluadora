import { Alert, AlertDescription } from "@/components/ui/alert"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { InfoIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { MAX_OBSERVACION_PERIODO } from "@/features/academic-management/reports/hooks/use-observacion-periodo"

interface CampoObservacionProps {
  id: string
  value: string
  onChange: (texto: string) => void
  /** Sin etiqueta visible (dentro de un acordeón que ya dice de quién es). */
  etiqueta?: string
  ariaLabel?: string
  disabled?: boolean
  className?: string
}

export function CampoObservacion({ id, value, onChange, etiqueta, ariaLabel, disabled, className }: CampoObservacionProps) {
  return (
    <Field variant={etiqueta ? "outlined" : "plain"} className={className}>
      {etiqueta && (
        <FieldLabel htmlFor={id}>
          {etiqueta}
          <span className="text-red">*</span>
        </FieldLabel>
      )}
      <Textarea placeholder="Agregar"
        id={id}
        value={value}
        maxLength={MAX_OBSERVACION_PERIODO}
        disabled={disabled}
        aria-label={etiqueta ? undefined : ariaLabel}
        aria-required
        onChange={(e) => onChange(e.target.value)}
        className={cn(TEXTAREA_OUTLINED, "min-h-28 resize-y")}
      />
      <CharacterCounter value={value} max={MAX_OBSERVACION_PERIODO} />
    </Field>
  )
}

export function AvisoIaObservacion({ deIa }: { deIa: boolean }) {
  return (
    <Alert variant={deIa ? "info" : "warning"}>
      <InfoIcon />
      <AlertDescription>
        {deIa
          ? "A la IA solo se enviaron las observaciones, la dimensión, el grado y el período; sin nombre, documento ni archivos del estudiante."
          : "La IA no está disponible: el texto son las observaciones registradas, tal cual. Redáctelo antes de confirmar."}
      </AlertDescription>
    </Alert>
  )
}
