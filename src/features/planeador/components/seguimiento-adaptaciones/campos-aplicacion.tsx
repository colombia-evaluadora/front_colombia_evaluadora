import { MarcoOpciones } from "@/components/marco-opciones"
import { SelectOpciones } from "@/components/select-opciones"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useStore } from "@tanstack/react-form"
import { isFieldInvalid, toFieldErrors } from "@/lib/forms"
import { useFieldContext } from "@/lib/forms/form-context"

import { getErrorMessage } from "@/lib/api-client"
import type { AplicacionAdaptacionOption } from "@/features/planeador/api/query/catalogos-lista-valor"
import { useEvidenciasAplicacionQuery } from "@/features/planeador/api/query/use-seguimiento-adaptaciones-query"
import type { EvidenciaAplicacion } from "@/features/planeador/api/types/seguimiento-adaptaciones"
import { urlSegura } from "@/features/planeador/lib/seguimiento-adaptaciones"

export function CampoSoloLectura({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} value={value} readOnly disabled className="pr-9" />
        <LockIcon
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        />
      </div>
    </Field>
  )
}

interface CampoAplicacionProps {
  opciones: AplicacionAdaptacionOption[]
  disabled?: boolean
  /** Texto de «Valor anterior» al corregir. */
  valorAnterior?: string | null
}

/** Opción única de `APLICACION_ADAPTACION`; el valor del form es el `pk_lista_valor` (0 = sin elegir). */
export function CampoAplicacion({ opciones, disabled, valorAnterior }: CampoAplicacionProps) {
  const field = useFieldContext<number>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const invalido = isFieldInvalid({ state }, submissionAttempts)
  const errores = toFieldErrors(state.meta.errors)
  const valor = state.value

  return (
    <div className="flex flex-col gap-1">
      <MarcoOpciones id="aplicacion" label="Aplicación" required invalido={invalido}>
        <RadioGroup
          value={valor ? String(valor) : null}
          onValueChange={(siguiente) => {
            field.handleChange(Number(siguiente))
            field.handleBlur()
          }}
          disabled={disabled}
        >
          {opciones.map((opcion) => (
            <label key={opcion.id} className="flex cursor-pointer items-center gap-2 text-sm">
              <RadioGroupItem value={String(opcion.id)} aria-invalid={invalido} />
              {opcion.nombre}
            </label>
          ))}
        </RadioGroup>
      </MarcoOpciones>
      {invalido ? (
        <Field data-invalid>
          <FieldError errors={errores} />
        </Field>
      ) : (
        valorAnterior && <FieldDescription>Valor anterior: {valorAnterior}</FieldDescription>
      )}
    </div>
  )
}

interface CampoEvidenciasProps {
  actividadId: number
  /** `pk_tactividad_adaptacion_estudiante`. */
  pkAdaptacionEstudiante: number
  disabled?: boolean
}

/** Selector múltiple de las evidencias del resultado del estudiante; opcional y sin duplicar archivos. */
export function CampoEvidencias({ actividadId, pkAdaptacionEstudiante, disabled }: CampoEvidenciasProps) {
  const field = useFieldContext<string[]>()
  const valor = useStore(field.store, (s) => s.value)
  const evidencias = useEvidenciasAplicacionQuery(actividadId, pkAdaptacionEstudiante)
  const opciones = (evidencias.data ?? []).map((e) => ({ value: e.id, label: e.nombre }))
  const sinEvidencias = evidencias.isSuccess && opciones.length === 0

  return (
    <Field variant="outlined">
      <FieldLabel htmlFor="registrar-evidencias">Evidencias de referencia</FieldLabel>
      <SelectOpciones
        id="registrar-evidencias"
        multiple
        opciones={opciones}
        value={valor}
        onValueChange={field.handleChange}
        placeholder={sinEvidencias ? "Sin evidencias en su resultado" : "Opcional: elija entre las evidencias de su resultado"}
        disabled={disabled || opciones.length === 0}
      />
      {evidencias.isError ? (
        <FieldError errors={[{ message: getErrorMessage(evidencias.error) }]} />
      ) : (
        <FieldDescription>
          {sinEvidencias
            ? "El estudiante no tiene archivos ni enlaces en su resultado."
            : "Referencias a archivos o enlaces existentes en su resultado; no se duplican los archivos."}
        </FieldDescription>
      )}
    </Field>
  )
}

export function ListaEvidencias({ evidencias }: { evidencias: EvidenciaAplicacion[] }) {
  if (evidencias.length === 0) return null
  return (
    <section className="flex flex-col gap-2" aria-label="Evidencias de referencia">
      <h3 className="text-sm font-semibold">Evidencias de referencia</h3>
      <ul className="flex flex-col gap-1 text-sm">
        {evidencias.map((e) => {
          const href = urlSegura(e.url)
          return (
            <li key={e.id} className="[overflow-wrap:anywhere]">
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                  {e.nombre}
                </a>
              ) : (
                e.nombre
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
