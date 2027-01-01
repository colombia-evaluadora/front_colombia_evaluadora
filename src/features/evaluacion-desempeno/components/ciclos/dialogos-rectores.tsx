import { useStore } from "@tanstack/react-form"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { PersonCheckIcon, UserSwitchIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { isFieldInvalid, useAppForm } from "@/lib/forms"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { useAsignarEvaluadorRectores, useAsignarSuperiorJerarquico } from "@/features/evaluacion-desempeno/api/mutations/ciclos"
import {
  useEvaluadoresRectoresQuery,
  useRectoresQuery,
  useUsuariosTerritorialesQuery,
} from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import { evaluadorRectoresFormSchema, superiorJerarquicoFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { CicloRectores, EvaluacionRector } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { avisoAsignacion, pendienteDeEvaluador } from "@/features/evaluacion-desempeno/lib/rectores"

const TODOS = { buscar: "", estado: "" as const, evaluador: null, page: 0, pageSize: 500 }

const SIN_PENDIENTES = "No hay rectores pendientes de evaluador. Para cambiarlo, use «Reasignar evaluador» en la fila del rector."

/** Mensajes de error de un campo propio montado con `form.Field` (los registrados ya lo hacen solos). */
const errores = (es: unknown[]) => es.map((e) => (typeof e === "string" ? { message: e } : (e as { message: string })))

// --- Asignar evaluador de rectores (D.1.REC.6) ----------------------------------------------------------------

/**
 * Asignar evaluador de rectores (D.1.REC.6): por grupo de establecimientos o por rector, a un usuario con rol
 * territorial (Regla 10: es una designación del proceso). Desde la fila de un rector llega con ese rector elegido.
 * El acto de designación es opcional y queda en la Bitácora.
 */
export function DialogEvaluadorRectores({
  ciclo,
  evaluacion,
  onClose,
}: {
  ciclo: CicloRectores
  evaluacion: EvaluacionRector | null
  onClose: () => void
}) {
  const { notify } = useNotify()
  const usuarios = useUsuariosTerritorialesQuery()
  const rectores = useRectoresQuery(ciclo.id, TODOS)
  const asignar = useAsignarEvaluadorRectores()
  const inicial = {
    asignarPor: (evaluacion ? "RECTOR" : "GRUPO") as "GRUPO" | "RECTOR",
    establecimientos: [] as number[],
    evaluaciones: evaluacion ? [evaluacion.idEvaluacion] : ([] as number[]),
    usuarioId: 0,
    acto: "",
  }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: evaluadorRectoresFormSchema },
    onSubmit: ({ value }) =>
      asignar.mutate(
        { cicloId: ciclo.id, ...value },
        {
          onSuccess: ({ actualizadas }) => {
            const { mensaje, variant } = avisoAsignacion(actualizadas, (value.asignarPor === "GRUPO" ? value.establecimientos : value.evaluaciones).length)
            notify(mensaje, { variant })
            onClose()
          },
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const filas = (rectores.data?.rows ?? []).filter(pendienteDeEvaluador)
  const cerrar = () => !asignar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Asignar evaluador de rectores</DialogTitle>
        </DialogHeader>
        {asignar.error ? <ErrorNoticeBanner error={asignar.error} /> : null}
        <form
          id="desempeno-evaluador-rectores"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="asignarPor">
            {(f) => (
              <MarcoOpciones id="evaluador-asignar-por" label="Asignar por" required>
                <RadioGroup
                  aria-labelledby="evaluador-asignar-por-label"
                  className="flex flex-wrap gap-x-6 gap-y-2"
                  value={f.state.value}
                  onValueChange={(v) => f.handleChange(v as "GRUPO" | "RECTOR")}
                >
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="RECTOR" />
                    Rector
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="GRUPO" />
                    Grupo de establecimientos
                  </label>
                </RadioGroup>
              </MarcoOpciones>
            )}
          </form.Field>
          {valores.asignarPor === "GRUPO" ? (
            <form.Field name="establecimientos">
              {(f) => {
                const invalido = isFieldInvalid(f, intentos)
                return (
                  <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                    <FieldLabel htmlFor="evaluador-establecimientos">
                      Establecimientos*
                    </FieldLabel>
                    <SubjectsMultiSelect
                      id="evaluador-establecimientos"
                      options={filas.map((r) => ({ id: r.establecimientoId, label: r.establecimiento }))}
                      value={f.state.value}
                      onChange={(v) => f.handleChange(v)}
                      placeholder="Seleccione"
                      emptyMessage={SIN_PENDIENTES}
                    />
                    {invalido ? <FieldError errors={errores(f.state.meta.errors)} /> : <FieldDescription>Solo los establecimientos cuyo rector no tiene evaluador.</FieldDescription>}
                  </Field>
                )
              }}
            </form.Field>
          ) : (
            <form.Field name="evaluaciones">
              {(f) => {
                const invalido = isFieldInvalid(f, intentos)
                return (
                  <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                    <FieldLabel htmlFor="evaluador-rectores">
                      Rectores*
                    </FieldLabel>
                    <SubjectsMultiSelect
                      id="evaluador-rectores"
                      options={filas.map((r) => ({ id: r.idEvaluacion, label: `${r.rector} · ${r.establecimiento}` }))}
                      value={f.state.value}
                      onChange={(v) => f.handleChange(v)}
                      placeholder="Seleccione"
                      emptyMessage={SIN_PENDIENTES}
                    />
                    {invalido ? <FieldError errors={errores(f.state.meta.errors)} /> : <FieldDescription>Solo los rectores sin evaluador.</FieldDescription>}
                  </Field>
                )
              }}
            </form.Field>
          )}
          <form.AppField name="usuarioId">
            {(f) => (
              <f.SelectField
                label="Evaluador de rectores"
                required
                emptyValue={0}
                options={(usuarios.data ?? []).map((u) => ({ value: u.id, label: `${u.nombre} · ${u.rol}` }))}
                description="Solo usuarios con rol territorial."
              />
            )}
          </form.AppField>
          <form.AppField name="acto">
            {(f) => (
              <f.TextField
                label="Acto de designación"
                maxLength={200}
                showCounter
                placeholder="Resolución, comité u oficio de la secretaría"
                description="Queda en la Bitácora del módulo."
              />
            )}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-evaluador-rectores"
          cambios={cambios}
          pendiente={asignar.isPending}
          accion="Asignar"
          icono={<PersonCheckIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

// --- Asignar superior jerárquico (D.1.REC.7) ------------------------------------------------------------------

/**
 * Asignar superior jerárquico (D.1.REC.7, propuesta): resuelve las apelaciones del ciclo de rectores o de los ciclos
 * de los establecimientos. Debe tener rol territorial y ser distinto del evaluador de cada caso: por eso se muestran,
 * en solo lectura, los evaluadores de rectores del ciclo (el back rechaza a quien lo sea).
 */
export function DialogSuperiorJerarquico({ ciclo, onClose }: { ciclo: CicloRectores; onClose: () => void }) {
  const { notify } = useNotify()
  const usuarios = useUsuariosTerritorialesQuery()
  const evaluadores = useEvaluadoresRectoresQuery(ciclo.id)
  const asignar = useAsignarSuperiorJerarquico()
  const inicial = { aplicaA: "CICLO_RECTORES" as "CICLO_RECTORES" | "ESTABLECIMIENTOS", usuarioId: 0, acto: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: superiorJerarquicoFormSchema },
    onSubmit: ({ value }) =>
      asignar.mutate(
        { ...value, cicloId: ciclo.id },
        {
          onSuccess: () => {
            notify("Superior jerárquico asignado.", { variant: "success" })
            onClose()
          },
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => !asignar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Asignar superior jerárquico</DialogTitle>
        </DialogHeader>
        {asignar.error ? <ErrorNoticeBanner error={asignar.error} /> : null}
        <form
          id="desempeno-superior"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="aplicaA">
            {(f) => (
              <MarcoOpciones id="superior-aplica-a" label="Aplica a" required>
                <RadioGroup
                  aria-labelledby="superior-aplica-a-label"
                  className="flex flex-wrap gap-x-6 gap-y-2"
                  value={f.state.value}
                  onValueChange={(v) => f.handleChange(v as "CICLO_RECTORES" | "ESTABLECIMIENTOS")}
                >
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="CICLO_RECTORES" />
                    Ciclo de rectores {ciclo.anio}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="ESTABLECIMIENTOS" />
                    Ciclos de establecimientos
                  </label>
                </RadioGroup>
              </MarcoOpciones>
            )}
          </form.Field>
          <form.AppField name="usuarioId">
            {(f) => (
              <f.SelectField
                label="Superior jerárquico"
                required
                emptyValue={0}
                options={(usuarios.data ?? []).map((u) => ({ value: u.id, label: `${u.nombre} · ${u.rol}` }))}
                description="Solo usuarios con rol territorial y distintos del evaluador de cada caso."
              />
            )}
          </form.AppField>
          <form.AppField name="acto">
            {(f) => (
              <f.TextField
                label="Acto de designación"
                maxLength={200}
                showCounter
                placeholder="Resolución u oficio de la secretaría"
                description="Queda en la Bitácora del módulo."
              />
            )}
          </form.AppField>
          {valores.aplicaA === "CICLO_RECTORES" ? (
            <CampoSoloLectura
              id="superior-evaluadores"
              label="Evaluadores de rectores del ciclo"
              valor={evaluadores.data?.length ? evaluadores.data.map((e) => e.nombre).join(", ") : "Sin asignar"}
            />
          ) : null}
        </form>
        <PieFormulario
          formId="desempeno-superior"
          cambios={cambios}
          pendiente={asignar.isPending}
          accion="Asignar"
          icono={<UserSwitchIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
