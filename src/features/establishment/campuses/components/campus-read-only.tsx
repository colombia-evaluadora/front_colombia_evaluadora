import type { ReactNode } from "react"

import { FichaDatos } from "@/components/ficha-datos"
import { RecuadroSoloLectura } from "@/components/recuadro-solo-lectura"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { ArrowCounterClockwiseIcon, LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"

/** Dato que no se edita en este formulario (establecimiento, consecutivo de la principal, calculados). */
export function ReadOnlyValue({
  id,
  label,
  value,
  description,
  locked = false,
  required = false,
}: {
  id: string
  label: ReactNode
  value: string
  description?: string
  locked?: boolean
  required?: boolean
}) {
  return (
    <Field orientation="vertical" variant="outlined" data-disabled>
      <FieldLabel htmlFor={id}>
        {label}
        {required && "*"}
      </FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} value={value} readOnly disabled className={locked ? "pr-9" : undefined} />
        {locked ? (
          <LockIcon aria-hidden className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted-foreground" />
        ) : null}
      </div>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}

/**
 * Datos de la sede principal que vienen del establecimiento (Regla 85): en
 * solo lectura y en la ficha de datos de los Ver detalle (`FichaDatos`).
 */
export function SyncedWithEstablishment({ pairs }: { pairs: [string, string][] }) {
  return (
    <RecuadroSoloLectura
      icono={<ArrowCounterClockwiseIcon />}
      titulo="Sincronizado con el establecimiento"
      nota="Se cambia desde Establecimientos."
    >
      <FichaDatos datos={pairs.map(([etiqueta, valor]) => ({ etiqueta, valor: valor?.trim() }))} />
    </RecuadroSoloLectura>
  )
}
