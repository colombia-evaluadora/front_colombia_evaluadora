import { useStore } from "@tanstack/react-form"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckIcon, ControlPointIcon, XIcon } from "@/components/ui/icons"
import { useAppForm } from "@/lib/forms"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { competenciaFormSchema, type CompetenciaFormValues } from "@/features/evaluacion-desempeno/api/schema"
import type { Competencia, TipoCompetencia, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"

const VACIA: CompetenciaFormValues = { nombre: "", tipo: "", aplicaA: [], areaGestion: "", descriptor: "", peso: Number.NaN }

const aValores = (c: Competencia): CompetenciaFormValues => ({
  nombre: c.nombre,
  tipo: c.tipo,
  aplicaA: c.aplicaA,
  areaGestion: c.areaGestion ?? "",
  descriptor: c.descriptor,
  peso: c.peso,
})

/**
 * Agregar o Modificar competencia del protocolo (D.5.PRO.2): nombre, tipo, a quién aplica, área de gestión (solo
 * las funcionales; puede quedar vacía), descriptor y peso relativo, que pondera dentro de su tipo. Lo elegido en
 * «Aplica a» se ve como chips (CLAUDE.md §13).
 */
export function DialogCompetencia({
  competencia,
  onGuardar,
  onClose,
}: {
  /** null = agregar. */
  competencia: Competencia | null
  onGuardar: (c: Competencia) => void
  onClose: () => void
}) {
  const tipos = useLista("ED_TIPO_COMPETENCIA")
  const evaluados = useLista("ED_TIPO_EVALUADO")
  const areas = useLista("ED_AREA_GESTION")
  const inicial = competencia ? aValores(competencia) : VACIA
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: competenciaFormSchema },
    onSubmit: ({ value }) =>
      onGuardar({
        id: competencia?.id ?? null,
        nombre: value.nombre.trim(),
        tipo: value.tipo as TipoCompetencia,
        aplicaA: value.aplicaA as TipoEvaluado[],
        areaGestion: value.tipo === "FUNCIONAL" && value.areaGestion ? value.areaGestion : null,
        descriptor: value.descriptor.trim(),
        peso: value.peso,
      }),
  })
  const tipo = useStore(form.store, (s) => s.values.tipo)
  const soloOrientador = useStore(form.store, (s) => s.values.aplicaA.length === 1 && s.values.aplicaA[0] === "DOCENTE_ORIENTADOR")
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const intentos = useStore(form.store, (s) => s.submissionAttempts)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{competencia ? "Modificar competencia" : "Agregar competencia"}</DialogTitle>
        </DialogHeader>
        <form
          id="desempeno-competencia"
          className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="sm:col-span-2">
            <form.AppField name="nombre">
              {(f) => <f.TextField label="Nombre" required maxLength={100} showCounter placeholder="Agregar" />}
            </form.AppField>
          </div>
          <form.AppField
            name="tipo"
            listeners={{ onChange: ({ value }) => value !== "FUNCIONAL" && form.setFieldValue("areaGestion", "") }}
          >
            {(f) => <f.SelectField label="Tipo de competencia" required options={tipos.opciones} />}
          </form.AppField>
          <form.AppField name="areaGestion">
            {(f) => (
              <f.SelectField
                label="Área de gestión"
                required={tipo === "FUNCIONAL" && !soloOrientador}
                options={areas.opciones}
                clearable
                disabled={tipo !== "FUNCIONAL"}
                placeholder={tipo === "FUNCIONAL" ? "Seleccione" : "Solo en las funcionales"}
              />
            )}
          </form.AppField>
          <form.Field name="aplicaA">
            {(f) => {
              const errores = f.state.meta.errors
              const invalido = errores.length > 0 && (f.state.meta.isTouched || intentos > 0)
              return (
                <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                  <FieldLabel htmlFor="competencia-aplica-a">
                    Aplica a*
                  </FieldLabel>
                  <SubjectsMultiSelect
                    id="competencia-aplica-a"
                    options={evaluados.opciones.map((o) => ({ id: o.value, label: o.label }))}
                    value={f.state.value}
                    onChange={(v) => f.handleChange(v)}
                    placeholder="Seleccione"
                  />
                  {invalido && <FieldError errors={errores.map((e) => (typeof e === "string" ? { message: e } : e))} />}
                </Field>
              )
            }}
          </form.Field>
          <form.AppField name="peso">
            {(f) => (
              <f.NumberField
                label="Peso relativo"
                required
                valueAs="number"
                maxDigits={3}
                max={100}
                description="Pondera dentro de su tipo de competencia."
              />
            )}
          </form.AppField>
          <div className="sm:col-span-2">
            <form.AppField name="descriptor">
              {(f) => <f.TextareaField label="Descriptor" required maxLength={1000} showCounter rows={3} placeholder="Agregar" />}
            </form.AppField>
          </div>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" color="neutral" onClick={onClose}>
              <XIcon data-icon="inline-start" />
              {cambios ? "Cancelar" : "Cerrar"}
            </Button>
            <Button type="submit" form="desempeno-competencia" disabled={!cambios}>
              {competencia ? <CheckIcon data-icon="inline-start" /> : <ControlPointIcon data-icon="inline-start" />}
              {competencia ? "Guardar" : "Agregar"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
