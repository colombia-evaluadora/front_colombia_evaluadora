import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, PersonAddIcon, PersonRemoveIcon, UserGroupAddIcon, WarningIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import {
  useAgregarParticipante,
  useDesignarApoyo,
  useExcluirParticipante,
  useReincorporarParticipante,
} from "@/features/evaluacion-desempeno/api/mutations/ciclos"
import {
  useCalculoParticipanteQuery,
  useCandidatosApoyoQuery,
  useCandidatosQuery,
  useSedesJornadasApoyoQuery,
} from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import {
  designarApoyoFormSchema,
  excluirFormSchema,
  makeAgregarParticipanteSchema,
  MAX_SOPORTES,
  reincorporarFormSchema,
  type AgregarParticipanteFormValues,
  type PeriodoFormValues,
} from "@/features/evaluacion-desempeno/api/schema"
import type { AlcanceApoyo, CicloDetalle, Participante, PeriodoServicio, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura, CampoSoportes } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { documento, meses } from "@/features/evaluacion-desempeno/lib/formato"
import { MAXIMO_PERIODOS, MOTIVO_MAX, validarPeriodos } from "@/features/evaluacion-desempeno/lib/participantes"

const DESCRIPCION_SOPORTES = "Hasta 3 archivos de 10 MB: PDF e imágenes."
const ACEPTA_SOPORTES = ".pdf,.jpg,.jpeg,.png"

let claveSiguiente = 1
const periodoVacio = (): PeriodoFormValues => ({ clave: claveSiguiente++, inicio: "", fin: "", tipo: "" })

// --- Agregar participante (D.1.PAR.3) -------------------------------------------------------------------------

/**
 * Agregar participante (D.1.PAR.3): un funcionario del establecimiento que el sistema no propuso. Constructor de
 * períodos de servicio en el año (de 1 a 6; el nuevo va de primero, CLAUDE.md §13) y la vista previa del tipo de
 * evaluado, los meses acumulados y la elegibilidad, que calcula el back con los períodos completos (Regla 5). El
 * motivo queda en el historial del ciclo.
 */
