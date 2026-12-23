import { useStore } from "@tanstack/react-form"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, InfoIcon, LockIcon, LockOpenIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAppForm } from "@/lib/forms"
import { toDigitsOnly } from "@/lib/text-input"

import { useAbrirCiclo, useAbrirCicloRectores, useCerrarCiclo, useReabrirCiclo } from "@/features/evaluacion-desempeno/api/mutations/ciclos"
import {
  useAperturaCicloQuery,
  useAperturaCicloRectoresQuery,
  useConteoCierreQuery,
} from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import { abrirCicloFormSchema, reabrirCicloFormSchema, type AbrirCicloFormValues } from "@/features/evaluacion-desempeno/api/schema"
import type { ConteoCierre, CronogramaApertura } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { useCalendarios } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha, PLURAL_ESTADO } from "@/features/evaluacion-desempeno/lib/formato"

/** Pie de los modales de formulario del módulo: nota de obligatorios, Cancelar o Cerrar y la acción al final. */
export function PieFormulario({
  formId,
  cambios,
  pendiente,
  deshabilitado,
  accion,
  icono,
  destructiva,
  onClose,
}: {
  formId: string
  cambios: boolean
  pendiente: boolean
  deshabilitado?: boolean
  accion: string
  icono: React.ReactNode
  destructiva?: boolean
  onClose: () => void
}) {
  return (
    <DialogFooter className="items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" color="neutral" disabled={pendiente} onClick={onClose}>
          <XIcon data-icon="inline-start" />
          {cambios ? "Cancelar" : "Cerrar"}
        </Button>
        <Button type="submit" form={formId} color={destructiva ? "destructive" : "primary"} disabled={!cambios || pendiente || deshabilitado}>
          {pendiente ? <Spinner data-icon="inline-start" /> : icono}
          {accion}
        </Button>
      </div>
    </DialogFooter>
  )
}

/** Lista de cantidades por estado de las advertencias («En seguimiento: 6», D.1.CIC.4). */
function ListaConteo({ conteo }: { conteo: ConteoCierre }) {
  if (!conteo.porEstado.length) return null
  return (
    <ul className="list-disc pl-5">
      {conteo.porEstado.map((x) => (
        <li key={x.estado}>
          {PLURAL_ESTADO[x.estado]}: {x.cantidad}
        </li>
      ))}
    </ul>
  )
}

/** Estado «Programado» del ciclo por abrir (D.1.CIC.3 y D.1.REC.5; pregunta 3 del contrato). */
function EstadoProgramado({ id }: { id: string }) {
  return (
    <Field variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>Estado</FieldLabel>
      <div id={id} className="flex min-h-10 items-center">
        <Badge variant="soft" color="neutral">
          Programado
        </Badge>
      </div>
    </Field>
  )
}

/** Por qué no se puede abrir el ciclo con ese año y calendario; null si se puede. */
function bloqueoApertura(
  cron: CronogramaApertura | undefined,
  anio: string,
  calendario: string,
  existe: boolean,
  hoy: string,
  donde: string,
  en?: string,
  antesDeApertura = false,
): string | null {
  if (anio.length !== 4 || !calendario) return null
  if (existe) return `Ya hay un ${donde} ${anio} · calendario ${calendario}${en ? ` en ${en}` : ""}.`
  if (!cron) return `No hay un cronograma publicado para ${anio} · calendario ${calendario}.`
  if (cron.desde > hoy && !antesDeApertura) return `El cronograma ${anio} · calendario ${calendario} se puede abrir desde el ${fecha(cron.desde)}.`
  return null
}

// --- Abrir ciclo (D.1.CIC.3) ----------------------------------------------------------------------------------

/**
 * Abrir ciclo de evaluación (D.1.CIC.3): establecimiento del sector Oficial, año y calendario. Cronograma y protocolo
 * se muestran en solo lectura porque quedan congelados al abrir (Regla 6). Solo se abre con el cronograma del año y
 * calendario publicado, desde su fecha de apertura y si no hay otro ciclo igual.
 */
