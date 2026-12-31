import { useQuery } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { RemoveCircleOutlineIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useFormDisabled, withForm } from "@/lib/forms"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { CampusFormValues } from "@/features/establishment/campuses/api/types/campus"
import {
  ListChecksField,
  YesNoUnknownField,
} from "@/features/establishment/campuses/components/conditions/condition-fields"
import {
  CONDITION_LISTS,
  EMPTY_CONDITIONS,
  PLANT_ADDRESS_MAX,
  YES_NO_LABELS,
} from "@/features/establishment/campuses/lib/conditions"
import { EMPTY_TIC } from "@/features/establishment/campuses/lib/tic"
import { toDireccionInput } from "@/features/establishment/shared/text-field-rules"

/** Forma del formulario de la sede, solo para tipar `withForm`: los valores reales los da la página. */
const CAMPUS_FORM_SHAPE: CampusFormValues = {
  establishmentId: null,
  consecutive: "",
  name: "",
  dane: "",
  zoneId: null,
  neighborhood: "",
  commune: "",
  address: "",
  phone: "",
  workScheduleIds: [],
  location: "",
  influenceArea: null,
  conditions: EMPTY_CONDITIONS,
  tic: EMPTY_TIC,
}

/**
 * Condiciones de la sede (informe 3.1; E.2.AGR.3a): los 14 datos opcionales del formato de sede del SIMPADE.
 * Informativos: no se usan en la lógica de la plataforma. Orden y reparto en tres columnas del prototipo.
 */
export const CampusConditionsFields = withForm({
  defaultValues: CAMPUS_FORM_SHAPE,
  render: function Render({ form }) {
    const { data: estados = [] } = useQuery({
      ...selectCategoryQueryOptions(CONDITION_LISTS.infrastructureState),
      select: (rows) => rows.map((r) => ({ value: r.pk_lista_valor, label: r.nombre })),
    })
    const siNo = (key: keyof typeof YES_NO_LABELS) => (
      <form.AppField name={`conditions.${key}`}>
        {() => <YesNoUnknownField label={YES_NO_LABELS[key]} />}
      </form.AppField>
    )
    return (
      <div className="grid grid-cols-1 gap-x-4 gap-y-5 py-4 md:grid-cols-3">
        <form.AppField name="conditions.infrastructureStateId">
          {(f) => (
            <f.SelectField
              label="Estado general de la infraestructura"
              options={estados}
              emptyValue={null}
              clearable
              placeholder="Sin información"
            />
          )}
        </form.AppField>
        {siNo("accessibleRamps")}
        {siNo("safeAccess")}
        <div className="md:col-span-3">
          <form.AppField name="conditions.riskZoneIds">
            {() => (
              <ListChecksField
                label="Zonas de riesgo"
                categoria={CONDITION_LISTS.riskZones}
                description="No aplica no se combina con otra."
              />
            )}
          </form.AppField>
        </div>
        <div className="md:col-span-3">
          <form.AppField name="conditions.serviceIds">
            {() => (
              <ListChecksField label="Servicios de la sede" categoria={CONDITION_LISTS.services} />
            )}
          </form.AppField>
        </div>
        {siNo("enclosure")}
        {siNo("recreationalSpaces")}
        {siNo("publicLibraries")}
        {siNo("schoolLibrary")}
        {siNo("schoolGarden")}
        {siNo("studentWellbeing")}
        {siNo("staffWellbeing")}
        <div className="md:col-span-2">
          <form.AppField name="conditions.laboratoryIds">
            {() => (
              <ListChecksField label="Laboratorios" categoria={CONDITION_LISTS.laboratories} />
            )}
          </form.AppField>
        </div>
        <div className="md:col-span-3">
          <form.AppField name="conditions.complementarySessionIds">
            {() => (
              <ListChecksField
                label="Jornadas escolares complementarias"
                categoria={CONDITION_LISTS.complementarySessions}
              />
            )}
          </form.AppField>
        </div>
      </div>
    )
  },
})

/**
 * Otras plantas físicas (C600, preguntas 33 y 34; E.2.AGR.3b): una dirección por planta en la que la sede
 * ofrece el servicio. Solo en el sector No oficial (lo decide la página). «Agregar planta física» va en la
 * cabecera del acordeón y la fila nueva queda de primera (CLAUDE.md §13).
 */
export const CampusPlantsFields = withForm({
  defaultValues: CAMPUS_FORM_SHAPE,
  render: function Render({ form }) {
    const disabled = useFormDisabled()
    const plantas = useStore(form.store, (s) => s.values.conditions.physicalPlants)
    return (
      <div className="flex flex-col gap-4 py-4">
        <p className="text-sm text-muted-foreground">
          Solo si el establecimiento es del sector No oficial. Una fila por planta física en la que la sede ofrece el servicio educativo; la cantidad de
          plantas es el número de filas.
        </p>
        {plantas.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Sin otras plantas físicas.
            {disabled ? "" : " Use Agregar planta física para registrarlas."}
          </p>
        ) : (
          plantas.map((_, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <form.AppField name={`conditions.physicalPlants[${i}]`}>
                  {(f) => (
                    <f.TextField
                      kind="direccion"
                      label="Dirección de la planta física"
                      required
                      maxLength={PLANT_ADDRESS_MAX}
                      showCounter
                      transform={(v) => toDireccionInput(v, PLANT_ADDRESS_MAX)}
                    />
                  )}
                </form.AppField>
              </div>
              {disabled ? null : (
                <div className={`pt-1 ${ACTIONS_BUTTON_HOVER_CLASS}`}>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          color="neutral"
                          size="icon-sm"
                          aria-label={`Quitar la planta física ${i + 1}`}
                          onClick={() => form.removeFieldValue("conditions.physicalPlants", i)}
                        />
                      }
                    >
                      <RemoveCircleOutlineIcon />
                    </TooltipTrigger>
                    <TooltipContent>Quitar planta física</TooltipContent>
                  </Tooltip>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    )
  },
})
