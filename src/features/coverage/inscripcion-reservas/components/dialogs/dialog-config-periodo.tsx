import { useState } from "react"
import { format, parseISO } from "date-fns"
import { useStore } from "@tanstack/react-form"
import { z } from "zod"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { range } from "@/lib/forms/messages"

import { useModificarPeriodoInscripcion } from "@/features/coverage/inscripcion-reservas/api/mutations/configuracion"
import {
  nombrePeriodo,
  usePeriodoConfigQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-configuracion-query"
import type {
  ModoTraslado,
  PeriodoInscripcionConfig,
} from "@/features/coverage/inscripcion-reservas/api/types/configuracion"
import {
  BotonesGuardar,
  NoEditable,
  Opciones,
} from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-config-grupo"
import { Aviso, CampoLectura } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"

const FORM_ID = "config-periodo-form"
const fecha = (iso: string) => format(parseISO(iso), "dd/MM/yyyy")

/** Modificar período (Sección 3.7): liberación de reservas y aceptación de traslados, en modal. */
export function ConfigPeriodoDialog({
  periodoId,
  onOpenChange,
}: {
  periodoId: string | null
  onOpenChange: (open: boolean) => void
}) {
  if (periodoId == null) return null
  return <Contenido key={periodoId} periodoId={periodoId} onClose={() => onOpenChange(false)} />
}

function Contenido({ periodoId, onClose }: { periodoId: string; onClose: () => void }) {
  const { data, isPending, isError, error } = usePeriodoConfigQuery(periodoId)
  if (isPending || isError)
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Modificar período</DialogTitle>
            <DialogDescription className="sr-only">Configuración del período académico.</DialogDescription>
          </DialogHeader>
          {isError ? (
            <p className="py-10 text-center text-sm text-red">{getErrorMessage(error)}</p>
          ) : (
            <Skeleton className="h-80 w-full" />
          )}
          <DialogFooter>
            <Button variant="outline" color="neutral" onClick={onClose}>
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  return <ConfigPeriodoForm periodo={data} onClose={onClose} />
}

function ConfigPeriodoForm({
  periodo,
  onClose,
}: {
  periodo: PeriodoInscripcionConfig
  onClose: () => void
}) {
  const modificar = useModificarPeriodoInscripcion()
  const [descartando, setDescartando] = useState(false)
  // Éxito en la pantalla; el error queda dentro del modal mientras sigue abierto.
  const { notify } = useNotify()
  const [aviso, setAviso] = useState<Notice | null>(null)

  const desde = periodo.fechaCierreInscripcion
  const hasta = periodo.fechaLimiteMatricula
  const abierto = periodo.periodoAbierto === true
  const schema = z.object({
    fechaLiberacionReservas: z
      .string()
      .nullable()
      .refine((v) => !v || ((!desde || v >= desde) && v <= hasta), "Fuera del rango permitido."),
    modoTraslado: z.enum(["MANUAL", "AUTOMATICA"]),
    plazoRespuestaTraslado: z
      .number(range(1, 60, "El plazo"))
      .int()
      .min(1, range(1, 60, "El plazo"))
      .max(60, range(1, 60, "El plazo")),
    requiereConfirmacionAcudiente: z.boolean(),
  })

  const inicial = {
    fechaLiberacionReservas: periodo.fechaLiberacionReservas,
    modoTraslado: periodo.modoTraslado as ModoTraslado,
    plazoRespuestaTraslado: periodo.plazoRespuestaTraslado,
    requiereConfirmacionAcudiente: periodo.requiereConfirmacionAcudiente,
  }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: schema },
    onSubmit: ({ value }) =>
      modificar.mutateAsync(
        { id: periodo.id, ...value },
        {
          onSuccess: () => {
            notify(`Se guardó la configuración de ${nombrePeriodo(periodo)}.`, { variant: "success" })
            onClose()
          },
          onError: (e) => setAviso({ id: Date.now(), message: getErrorMessage(e) }),
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const sucio = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => {
    if (modificar.isPending) return
    if (sucio) setDescartando(true)
    else onClose()
  }

  return (
    // La X, Escape y el fondo pasan por `cerrar`: con cambios se confirma antes de perderlos.
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Modificar período</DialogTitle>
          <DialogDescription>{nombrePeriodo(periodo)}</DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        <form
          id={FORM_ID}
          noValidate
          className="grid gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
            <CampoLectura
              id="periodo"
              label="Período académico"
              value={`${nombrePeriodo(periodo)} · Ciclo ${periodo.ciclo}`}
            />
            <form.AppField name="fechaLiberacionReservas">
              {(f) => (
                <f.DateField
                  label="Fecha de liberación de reservas"
                  nullable
                  minDate={desde ? parseISO(desde) : undefined}
                  maxDate={parseISO(hasta)}
                  description={
                    desde
                      ? `Entre la Fecha de cierre de inscripción (${fecha(desde)}) y la Fecha límite de matrícula (${fecha(hasta)}).`
                      : `Hasta la Fecha límite de matrícula (${fecha(hasta)}).`
                  }
                />
              )}
            </form.AppField>
            <form.Field name="modoTraslado">
              {(f) => (
                <Opciones
                  legend="Modo de aceptación de traslados"
                  value={f.state.value}
                  onChange={(v) => f.handleChange(v as ModoTraslado)}
                  disabled={abierto}
                  opciones={[
                    ["MANUAL", "Manual"],
                    ["AUTOMATICA", "Automática"],
                  ]}
                />
              )}
            </form.Field>
            <form.AppField name="plazoRespuestaTraslado">
              {(f) => (
                <f.NumberField
                  label="Plazo de respuesta del traslado"
                  required
                  valueAs="number"
                  maxDigits={2}
                  disabled={abierto}
                  description={abierto ? "Días. No editable con el período Abierto." : "Días, de 1 a 60."}
                />
              )}
            </form.AppField>
          </div>

          <form.Field name="requiereConfirmacionAcudiente">
            {(f) => (
              <MarcoOpciones
                id="periodo-confirmacion-acudiente"
                label={
                  <>
                    Requiere confirmación del acudiente<span className="text-red">*</span>
                    {abierto && <NoEditable />}
                  </>
                }
              >
                <label className={`flex w-fit items-center gap-2 ${abierto ? "cursor-not-allowed" : "cursor-pointer"}`}>
                  <Switch
                    round
                    size="sm"
                    checked={f.state.value}
                    disabled={abierto}
                    onCheckedChange={f.handleChange}
                    aria-labelledby="periodo-confirmacion-acudiente-label"
                  />
                  <span className={f.state.value ? undefined : "text-muted-foreground"}>{f.state.value ? "Sí" : "No"}</span>
                </label>
              </MarcoOpciones>
            )}
          </form.Field>

          {abierto && (
            <Aviso tono="warning">
              El período ya está Abierto: solo se puede cambiar la fecha de liberación de reservas.
            </Aviso>
          )}
          <Aviso tono="info">
            Usa la Fecha límite de matrícula y Habilitar reserva de cupos del período académico (módulo
            Establecimiento).
          </Aviso>
        </form>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <BotonesGuardar
            sucio={sucio}
            pendiente={modificar.isPending}
            formId={FORM_ID}
            onCerrar={onClose}
            onCancelar={() => form.reset()}
          />
        </DialogFooter>
        <ConfirmDiscardDialog open={descartando} onOpenChange={setDescartando} onConfirm={onClose} />
      </DialogContent>
    </Dialog>
  )
}
