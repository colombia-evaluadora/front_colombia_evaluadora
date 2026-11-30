import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ChipsSeleccion } from "@/components/chips-seleccion"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { isFieldInvalid, toFieldErrors, useFieldContext, useFormDisabled } from "@/lib/forms"
import { cn } from "@/lib/utils"

import {
  DOMINIOS_MAX,
  normalizarDominio,
} from "@/features/establishment/institution/utils/herramientas-externas"

interface DominiosFieldProps {
  label: string
  required?: boolean
  description?: string
}

/**
 * Etiquetas de dominios (informe, 2.5): se escribe un dominio y se agrega con Intro o coma (también al salir
 * del campo); Retroceso con el texto vacío quita el último. Cada etiqueta es un chip con su «×» y el texto
 * completo en el texto emergente. Montado dentro de `<form.AppField>`: los errores salen del schema.
 */
export function DominiosField({ label, required, description }: DominiosFieldProps) {
  const field = useFieldContext<string[]>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const disabled = useFormDisabled()
  const [texto, setTexto] = useState("")

  const dominios = state.value ?? []
  const invalid = isFieldInvalid({ state }, submissionAttempts)
  const lleno = dominios.length >= DOMINIOS_MAX
  const id = field.name

  function cambiar(siguiente: string[]) {
    field.handleChange(siguiente)
    field.handleBlur()
  }

  // Pegar varios separados por espacios o comas los agrega todos; los repetidos no se duplican.
  function agregar() {
    const nuevos = texto
      .split(/[\s,;]+/)
      .map((d) => d.trim())
      .filter(Boolean)
    setTexto("")
    if (nuevos.length === 0) return
    const vistos = new Set(dominios.map(normalizarDominio))
    const siguiente = [...dominios]
    for (const d of nuevos) {
      if (siguiente.length >= DOMINIOS_MAX) break
      if (vistos.has(normalizarDominio(d))) continue
      vistos.add(normalizarDominio(d))
      siguiente.push(d)
    }
    if (siguiente.length !== dominios.length) cambiar(siguiente)
  }

  return (
    <Field orientation="vertical" variant="outlined" data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={id}>
        {/* Texto y `*` en un solo hijo (el label flotante separa sus hijos) y el `*` en rojo (§13). */}
        <span>
          {label}
          {required && <span data-required-mark="">*</span>}
        </span>
      </FieldLabel>
      <div
        className={cn(
          "flex min-h-10 w-full items-center gap-2 rounded-sm border border-input px-3 py-1.5 text-sm transition-[border-color,box-shadow] hover:border-ring focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
          invalid && "border-red hover:border-red focus-within:border-red focus-within:ring-red/20",
          disabled && "pointer-events-none bg-muted-22 text-muted-foreground",
        )}
      >
        {dominios.length > 0 ? (
          <ChipsSeleccion
            className="flex-initial"
            elementos={dominios.map((d) => ({ id: d, label: d }))}
            onQuitar={(d) => cambiar(dominios.filter((x) => x !== d))}
            deshabilitado={disabled}
          />
        ) : null}
        <input
          id={id}
          name={id}
          value={texto}
          // Lleno no se deshabilita: Retroceso sigue quitando el último (los que no caben van en «+N»).
          disabled={disabled}
          readOnly={lleno}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={
            lleno
              ? `Máximo ${DOMINIOS_MAX} dominios`
              : dominios.length === 0
                ? "Escriba un dominio y pulse Intro"
                : "Agregar otro"
          }
          className="h-7 min-w-24 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          onChange={(e) => setTexto(e.target.value)}
          onBlur={agregar}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              // Intro no envía el formulario: agrega la etiqueta.
              e.preventDefault()
              agregar()
            } else if (e.key === "Backspace" && texto === "" && dominios.length > 0) {
              cambiar(dominios.slice(0, -1))
            }
          }}
        />
      </div>
      {invalid ? (
        <FieldError errors={toFieldErrors(state.meta.errors)} />
      ) : description ? (
        <FieldDescription>{description}</FieldDescription>
      ) : null}
    </Field>
  )
}
