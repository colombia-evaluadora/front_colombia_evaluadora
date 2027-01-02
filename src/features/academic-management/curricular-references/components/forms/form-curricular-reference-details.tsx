import { useMemo } from "react"

import { cn } from "@/lib/utils"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { MarcoOpciones } from "@/components/marco-opciones"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { useAreasOficialesOpcionesQuery } from "@/features/administration/areas-oficiales/api/query/use-areas-oficiales-opciones-query"
import { SelectGeneralAreasDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-select-general-areas"
import { ChipsSeleccion } from "@/components/chips-seleccion"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { CountedTextarea } from "@/features/academic-management/curricular-references/components/forms/counted-textarea"
import { FIELD_IDS } from "@/features/academic-management/curricular-references/utils/form-errors"

import {
  esEnfoqueFormativo,
  esEvaluacionCualitativa,
} from "@/features/academic-management/curricular-references/utils/catalogs"

import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { CurricularReferenceDraft } from "@/features/academic-management/curricular-references/api/types/curricular-reference"

const TEXTAREA_OUTLINE_CLASS = cn(TEXTAREA_OUTLINED, "max-w-full break-all")

// Texto y `*` en un solo hijo (el label flotante separa sus hijos); el `*` sale en rojo (§13).
function Etiqueta({ texto, requerido }: { texto: string; requerido?: boolean }) {
  return (
    <span>
      {texto}
      {requerido ? <span data-required-mark="">*</span> : null}
    </span>
  )
}

// Conteo dentro del input, a la derecha (como `TextField showCounter` de período académico).
function CountedInput({
  value,
  maxLength,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { value: string; maxLength: number }) {
  return (
    <div className="relative">
      <Input variant="outlined" value={value} maxLength={maxLength} className={cn(maxLength >= 100 ? "pr-20" : "pr-16", className)} placeholder="Agregar" {...props} />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground tabular-nums"
      >
        {value.length} / {maxLength}
      </span>
    </div>
  )
}

interface CurricularReferenceDetailsFormProps {
  value: CurricularReferenceDraft
  educationLevels: CatalogItem[]
  pedagogicalApproaches: CatalogItem[]
  evaluationTypes: CatalogItem[]
  onChange: (next: CurricularReferenceDraft) => void
  errors?: Record<string, string>
}

type TextKey = "name" | "level1" | "level2" | "areaLabel" | "instrument" | "executionLabel"

const GRID = "grid grid-cols-1 gap-x-4 gap-y-2 md:grid-cols-2"

export function CurricularReferenceDetailsForm({
  value,
  educationLevels,
  pedagogicalApproaches,
  evaluationTypes,
  onChange,
  errors = {},
}: CurricularReferenceDetailsFormProps) {
  const pedagogicalApproachLabels = useMemo(
    () => Object.fromEntries(pedagogicalApproaches.map((item) => [item.id, item.name])),
    [pedagogicalApproaches],
  )
  const evaluationTypeLabels = useMemo(
    () => Object.fromEntries(evaluationTypes.map((item) => [item.id, item.name])),
    [evaluationTypes],
  )

  // Activas del catálogo de Áreas oficiales + las ya asociadas (que pueden estar
  // inactivas): sin estas últimas, tocar el selector las borraba del referente.
  const { data: areasOficiales = [] } = useAreasOficialesOpcionesQuery()
  const areaById = useMemo(() => {
    const map = new Map(value.areas.map((area) => [area.id, area]))
    for (const area of areasOficiales)
      map.set(area.pkAreaOficial, { id: area.pkAreaOficial, code: "", name: area.nombre })
    return map
  }, [value.areas, areasOficiales])

  const isFormativo = esEnfoqueFormativo(value.pedagogicalApproach)

  const levelNames = useMemo(
    () => new Map(educationLevels.concat(value.educationLevels).map((item) => [item.id, item.name])),
    [educationLevels, value.educationLevels],
  )
  const selectedLevelIds = useMemo(() => value.educationLevels.map((item) => item.id), [value.educationLevels])
  function setLevels(ids: number[]) {
    onChange({
      ...value,
      educationLevels: ids.map((id) => ({ id, code: "", name: levelNames.get(id) ?? "" })),
    })
  }

  function textField(key: TextKey, label: string, placeholder: string, maxLength: number) {
    return (
      <Field orientation="vertical" variant="outlined" className="w-full" data-invalid={errors[key] ? "true" : undefined}>
        <FieldLabel htmlFor={FIELD_IDS[key]}>
          <Etiqueta texto={label} requerido />
        </FieldLabel>
        <CountedInput
          id={FIELD_IDS[key]}
          size="sm"
          maxLength={maxLength}
          value={value[key]}
          aria-invalid={Boolean(errors[key])}
          onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          placeholder={placeholder}
        />
        <FieldError>{errors[key]}</FieldError>
      </Field>
    )
  }

  function textareaField(
    key: "description" | "instrumentDescription" | "regulation",
    label: string,
    placeholder: string,
    maxLength: number,
    className?: string,
  ) {
    return (
      <Field
        orientation="vertical"
        variant="outlined"
        className={cn("w-full md:col-span-2", className)}
        data-invalid={errors[key] ? "true" : undefined}
      >
        <FieldLabel htmlFor={FIELD_IDS[key]}>
          <Etiqueta texto={label} />
        </FieldLabel>
        <CountedTextarea
          id={FIELD_IDS[key]}
          maxLength={maxLength}
          value={value[key]}
          aria-invalid={Boolean(errors[key])}
          onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          placeholder={placeholder}
          className={TEXTAREA_OUTLINE_CLASS}
        />
        <FieldError>{errors[key]}</FieldError>
      </Field>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-1 [&_::placeholder]:opacity-60">
      <p className="text-sm font-bold">Información general</p>
      <div className={GRID}>
        {textField("name", "Nombre del referente", "Ej. DBA - Primaria", 150)}

        <Field
          orientation="vertical"
          variant="outlined"
          className="w-full"
          data-invalid={errors["educationLevels"] ? "true" : undefined}
        >
          <FieldLabel htmlFor={FIELD_IDS.educationLevels}>
            <Etiqueta texto="Nivel educativo" requerido />
          </FieldLabel>
          <ComboboxField<number, true>
            multiple
            value={selectedLevelIds}
            onValueChange={(ids) => setLevels(ids ?? [])}
          >
            <ComboboxFieldTrigger
              id={FIELD_IDS.educationLevels}
              size="sm"
              className="w-full"
              aria-invalid={Boolean(errors["educationLevels"])}
            >
              <ComboboxFieldValue placeholder="Seleccione">
                {(ids: number[]) =>
                  ids.length === 0 ? (
                    "Seleccione"
                  ) : (
                    <ChipsSeleccion
                      elementos={ids.map((id) => ({ id, label: levelNames.get(id) ?? String(id) }))}
                      onQuitar={(id) => setLevels(ids.filter((x) => x !== id))}
                    />
                  )
                }
              </ComboboxFieldValue>
            </ComboboxFieldTrigger>
            <ComboboxFieldContent>
              {educationLevels.map((item) => (
                <ComboboxFieldItem key={item.id} value={item.id}>
                  {item.name}
                </ComboboxFieldItem>
              ))}
            </ComboboxFieldContent>
          </ComboboxField>
          <FieldError>{errors["educationLevels"]}</FieldError>
        </Field>

        {textareaField("description", "Descripción / Finalidad", "Describa la finalidad o propósito de este referente.", 400)}

        <Field
          orientation="vertical"
          variant="outlined"
          className="w-full"
          data-invalid={errors["pedagogicalApproach"] ? "true" : undefined}
        >
          <FieldLabel htmlFor={FIELD_IDS.pedagogicalApproach}>
            <Etiqueta texto="Enfoque pedagógico" requerido />
          </FieldLabel>
          <ComboboxField
            items={pedagogicalApproachLabels}
            value={value.pedagogicalApproach?.id ?? null}
            onValueChange={(selectedValue) => {
              const option = pedagogicalApproaches.find((item) => item.id === selectedValue)
              if (option && esEnfoqueFormativo(option)) {
                // Regla 2: al pasar a Formativo, el tipo de evaluación se fija en Cualitativa y se bloquea.
                // Por código/nombre: en el back real los ids son pk_lista_valor, no los del seed.
                const cualitativa = evaluationTypes.find(esEvaluacionCualitativa)
                onChange({ ...value, pedagogicalApproach: option, evaluationType: cualitativa ?? value.evaluationType })
                return
              }
              onChange({ ...value, pedagogicalApproach: option ?? null })
            }}
          >
            <ComboboxFieldTrigger
              id={FIELD_IDS.pedagogicalApproach}
              size="sm"
              aria-invalid={Boolean(errors["pedagogicalApproach"])}
            >
              <ComboboxFieldValue placeholder="Seleccione" />
            </ComboboxFieldTrigger>
            <ComboboxFieldContent>
              {pedagogicalApproaches.map((item) => (
                <ComboboxFieldItem key={item.id} value={item.id}>
                  {item.name}
                </ComboboxFieldItem>
              ))}
            </ComboboxFieldContent>
          </ComboboxField>
          {errors["pedagogicalApproach"] ? (
            <FieldError>{errors["pedagogicalApproach"]}</FieldError>
          ) : isFormativo ? (
            <FieldDescription>Con Enfoque Formativo se fija en Cualitativa.</FieldDescription>
          ) : null}
        </Field>

        <Field
          orientation="vertical"
          variant="outlined"
          className="w-full"
          data-invalid={errors["evaluationType"] ? "true" : undefined}
        >
          <FieldLabel htmlFor={FIELD_IDS.evaluationType}>
            <Etiqueta texto="Tipo de evaluación" requerido />
          </FieldLabel>
          <ComboboxField
            items={evaluationTypeLabels}
            value={value.evaluationType?.id ?? null}
            disabled={isFormativo}
            onValueChange={(selectedValue) => {
              const option = evaluationTypes.find((item) => item.id === selectedValue)
              onChange({ ...value, evaluationType: option ?? null })
            }}
          >
            <ComboboxFieldTrigger
              id={FIELD_IDS.evaluationType}
              size="sm"
              disabled={isFormativo}
              aria-invalid={Boolean(errors["evaluationType"])}
            >
              <ComboboxFieldValue placeholder="Seleccione" />
            </ComboboxFieldTrigger>
            <ComboboxFieldContent>
              {evaluationTypes.map((item) => (
                <ComboboxFieldItem key={item.id} value={item.id}>
                  {item.name}
                </ComboboxFieldItem>
              ))}
            </ComboboxFieldContent>
          </ComboboxField>
          <FieldError>{errors["evaluationType"]}</FieldError>
        </Field>

        <Field
          orientation="vertical"
          variant="outlined"
          className="w-full"
          data-invalid={errors["areas"] ? "true" : undefined}
        >
          <FieldLabel htmlFor={FIELD_IDS.areas}>
            <Etiqueta texto="Áreas o dimensiones" />
          </FieldLabel>
          <SelectGeneralAreasDialog
            id={FIELD_IDS.areas}
            invalid={Boolean(errors["areas"])}
            value={value.areas.map((area) => area.id)}
            selected={value.areas}
            onChange={(ids) =>
              onChange({
                ...value,
                areas: ids
                  .map((id) => areaById.get(id))
                  .filter((area): area is NonNullable<typeof area> => area != null)
                  .map((area) => ({ id: area.id, code: "", name: area.name })),
              })
            }
            placeholder="Seleccione"
          />
          {errors["areas"] ? (
            <FieldError>{errors["areas"]}</FieldError>
          ) : (
            <FieldDescription>Del catálogo de Áreas oficiales; no se escriben libremente.</FieldDescription>
          )}
        </Field>
      </div>

      <p className="text-sm font-bold">
        <TituloConAyuda
          titulo="Rótulos"
          ayuda="Son los nombres que verán los Responsables de enseñanza en las Secuencias de Actividades, el Planeador, los listados y los informes de este Referente."
        />
      </p>
      <div className={GRID}>
        {textField("level1", "Rótulo de Nivel 1", "Ej. DBA", 50)}
        {textField("level2", "Rótulo de Nivel 2", "Ej. Evidencia", 50)}

        {textField("areaLabel", "Rótulo de Área", "Ej. Asignatura", 50)}
        {textField("instrument", "Rótulo de Secuencia de Actividades", "Ej. Unidad temática", 50)}
        {textField("executionLabel", "Rótulo de Ejecución", "Ej. Actividad", 50)}
        {textareaField(
          "instrumentDescription",
          "Información adicional de la Secuencia de Actividades",
          "Describa qué incluye la secuencia de actividades y cómo se utiliza.",
          400,
          // En celular la etiqueta ocupa dos líneas y se montaba sobre el campo anterior.
          "max-md:mt-6",
        )}
      </div>

      <p className="text-sm font-bold">Normatividad y estado</p>
      <div className={GRID}>
        {textareaField("regulation", "Normatividad", "Escriba una o varias normas que aplican a este referente.", 400)}

        <MarcoOpciones id="curricular-reference-status" label="Estado" required className="md:col-span-2">
          <div className="flex items-center gap-3">
            <Switch
              id={FIELD_IDS.active}
              checked={value.active}
              onCheckedChange={(checked) => onChange({ ...value, active: checked })}
              aria-labelledby="curricular-reference-status-label"
            />
            <span className="text-sm">{value.active ? "Activo" : "Inactivo"}</span>
          </div>
        </MarcoOpciones>
      </div>
    </div>
  )
}
