"use no memo"

import { useStore } from "@tanstack/react-form"
import type { ColumnDef } from "@tanstack/react-table"

import { FichaDatos } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, ControlPointIcon, LockIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { useCerrarPlan, useDecidirAccion, useProponerAccion, useRegistrarAvance, useReproponerAccion } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import { useCompetenciasEvaluacionQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { decisionCompromisoFormSchema, makeAccionFormSchema, makeAvanceFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { AccionPlan, AvanceAccion, ConcertacionAccion, EstadoAccionPlan, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura, CampoTextoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { autoria } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { ACCION_MAX, AVANCE_MAX, OBSERVACIONES_ACCION_MAX, RESPONSABLE_MAX, resumenCierrePlan } from "@/features/evaluacion-desempeno/lib/valoracion"

const aFecha = (iso: string) => new Date(`${iso}T00:00:00`)
const diaSiguiente = (iso: string) => {
  const d = aFecha(iso)
  d.setDate(d.getDate() + 1)
  return d
}

type Color = "success" | "info" | "warning" | "destructive" | "neutral"
const COLOR_ACCION: Record<EstadoAccionPlan, Color> = { PENDIENTE: "warning", EN_CURSO: "info", CUMPLIDA: "success", NO_CUMPLIDA: "destructive" }
const COLOR_CONCERTACION: Record<ConcertacionAccion, Color> = { EN_CONCERTACION: "info", CONCERTADO: "success", DEVUELTO: "warning" }
const ETIQUETA_CONCERTACION: Record<ConcertacionAccion, string> = { EN_CONCERTACION: "En concertación", CONCERTADO: "Concertado", DEVUELTO: "Devuelta" }

export function EstadoAccionBadge({ estado }: { estado: EstadoAccionPlan }) {
  const { etiqueta } = useLista("ED_ESTADO_ACCION")
  return (
    <Badge variant="soft" color={COLOR_ACCION[estado]}>
      {etiqueta(estado)}
    </Badge>
  )
}

/** Concertación de la acción: es fija del flujo (el nombre de la devuelta está por confirmar, como en compromisos). */
export function ConcertacionBadge({ concertacion }: { concertacion: ConcertacionAccion }) {
  return (
    <Badge variant="soft" color={COLOR_CONCERTACION[concertacion]}>
      {ETIQUETA_CONCERTACION[concertacion]}
    </Badge>
  )
}

/**
 * Proponer acción (D.2.FIC.17): la propone el evaluador; nace Pendiente y En concertación hasta que el evaluado la
 * acepte. La competencia sale del protocolo congelado y la fecha límite va después de la notificación.
 */
export function DialogProponerAccion({
  ficha,
  fechaMinima,
  original,
  onClose,
  onHecho,
}: {
  ficha: FichaEvaluacion
  fechaMinima: string
  /** Acción Devuelta que se ajusta y se vuelve a proponer. */
  original?: AccionPlan
  onClose: () => void
  onHecho: () => void
}) {
  const competencias = useCompetenciasEvaluacionQuery(ficha.id)
  const nueva = useProponerAccion()
  const ajuste = useReproponerAccion()
  const proponer = original ? ajuste : nueva
  const inicial = original
    ? { competenciaId: original.competenciaId, fechaLimite: original.fechaLimite, accion: original.accion, responsable: original.responsable }
    : { competenciaId: 0, fechaLimite: "", accion: "", responsable: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeAccionFormSchema(fechaMinima) },
    onSubmit: ({ value }) =>
      original ? ajuste.mutate({ id: original.id, valores: value }, { onSuccess: onHecho }) : nueva.mutate({ evaluacionId: ficha.id, valores: value }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const cerrar = () => !proponer.isPending && onClose()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{original ? "Ajustar y volver a proponer la acción" : "Proponer acción"}</DialogTitle>
        </DialogHeader>
        {proponer.error ? <ErrorNoticeBanner error={proponer.error} /> : null}
        {original?.observaciones ? <CampoTextoSoloLectura id="accion-devolucion" label="Observaciones de la devolución" valor={original.observaciones} /> : null}
        <form
          id="desempeno-accion"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.AppField name="competenciaId">
              {(f) => (
                <f.SelectField
                  label="Competencia a fortalecer"
                  required
                  emptyValue={0}
                  placeholder={competencias.isPending ? "Cargando…" : "Seleccione"}
                  options={(competencias.data ?? []).map((c) => ({ value: c.id, label: c.nombre }))}
                />
              )}
            </form.AppField>
            <form.AppField name="fechaLimite">{(f) => <f.DateField label="Fecha límite" required minDate={diaSiguiente(fechaMinima)} />}</form.AppField>
          </div>
          <form.AppField name="accion">{(f) => <f.TextareaField label="Acción" required maxLength={ACCION_MAX} rows={3} />}</form.AppField>
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.AppField name="responsable">{(f) => <f.TextField label="Responsable" required maxLength={RESPONSABLE_MAX} kind="nombre" />}</form.AppField>
            <CampoSoloLectura id="accion-estado" label="Estado de la acción" valor="Pendiente" />
          </div>
        </form>
        <PieFormulario
          formId="desempeno-accion"
          cambios={cambios}
          pendiente={proponer.isPending}
          accion="Proponer acción"
          icono={<ControlPointIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Registrar avance de la acción (D.2.FIC.18 y, en Mi evaluación, 18a): el evaluador en toda acción concertada y el
 * evaluado en las suyas. La fecha va desde la creación de la acción hasta hoy; el estado elegido pasa a la acción.
 */
export function DialogRegistrarAvance({ accion, hoy, onClose, onHecho }: { accion: AccionPlan; hoy: string; onClose: () => void; onHecho: () => void }) {
  const estados = useLista("ED_ESTADO_ACCION")
  const registrar = useRegistrarAvance()
  const inicial = { fecha: "", estado: accion.estado === "PENDIENTE" ? "EN_CURSO" : (accion.estado as string), avance: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeAvanceFormSchema(accion.creada, hoy) },
    onSubmit: ({ value }) =>
      registrar.mutate({ accionId: accion.id, fecha: value.fecha, estado: value.estado as EstadoAccionPlan, avance: value.avance }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const cerrar = () => !registrar.isPending && onClose()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Registrar avance de la acción</DialogTitle>
        </DialogHeader>
        {registrar.error ? <ErrorNoticeBanner error={registrar.error} /> : null}
        <form
          id="desempeno-avance"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <CampoTextoSoloLectura id="avance-accion" label="Acción" valor={accion.accion} />
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.AppField name="fecha">{(f) => <f.DateField label="Fecha" required minDate={aFecha(accion.creada)} maxDate={aFecha(hoy)} />}</form.AppField>
            <form.AppField name="estado">
              {(f) => <f.SelectField label="Estado de la acción" required options={estados.opciones.filter((o) => o.value !== "PENDIENTE")} />}
            </form.AppField>
          </div>
          <form.AppField name="avance">{(f) => <f.TextareaField label="Avance" required maxLength={AVANCE_MAX} rows={3} />}</form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-avance"
          cambios={cambios}
          pendiente={registrar.isPending}
          accion="Registrar avance"
          icono={<CheckIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/** «Ver avances» de una acción (D.2.FIC.8a): los datos de la acción y sus avances, del más reciente al más antiguo. */
export function DialogVerAvances({ accion, onClose }: { accion: AccionPlan; onClose: () => void }) {
  const estados = useLista("ED_ESTADO_ACCION")
  const columnas: ColumnDef<AvanceAccion>[] = [
    { id: "fecha", accessorKey: "fecha", header: "Fecha", meta: { label: "Fecha" }, enableSorting: false, cell: ({ row }) => fecha(row.original.fecha) },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado de la acción",
      meta: { label: "Estado de la acción" },
      enableSorting: false,
      cell: ({ row }) => <EstadoAccionBadge estado={row.original.estado} />,
    },
    {
      id: "avance",
      accessorKey: "avance",
      header: "Avance",
      meta: { label: "Avance" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.avance}</span>,
    },
    {
      id: "por",
      accessorFn: (a) => a.por.nombre,
      header: "Registrado por",
      meta: { label: "Registrado por" },
      enableSorting: false,
      cell: ({ row }) => autoria(row.original.por),
    },
  ]
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      {/* `grid-cols-[minmax(0,1fr)]`: la tabla y su paginación no pueden ensanchar el modal más allá de su ancho. */}
      <DialogContent showCloseButton={false} className="grid-cols-[minmax(0,1fr)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Avances de la acción</DialogTitle>
        </DialogHeader>
        <FichaDatos
          datos={[
            { etiqueta: "Competencia a fortalecer", valor: accion.competencia },
            { etiqueta: "Fecha límite", valor: fecha(accion.fechaLimite) },
            { etiqueta: "Acción", valor: accion.accion, ancho: true },
            { etiqueta: "Responsable", valor: accion.responsable },
            { etiqueta: "Estado de la acción", valor: estados.etiqueta(accion.estado) },
            ...(accion.observaciones ? [{ etiqueta: "Observaciones de la devolución", valor: accion.observaciones, ancho: true }] : []),
          ]}
        />
        <TablaFicha
          columnas={columnas}
          datos={[...accion.avances].reverse()}
          getRowId={(a) => `${a.fecha}-${a.avance}`}
          storageKey="desempeno-avances-column-visibility"
          isPending={false}
          onRetry={() => {}}
          vacio="Aún no hay avances registrados."
        />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Cerrar el plan de desarrollo (D.2.FIC.19): solo con toda acción Cumplida o No cumplida; después no hay avances. */
export function DialogCerrarPlan({ ficha, acciones, onClose, onHecho }: { ficha: FichaEvaluacion; acciones: AccionPlan[]; onClose: () => void; onHecho: () => void }) {
  const cerrar = useCerrarPlan()
  const { total, detalle } = resumenCierrePlan(acciones)
  return (
    <DialogoConfirmar
      titulo="Cerrar el plan de desarrollo"
      iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
      accion="Cerrar el plan"
      icono={<LockIcon data-icon="inline-start" />}
      pendiente={cerrar.isPending}
      error={cerrar.error}
      onConfirmar={() => cerrar.mutate(ficha.id, { onSuccess: onHecho })}
      onClose={onClose}
    >
      <p>
        El plan de <strong>{ficha.evaluado.nombre}</strong> tiene {total}: <strong>{detalle}</strong>.
      </p>
      <p>Al cerrarlo no se podrán registrar más avances.</p>
    </DialogoConfirmar>
  )
}

/**
 * Aceptar o devolver una acción del plan (D.6.MIE.10a, Mi evaluación, fase 4): el evaluado. El plan queda Concertado
 * cuando acepta todas. La acción de la fila llega elegida y cuenta como cambio.
 */
export function DialogDecidirAccion({
  accion,
  decision,
  onClose,
  onHecho,
}: {
  accion: AccionPlan
  decision: "ACEPTAR" | "DEVOLVER"
  onClose: () => void
  onHecho: (decision: "ACEPTAR" | "DEVOLVER") => void
}) {
  const decidir = useDecidirAccion()
  const vacio = { decision: "" as "ACEPTAR" | "DEVOLVER" | "", observaciones: "" }
  const form = useAppForm({
    defaultValues: { ...vacio, decision: decision as "ACEPTAR" | "DEVOLVER" | "" },
    validators: { onSubmit: decisionCompromisoFormSchema },
    onSubmit: ({ value }) =>
      decidir.mutate(
        { id: accion.id, decision: value.decision as "ACEPTAR" | "DEVOLVER", observaciones: value.observaciones },
        { onSuccess: () => onHecho(value.decision as "ACEPTAR" | "DEVOLVER") },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !decidir.isPending && onClose()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aceptar o devolver una acción</DialogTitle>
        </DialogHeader>
        {decidir.error ? <ErrorNoticeBanner error={decidir.error} /> : null}
        <FichaDatos
          datos={[
            { etiqueta: "Competencia a fortalecer", valor: accion.competencia },
            { etiqueta: "Fecha límite", valor: fecha(accion.fechaLimite) },
            { etiqueta: "Acción", valor: accion.accion, ancho: true },
            { etiqueta: "Responsable", valor: accion.responsable },
          ]}
        />
        <form
          id="desempeno-decision-accion"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="decision">
            {(f) => (
              <MarcoOpciones
                id="accion-decision"
                label="Decisión"
                required
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
              >
                <RadioGroup
                  aria-labelledby="accion-decision-label"
                  className="flex flex-wrap gap-x-6 gap-y-2"
                  value={f.state.value}
                  onValueChange={(v) => f.handleChange(v as "ACEPTAR" | "DEVOLVER")}
                >
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="ACEPTAR" />
                    Aceptar
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="DEVOLVER" />
                    Devolver con observaciones
                  </label>
                </RadioGroup>
              </MarcoOpciones>
            )}
          </form.Field>
          {valores.decision === "DEVOLVER" ? (
            <form.AppField name="observaciones">
              {(f) => <f.TextareaField label="Observaciones" required maxLength={OBSERVACIONES_ACCION_MAX} rows={3} />}
            </form.AppField>
          ) : null}
          {accion.observaciones ? <CampoTextoSoloLectura id="accion-observaciones" label="Observaciones anteriores" valor={accion.observaciones} /> : null}
        </form>
        <PieFormulario
          formId="desempeno-decision-accion"
          cambios
          pendiente={decidir.isPending}
          accion="Registrar decisión"
          icono={<CheckIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