export function DialogAbrirCiclo({ onClose, onAbierto }: { onClose: () => void; onAbierto: (id: number) => void }) {
  const q = useAperturaCicloQuery()
  if (!q.data) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Abrir ciclo de evaluación</DialogTitle>
          </DialogHeader>
          {q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-48 w-full" />}
        </DialogContent>
      </Dialog>
    )
  }
  return <FormularioAbrirCiclo apertura={q.data} onClose={onClose} onAbierto={onAbierto} />
}

function FormularioAbrirCiclo({
  apertura,
  onClose,
  onAbierto,
}: {
  apertura: NonNullable<ReturnType<typeof useAperturaCicloQuery>["data"]>
  onClose: () => void
  onAbierto: (id: number) => void
}) {
  const calendarios = useCalendarios()
  const abrir = useAbrirCiclo()
  const inicial: AbrirCicloFormValues = {
    establecimientoId: apertura.establecimientos.length === 1 ? apertura.establecimientos[0].id : 0,
    anio: "",
    calendario: "",
  }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: abrirCicloFormSchema },
    onSubmit: ({ value }) =>
      abrir.mutate(
        { establecimientoId: value.establecimientoId, anio: Number(value.anio), calendario: value.calendario },
        { onSuccess: ({ id }) => onAbierto(id) },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cron = apertura.cronogramas.find((c) => String(c.anio) === valores.anio && c.calendario === valores.calendario)
  const existe = apertura.existentes.some(
    (e) => e.establecimientoId === valores.establecimientoId && String(e.anio) === valores.anio && e.calendario === valores.calendario,
  )
  const nombreEst = apertura.establecimientos.find((e) => e.id === valores.establecimientoId)?.nombre ?? ""
  const bloqueo = bloqueoApertura(cron, valores.anio, valores.calendario, existe, apertura.hoy, "ciclo", nombreEst)
  const cerrar = () => !abrir.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Abrir ciclo de evaluación</DialogTitle>
        </DialogHeader>
        {apertura.establecimientos.length === 0 ? (
          <Alert variant="warning">
            <WarningIcon aria-hidden="true" />
            <AlertDescription>No administra un establecimiento del sector Oficial: no puede abrir ciclos.</AlertDescription>
          </Alert>
        ) : null}
        {abrir.error ? <ErrorNoticeBanner error={abrir.error} /> : null}
        <form
          id="desempeno-abrir-ciclo"
          noValidate
          className="grid gap-x-4 gap-y-5 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="sm:col-span-2">
            <form.AppField name="establecimientoId">
              {(f) => (
                <f.SelectField
                  label="Establecimiento"
                  required
                  emptyValue={0}
                  options={apertura.establecimientos.map((e) => ({ value: e.id, label: e.nombre }))}
                  description="Solo establecimientos del sector Oficial."
                />
              )}
            </form.AppField>
          </div>
          <form.AppField name="anio">
            {(f) => <f.TextField label="Año evaluado" required maxLength={4} inputMode="numeric" transform={(v) => toDigitsOnly(v, 4)} />}
          </form.AppField>
          <form.AppField name="calendario">
            {(f) => <f.SelectField label="Calendario" required options={calendarios.opciones} />}
          </form.AppField>
          <div className="sm:col-span-2">
            <CampoSoloLectura
              id="abrir-ciclo-cronograma"
              label="Cronograma"
              valor={cron ? `Versión ${cron.version} · publicado el ${fecha(cron.publicadoEl)}` : null}
            />
          </div>
          <div className="sm:col-span-2">
            <CampoSoloLectura id="abrir-ciclo-protocolo" label="Protocolo de evaluación" valor={cron?.protocolo} />
          </div>
          <div className="sm:col-span-2">
            <EstadoProgramado id="abrir-ciclo-estado" />
          </div>
        </form>
        {bloqueo ? (
          <Alert variant="warning">
            <WarningIcon aria-hidden="true" />
            <AlertDescription>{bloqueo}</AlertDescription>
          </Alert>
        ) : cron ? (
          <Alert variant="info">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>Al abrir, el cronograma y el protocolo quedan congelados para este ciclo.</AlertDescription>
          </Alert>
        ) : null}
        <PieFormulario
          formId="desempeno-abrir-ciclo"
          cambios={cambios}
          pendiente={abrir.isPending}
          deshabilitado={Boolean(bloqueo)}
          accion="Abrir ciclo"
          icono={<ControlPointIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

// --- Cerrar ciclo (D.1.CIC.4) ---------------------------------------------------------------------------------

/**
 * Cerrar el ciclo (D.1.CIC.4): advierte cuántas evaluaciones siguen sin terminar, con el conteo por estado. Al cerrar
 * no se agregan participantes; esas evaluaciones siguen su curso. El primario va azul: cerrar no borra nada (§13).
 */
export function DialogCerrarCiclo({ ciclo, onClose }: { ciclo: { id: number; anio: number }; onClose: () => void }) {
  const { notify } = useNotify()
  const conteo = useConteoCierreQuery(ciclo.id, "cierre")
  const cerrar = useCerrarCiclo()
  const n = conteo.data?.sinTerminar ?? 0
  return (
    <DialogoConfirmar
      titulo={`Cerrar el ciclo ${ciclo.anio}`}
      iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
      accion="Cerrar ciclo"
      icono={<LockIcon data-icon="inline-start" />}
      pendiente={cerrar.isPending || conteo.isPending}
      error={cerrar.error ?? conteo.error}
      onClose={() => {
        cerrar.reset()
        onClose()
      }}
      onConfirmar={() =>
        cerrar.mutate(ciclo.id, {
          onSuccess: () => {
            notify(`Ciclo ${ciclo.anio} cerrado.`, { variant: "success" })
            onClose()
          },
        })
      }
    >
      {conteo.data ? (
        <>
          {n > 0 ? (
            <p>
              Hay <strong>{n === 1 ? "1 evaluación" : `${n} evaluaciones`}</strong> sin terminar. Al cerrar el ciclo no se podrán agregar
              participantes; esas evaluaciones siguen su curso.
            </p>
          ) : (
            <p>Todas las evaluaciones están terminadas. Al cerrar el ciclo no se podrán agregar participantes.</p>
          )}
          <ListaConteo conteo={conteo.data} />
        </>
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
    </DialogoConfirmar>
  )
}

// --- Reabrir ciclo (D.1.REC.4) --------------------------------------------------------------------------------

/**
 * Reabrir un ciclo Cerrado (D.1.REC.4, propuesta): pasa a Abierto solo para las evaluaciones que no están En firme.
 * Muestra cuántas siguen sin terminar y cuántas En firme quedan sin cambios; el motivo queda en la Bitácora.
 */
export function DialogReabrirCiclo({
  ciclo,
  onClose,
}: {
  ciclo: { id: number; anio: number; establecimiento: string | null }
  onClose: () => void
}) {
  const { notify } = useNotify()
  const conteo = useConteoCierreQuery(ciclo.id, "reapertura")
  const reabrir = useReabrirCiclo()
  const form = useAppForm({
    defaultValues: { motivo: "" },
    validators: { onSubmit: reabrirCicloFormSchema },
    onSubmit: ({ value }) =>
      reabrir.mutate(
        { id: ciclo.id, motivo: value.motivo },
        {
          onSuccess: () => {
            notify(`Ciclo ${ciclo.anio} de ${ciclo.establecimiento} reabierto.`, { variant: "success" })
            onClose()
          },
        },
      ),
  })
  const cambios = useStore(form.store, (s) => s.values.motivo !== "")
  const cerrar = () => !reabrir.isPending && onClose()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />
            Reabrir el ciclo {ciclo.anio} de {ciclo.establecimiento}
          </DialogTitle>
          <DialogDescription render={<div className="flex flex-col gap-2 text-sm" />}>
            <p>
              El ciclo pasará de <strong>Cerrado</strong> a <strong>Abierto</strong> solo para las evaluaciones que no están En firme.
            </p>
            {conteo.data ? (
              <ul className="list-disc pl-5">
                <li>Sin terminar: {conteo.data.sinTerminar}</li>
                <li>En firme, sin cambios: {conteo.data.enFirme}</li>
              </ul>
            ) : (
              <Skeleton className="h-10 w-full" />
            )}
          </DialogDescription>
        </DialogHeader>
        {reabrir.error ? <ErrorNoticeBanner error={reabrir.error} /> : null}
        <form
          id="desempeno-reabrir-ciclo"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">
            {(f) => <f.TextareaField label="Motivo" required maxLength={500} rows={3} description="Queda en la Bitácora del módulo." />}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-reabrir-ciclo"
          cambios={cambios}
          pendiente={reabrir.isPending}
          accion="Reabrir ciclo"
          icono={<LockOpenIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

// --- Abrir ciclo de rectores (D.1.REC.5) ----------------------------------------------------------------------

/**
 * Abrir ciclo de rectores (D.1.REC.5, propuesta): año y calendario; cronograma y protocolo congelados y cuántos
 * rectores elegibles de los establecimientos oficiales generan evaluación.
 */
export function DialogAbrirCicloRectores({ onClose, onAbierto }: { onClose: () => void; onAbierto: () => void }) {
  const q = useAperturaCicloRectoresQuery()
  const calendarios = useCalendarios()
  const abrir = useAbrirCicloRectores()
  const inicial = { anio: "", calendario: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: abrirCicloFormSchema.pick({ anio: true, calendario: true }) },
    onSubmit: ({ value }) => abrir.mutate({ anio: Number(value.anio), calendario: value.calendario }, { onSuccess: () => onAbierto() }),
  })
  const valores = useStore(form.store, (s) => s.values)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const a = q.data
  const cron = a?.cronogramas.find((c) => String(c.anio) === valores.anio && c.calendario === valores.calendario)
  const existe = Boolean(a?.existentes.some((e) => String(e.anio) === valores.anio && e.calendario === valores.calendario))
  const bloqueo = !a
    ? null
    : a.elegibles === 0
      ? "No hay rectores elegibles. Deben tener estatuto 1278 y estar en propiedad y en carrera."
      : bloqueoApertura(cron, valores.anio, valores.calendario, existe, a.hoy, "ciclo de rectores", undefined, true)
  const cerrar = () => !abrir.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Abrir ciclo de rectores</DialogTitle>
        </DialogHeader>
        {q.isError ? <ErrorNoticeBanner error={q.error} /> : null}
        {abrir.error ? <ErrorNoticeBanner error={abrir.error} /> : null}
        <form
          id="desempeno-abrir-ciclo-rectores"
          noValidate
          className="grid gap-x-4 gap-y-5 sm:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="sm:col-span-2">
          <form.AppField name="anio">
            {(f) => <f.TextField label="Año escolar evaluado" required maxLength={4} inputMode="numeric" transform={(v) => toDigitsOnly(v, 4)} />}
          </form.AppField>
          </div>
          <div className="sm:col-span-2">
            <form.AppField name="calendario">
              {(f) => <f.SelectField label="Calendario" required options={calendarios.opciones} />}
            </form.AppField>
          </div>
          <div className="sm:col-span-2">
            <EstadoProgramado id="abrir-rectores-estado" />
          </div>
          <div className="sm:col-span-3">
            <CampoSoloLectura
              id="abrir-rectores-cronograma"
              label="Cronograma"
              valor={cron ? `Versión ${cron.version} · publicado el ${fecha(cron.publicadoEl)}` : null}
            />
          </div>
          <div className="sm:col-span-3">
            <CampoSoloLectura id="abrir-rectores-protocolo" label="Protocolo de evaluación" valor={cron?.protocolo} />
          </div>
          <div className="sm:col-span-6">
            <CampoSoloLectura
              id="abrir-rectores-evaluaciones"
              label="Evaluaciones que se generan"
              valor={a ? `${a.elegibles} rectores elegibles de ${a.total} (sector Oficial)` : null}
            />
          </div>
        </form>
        {bloqueo ? (
          <Alert variant="warning">
            <WarningIcon aria-hidden="true" />
            <AlertDescription>{bloqueo}</AlertDescription>
          </Alert>
        ) : (
          <Alert variant="info">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>Al abrir, el cronograma y el protocolo quedan congelados para este ciclo.</AlertDescription>
          </Alert>
        )}
        <PieFormulario
          formId="desempeno-abrir-ciclo-rectores"
          cambios={cambios}
          pendiente={abrir.isPending}
          deshabilitado={Boolean(bloqueo) || !a}
          accion="Abrir ciclo de rectores"
          icono={<ControlPointIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
