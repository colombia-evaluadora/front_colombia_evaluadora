import { useState } from "react"

import { Input } from "@/components/ui/input"
import { TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"

/** Error en rojo bajo la celda; solo se pinta tras tocar el campo o intentar guardar. */
function MensajeCelda({ mensaje }: { mensaje: string }) {
  return <p className="text-red mt-1 text-xs">{mensaje}</p>
}

/**
 * Texto de una celda de `TablaEditable`: obligatorio y con largo mínimo/máximo. `mostrarErrores` es
 * `submissionAttempts > 0`; antes de eso el error aparece al salir del campo.
 */
export function CeldaTexto({
  value,
  onChange,
  etiqueta,
  minLength = 1,
  maxLength,
  placeholder,
  multilinea = false,
  disabled,
  mostrarErrores,
}: {
  /** El back puede mandar `null` (p. ej. descripción de nivel vacía): se trata como texto vacío. */
  value: string | null | undefined
  onChange: (value: string) => void
  /** Nombre accesible (la celda no lleva label flotante). */
  etiqueta: string
  minLength?: number
  maxLength: number
  placeholder?: string
  multilinea?: boolean
  disabled: boolean
  mostrarErrores: boolean
}) {
  const [toco, setToco] = useState(false)
  const texto = value ?? ""
  const largo = texto.trim().length
  const mensaje =
    largo === 0
      ? "Este campo es obligatorio."
      : largo < minLength
        ? `Escriba al menos ${minLength} caracteres.`
        : undefined
  const invalida = (toco || mostrarErrores) && mensaje != null
  return (
    <div>
      {multilinea ? (
        <Textarea
          className={TEXTAREA_OUTLINED}
          aria-label={etiqueta}
          rows={2}
          maxLength={maxLength}
          placeholder={placeholder}
          value={texto}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setToco(true)}
          aria-invalid={invalida}
          disabled={disabled}
        />
      ) : (
        <Input
          variant="outlined"
          aria-label={etiqueta}
          maxLength={maxLength}
          placeholder={placeholder}
          value={texto}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setToco(true)}
          aria-invalid={invalida}
          disabled={disabled}
        />
      )}
      {invalida && <MensajeCelda mensaje={mensaje} />}
    </div>
  )
}

/**
 * Puntaje de una celda: número sin tope (Regla 99; el paso del control es de un decimal). `positivo` exige > 0 (elementos de
 * la lista de cotejo); si no, basta con >= 0. Vacío no es `0`: queda `undefined`.
 */
export function CeldaPuntaje({
  value,
  onChange,
  etiqueta,
  positivo = false,
  disabled,
  mostrarErrores,
  errorExterno,
}: {
  value: number | undefined
  onChange: (value: number | undefined) => void
  etiqueta: string
  positivo?: boolean
  disabled: boolean
  mostrarErrores: boolean
  /** Error que viene de fuera (p. ej. ningún nivel con puntaje mayor que 0). */
  errorExterno?: string
}) {
  const [toco, setToco] = useState(false)
  const mensaje =
    value == null
      ? "Este campo es obligatorio."
      : positivo && value <= 0
        ? "Número positivo."
        : value < 0
          ? "El puntaje no puede ser negativo."
          : errorExterno
  const invalida = (toco || mostrarErrores) && mensaje != null
  return (
    <div>
      <Input variant="outlined" placeholder="Agregar"
        aria-label={etiqueta}
        type="number"
        min={0}
        step={0.1}
        className="text-right"
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value
          const n = Number(raw)
          onChange(raw === "" || Number.isNaN(n) ? undefined : n)
        }}
        onBlur={() => setToco(true)}
        aria-invalid={invalida}
        disabled={disabled}
      />
      {invalida && <MensajeCelda mensaje={mensaje} />}
    </div>
  )
}
