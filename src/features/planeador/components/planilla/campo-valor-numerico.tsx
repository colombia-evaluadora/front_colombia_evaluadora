import { useId, useState } from "react"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function formatoLimite(valor: number): string {
  return valor.toFixed(1).replace(".", ",")
}

interface CampoValorNumericoProps {
  label: string
  min: number
  max: number
  valor: number | undefined
  disabled?: boolean
  /** Celdas de la planilla: se guarda una sola vez al salir (blur o Enter), no por tecla. */
  guardarAlSalir?: boolean
  /** `null` = vacío o fuera de rango: no hay valor que guardar. */
  onValor: (valor: number | null) => void
}

/** Escala numérica: un valor fuera de [mín, máx] muestra el error y no se guarda. */
export function CampoValorNumerico({ label, min, max, valor, disabled, guardarAlSalir, onValor }: CampoValorNumericoProps) {
  const id = useId()
  const [texto, setTexto] = useState<string | null>(null)
  const escrito = texto === null || texto === "" ? Number.NaN : Number(texto)
  const fueraDeRango = !Number.isNaN(escrito) && (escrito < min || escrito > max)

  return (
    <Field variant="outlined" data-invalid={fueraDeRango || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="number"
        placeholder={disabled ? undefined : "Agregar"}
        disabled={disabled}
        aria-invalid={fueraDeRango}
        value={texto ?? valor ?? ""}
        onBlur={() => {
          if (!guardarAlSalir || texto === null) return
          if (fueraDeRango) return
          setTexto(null)
          onValor(Number.isNaN(escrito) ? null : escrito)
        }}
        onKeyDown={(e) => {
          if (guardarAlSalir && e.key === "Enter") e.currentTarget.blur()
        }}
        onChange={(e) => {
          const crudo = e.target.value
          if (guardarAlSalir) {
            setTexto(crudo)
            return
          }
          const numero = Number(crudo)
          if (crudo === "" || Number.isNaN(numero)) {
            setTexto(null)
            onValor(null)
            return
          }
          if (numero < min || numero > max) {
            setTexto(crudo)
            onValor(null)
            return
          }
          setTexto(null)
          onValor(numero)
        }}
      />
      {fueraDeRango && (
        <FieldError>
          Debe estar entre {formatoLimite(min)} y {formatoLimite(max)}.
        </FieldError>
      )}
    </Field>
  )
}