export function DialogAgregarParticipante({
  ciclo,
  onClose,
  onAgregado,
}: {
  ciclo: CicloDetalle
  onClose: () => void
  onAgregado: (nombre: string) => void
}) {
  const candidatos = useCandidatosQuery(ciclo.id)
  const condiciones = useLista("ED_CONDICION_VINCULACION")
  const tipos = useLista("ED_TIPO_EVALUADO")
  const agregar = useAgregarParticipante()
  const rango = { desde: ciclo.periodoDesde, hasta: ciclo.periodoHasta }
  const limites = { desde: new Date(`${rango.desde}T00:00:00`), hasta: new Date(`${rango.hasta}T00:00:00`) }
  // Una sola vez: cada período nuevo trae su clave, y unos valores iniciales distintos en cada render reinician el form.
  const [inicial] = useState<AgregarParticipanteFormValues>(() => ({ funcionarioId: 0, condicion: "", periodos: [periodoVacio()], motivo: "" }))
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeAgregarParticipanteSchema(rango) },
    onSubmit: ({ value }) => {
      const nombre = candidatos.data?.find((c) => c.id === value.funcionarioId)?.nombre ?? ""
      agregar.mutate(
        {
          cicloId: ciclo.id,
          valores: {
            funcionarioId: value.funcionarioId,
            condicionVinculacion: value.condicion,
            motivo: value.motivo,
            periodos: value.periodos.map((p) => ({ inicio: p.inicio, fin: p.fin, tipo: p.tipo as TipoEvaluado })),
          },
        },
        { onSuccess: () => onAgregado(nombre) },
      )
    },
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  // Los períodos vacíos por defecto no cuentan como cambio (§13): se compara sin las claves de fila.
  const sinClaves = (v: AgregarParticipanteFormValues) => ({ ...v, periodos: v.periodos.map(({ clave: _c, ...p }) => p) })
  const cambios = JSON.stringify(sinClaves(valores)) !== JSON.stringify(sinClaves(inicial))

  const periodos: PeriodoServicio[] = valores.periodos.map((p) => ({ inicio: p.inicio, fin: p.fin, tipo: p.tipo as TipoEvaluado }))
  const completos =
    periodos.length > 0 &&
    periodos.every((p) => p.inicio && p.fin && p.tipo) &&
    validarPeriodos(periodos, rango).every((e) => Object.keys(e).length === 0)
  const calculo = useCalculoParticipanteQuery(ciclo.id, periodos, valores.condicion, completos)
  const vistaPrevia = completos ? calculo.data : undefined
  const cerrar = () => !agregar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Agregar participante</DialogTitle>
        </DialogHeader>
        {agregar.error ? <ErrorNoticeBanner error={agregar.error} /> : null}
        <form
          id="desempeno-agregar-participante"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.AppField name="funcionarioId">
              {(f) => (
                <f.SelectField
                  label="Funcionario"
                  required
                  emptyValue={0}
                  placeholder={candidatos.isPending ? "Cargando…" : "Seleccione"}
                  options={(candidatos.data ?? []).map((c) => ({ value: c.id, label: `${c.nombre} · ${documento(c.tipoDocumento, c.documento)}` }))}
                  description={candidatos.data?.length === 0 ? "Todos los funcionarios del establecimiento ya participan." : undefined}
                />
              )}
            </form.AppField>
            <form.AppField name="condicion">
              {(f) => <f.SelectField label="Condición de vinculación" required options={condiciones.opciones} />}
            </form.AppField>
          </div>

          <form.Field name="periodos" mode="array">
            {(lista) => (
              <section className="flex flex-col gap-4" aria-labelledby="periodos-servicio">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
                  <h3 id="periodos-servicio" className="text-sm font-semibold">
                    Períodos de servicio en el año<span className="text-red">*</span>
                  </h3>
                  <Button
                    type="button"
                    size="xs"
                    disabled={lista.state.value.length >= MAXIMO_PERIODOS}
                    onClick={() => lista.insertValue(0, periodoVacio())}
                  >
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar período
                  </Button>
                </div>
                {lista.state.value.map((p, i) => (
                  <div key={p.clave} className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    <form.AppField name={`periodos[${i}].inicio`}>
                      {(f) => <f.DateField label="Fecha de inicio" required id={`periodo-${p.clave}-inicio`} minDate={limites.desde} maxDate={limites.hasta} />}
                    </form.AppField>
                    <form.AppField name={`periodos[${i}].fin`}>
                      {(f) => <f.DateField label="Fecha de fin" required id={`periodo-${p.clave}-fin`} minDate={limites.desde} maxDate={limites.hasta} />}
                    </form.AppField>
                    <form.AppField name={`periodos[${i}].tipo`}>
                      {(f) => (
                        <f.SelectField
                          label="Tipo de evaluado"
                          required
                          id={`periodo-${p.clave}-tipo`}
                          options={tipos.opciones.filter((o) => o.value !== "RECTOR")}
                        />
                      )}
                    </form.AppField>
                    <BotonQuitar
                      label={`Quitar el período ${i + 1}`}
                      className="mt-1"
                      disabled={lista.state.value.length === 1}
                      onClick={() => lista.removeValue(i)}
                    />
                  </div>
                ))}
                {intentos > 0 && lista.state.meta.errors.length ? (
                  <FieldError errors={toFieldErrors(lista.state.meta.errors)} />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    De 1 a {MAXIMO_PERIODOS} períodos dentro del año escolar del ciclo; no pueden cruzarse.
                  </p>
                )}
              </section>
            )}
          </form.Field>

          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
            <CampoSoloLectura id="agregar-tipo-evaluado" label="Tipo de evaluado" valor={vistaPrevia ? tipos.etiqueta(vistaPrevia.tipoEvaluado) : null} />
            <CampoSoloLectura id="agregar-meses" label="Meses acumulados" valor={vistaPrevia ? meses(vistaPrevia.mesesAcumulados) : null} />
            <CampoSoloLectura id="agregar-elegible" label="Elegible" valor={vistaPrevia ? (vistaPrevia.elegible ? "Sí" : "No") : null} />
          </div>

          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField label="Motivo de la inclusión" required maxLength={MOTIVO_MAX} rows={3} description="Queda en el historial del ciclo." />
            )}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-agregar-participante"
          cambios={cambios}
          pendiente={agregar.isPending}
          accion="Agregar"
          icono={<ControlPointIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

// --- Excluir y reincorporar (D.1.PAR.4 y 6) -------------------------------------------------------------------

/**
 * Excluir del ciclo (D.1.PAR.4): motivo de la lista y soporte. La evaluación pasa a Excluida del ciclo y se avisa a
 * la persona con el motivo. El primario va en rojo: apaga la evaluación (CLAUDE.md §13).
 */
export function DialogExcluirParticipante({
  participante,
  onClose,
  onHecho,
}: {
  participante: Participante
  onClose: () => void
  onHecho: () => void
}) {
  const motivos = useLista("ED_MOTIVO_EXCLUSION")
  const excluir = useExcluirParticipante()
  const form = useAppForm({
    defaultValues: { motivo: "", soportes: [] as File[] },
    validators: { onSubmit: excluirFormSchema },
    onSubmit: ({ value }) => excluir.mutate({ idEvaluacion: participante.idEvaluacion, ...value }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => s.values.motivo !== "" || s.values.soportes.length > 0)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !excluir.isPending && onClose()
  const nombre = participante.funcionario.nombre

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />
            Excluir a {nombre} del ciclo
          </DialogTitle>
          <DialogDescription>
            La evaluación pasará a <strong>Excluida del ciclo</strong> y se avisará a la persona con el motivo.
          </DialogDescription>
        </DialogHeader>
        {excluir.error ? <ErrorNoticeBanner error={excluir.error} /> : null}
        <form
          id="desempeno-excluir"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">{(f) => <f.SelectField label="Motivo de exclusión" required options={motivos.opciones} />}</form.AppField>
          <form.Field name="soportes">
            {(f) => (
              <CampoSoportes
                id="excluir-soportes"
                label="Soporte de la exclusión"
                required
                archivos={f.state.value}
                onChange={(a) => f.handleChange(a)}
                maximo={MAX_SOPORTES}
                accept={ACEPTA_SOPORTES}
                descripcion={DESCRIPCION_SOPORTES}
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                disabled={excluir.isPending}
              />
            )}
          </form.Field>
        </form>
        <PieFormulario
          formId="desempeno-excluir"
          cambios={cambios}
          pendiente={excluir.isPending}
          accion="Excluir"
          destructiva
          icono={<PersonRemoveIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Reincorporar al ciclo (D.1.PAR.6, propuesta): solo con el ciclo Abierto y la evaluación Excluida del ciclo. Pasa a
 * En seguimiento y se avisa a la persona; el motivo queda en el historial del ciclo.
 */
export function DialogReincorporarParticipante({
  participante,
  onClose,
  onHecho,
}: {
  participante: Participante
  onClose: () => void
  onHecho: () => void
}) {
  const reincorporar = useReincorporarParticipante()
  const form = useAppForm({
    defaultValues: { motivo: "", soportes: [] as File[] },
    validators: { onSubmit: reincorporarFormSchema },
    onSubmit: ({ value }) => reincorporar.mutate({ idEvaluacion: participante.idEvaluacion, ...value }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => s.values.motivo !== "" || s.values.soportes.length > 0)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !reincorporar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />
            Reincorporar a {participante.funcionario.nombre} al ciclo
          </DialogTitle>
          <DialogDescription>
            La evaluación pasará de <strong>Excluida del ciclo</strong> a <strong>En seguimiento</strong> y se avisará a la persona.
          </DialogDescription>
        </DialogHeader>
        {reincorporar.error ? <ErrorNoticeBanner error={reincorporar.error} /> : null}
        <form
          id="desempeno-reincorporar"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField label="Motivo de la reincorporación" required maxLength={MOTIVO_MAX} rows={3} description="Queda en el historial del ciclo." />
            )}
          </form.AppField>
          <form.Field name="soportes">
            {(f) => (
              <CampoSoportes
                id="reincorporar-soportes"
                label="Soporte de la reincorporación"
                required
                archivos={f.state.value}
                onChange={(a) => f.handleChange(a)}
                maximo={MAX_SOPORTES}
                accept={ACEPTA_SOPORTES}
                descripcion={DESCRIPCION_SOPORTES}
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                disabled={reincorporar.isPending}
              />
            )}
          </form.Field>
        </form>
        <PieFormulario
          formId="desempeno-reincorporar"
          cambios={cambios}
          pendiente={reincorporar.isPending}
          accion="Reincorporar"
          icono={<PersonAddIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

// --- Designar apoyo (D.1.PAR.5) -------------------------------------------------------------------------------

/**
 * Designar apoyo del evaluador (D.1.PAR.5): uno o más funcionarios, para todo el ciclo o solo para la evaluación de
 * la fila. Desde la barra (sin fila) solo aplica a todo el ciclo. Nadie es apoyo de su propia evaluación.
 */
export function DialogDesignarApoyo({
  cicloId,
  participante,
  onClose,
  onHecho,
}: {
  cicloId: number
  participante: Participante | null
  onClose: () => void
  onHecho: () => void
}) {
  const candidatos = useCandidatosApoyoQuery(cicloId)
  const sedesJornadas = useSedesJornadasApoyoQuery(cicloId, !participante)
  const designar = useDesignarApoyo()
  const inicial = { funcionarios: [] as number[], alcance: "CICLO" as AlcanceApoyo, sedeJornada: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: designarApoyoFormSchema },
    onSubmit: ({ value }) => {
      const [sede, jornada] = value.sedeJornada.split("|")
      designar.mutate(
        {
          cicloId,
          funcionarios: value.funcionarios,
          alcance: value.alcance,
          idEvaluacion: participante?.idEvaluacion ?? null,
          sedeId: sede ? Number(sede) : null,
          jornada: jornada ?? null,
        },
        { onSuccess: onHecho },
      )
    },
  })
  const opcionesSedeJornada = (sedesJornadas.data ?? []).map((s) => ({
    value: `${s.sedeId}|${s.jornada}`,
    label: `${s.sede} · ${s.jornadaNombre}`,
  }))
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const opciones = (candidatos.data ?? [])
    .filter((c) => c.id !== participante?.funcionario.id)
    .map((c) => ({ id: c.id, label: c.nombre }))
  const cerrar = () => !designar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Designar apoyo del evaluador</DialogTitle>
          <DialogDescription>
            {participante ? `Evaluación de ${participante.funcionario.nombre}.` : "Para todas las evaluaciones del ciclo que siguen en curso."}
          </DialogDescription>
        </DialogHeader>
        {designar.error ? <ErrorNoticeBanner error={designar.error} /> : null}
        <form
          id="desempeno-apoyo"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="funcionarios">
            {(f) => {
              const invalido = isFieldInvalid(f, intentos)
              return (
                <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                  <FieldLabel htmlFor="apoyo-funcionarios">Funcionarios*</FieldLabel>
                  <SubjectsMultiSelect
                    id="apoyo-funcionarios"
                    options={opciones}
                    value={f.state.value}
                    onChange={(v) => f.handleChange(v)}
                    placeholder="Seleccione"
                    emptyMessage="No hay funcionarios para designar."
                  />
                  {invalido ? <FieldError errors={toFieldErrors(f.state.meta.errors)} /> : null}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="alcance">
            {(f) => (
              <MarcoOpciones id="apoyo-alcance" label="Alcance" required descripcion={participante ? undefined : "Para una sola evaluación, use el ícono de la fila."}>
                <RadioGroup
                  aria-labelledby="apoyo-alcance-label"
                  className="flex flex-wrap gap-x-6 gap-y-2"
                  value={f.state.value}
                  onValueChange={(v) => f.handleChange(v as AlcanceApoyo)}
                >
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="CICLO" />
                    Todo el ciclo
                  </label>
                  <label className="flex items-center gap-2 text-sm aria-disabled:opacity-50" aria-disabled={!participante || undefined}>
                    <RadioGroupItem value="EVALUACION" disabled={!participante} />
                    Solo esta evaluación
                  </label>
                  <label className="flex items-center gap-2 text-sm aria-disabled:opacity-50" aria-disabled={Boolean(participante) || undefined}>
                    <RadioGroupItem value="SEDE_JORNADA" disabled={Boolean(participante)} />
                    Por sede y jornada
                  </label>
                </RadioGroup>
              </MarcoOpciones>
            )}
          </form.Field>
          {valores.alcance === "SEDE_JORNADA" ? (
            <form.AppField name="sedeJornada">
              {(f) => (
                <f.SelectField
                  label="Sede y jornada"
                  required
                  options={opcionesSedeJornada}
                  description="Todas las evaluaciones de los docentes con asignación en esa sede y jornada."
                />
              )}
            </form.AppField>
          ) : null}
        </form>
        <PieFormulario
          formId="desempeno-apoyo"
          cambios={cambios}
          pendiente={designar.isPending}
          accion="Designar"
          icono={<UserGroupAddIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
