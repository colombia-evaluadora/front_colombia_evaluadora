import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { CheckIcon, SpinnerIcon, XIcon, CheckSquareOffsetIcon } from "@/components/ui/icons"
import { LoadingLabel } from "@/components/offline/loading-label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { useInstrumentoActividadQuery } from "@/features/planeador/api/query/use-instrumento-actividad-query"
import { useNotaEstudianteQuery } from "@/features/planeador/api/query/use-nota-estudiante-query"
import { useCalificarCeldaMutation } from "@/features/planeador/api/mutations/use-calificar-celda"
import {
  buildCalificarCeldaInput,
  mismasNotas,
  notasDeCalificacion,
  type CambioPendiente,
} from "@/features/planeador/components/planilla/celda-nota-popover"
import { usePrevisualizarNotaMutation } from "@/features/planeador/api/mutations/use-previsualizar-nota"
import { InstrumentoGradingFields } from "@/features/planeador/components/planilla/instrumento-grading-fields"
import { instrumentoCompletitud } from "@/features/planeador/components/planilla/instrumento-grading"
import type { NotaCriterio } from "@/features/planeador/api/types/calificacion"
import type { InstrumentoCriterio } from "@/features/planeador/api/types/planilla"
import { useStudyPlanSubjectLabel } from "@/features/establishment/academic-period/api/query/use-study-plan-subject-label"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  useRotuloActividadQuery,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"

interface DialogCalificarActividadProps {
  actividadId: number
  actividadNombre: string
  asignatura: string
  /** Para resolver el rótulo dinámico ("Dimensión", "Área", …) que el
   *  referente curricular del grado tenga personalizado — sin esto el
   *  encabezado cae al genérico "Asignatura". */
  gradoId?: number
  pkTactividadEstudiante: number
  estudianteNombre: string
  /** Sin nota cargada: el botón va relleno en primary. */
  sinNota?: boolean
  /** `yyyy-MM-dd` — fecha de la actividad, la que exige el backend al
   *  calificar (mismo criterio que `PlanillaColumna.fechaInicio`). */
  fecha: string
  /** Se ejecuta cuando termina OK el guardado (invalidar el listado que
   *  muestra la nota agregada del estudiante). */
  onGuardado?: () => void
  /** Motivo por el que no se puede calificar (sin asistencia, No asistido,
   *  No presentó): deshabilita el botón y se muestra en el tooltip. */
  bloqueo?: string | null
  /** Periodo cerrado: en vez de guardar, deja el cambio pendiente de enviar. */
  onCambio?: (pkTactividadEstudiante: number, cambio: CambioPendiente | null) => void
  cambioPendiente?: CambioPendiente
  /** Body de una corrección ya enviada y pendiente: precarga el diálogo. */
  calificacionPropuesta?: unknown
}

/**
 * Diálogo de calificación de UN estudiante en una actividad puntual —
 * versión "de pantalla completa" del popover de la Planilla
 * (`CeldaNotaPopover`), pensada para la vista "Calificaciones: <actividad>"
 * (`CalificacionesView`), donde hay una sola actividad a la vista y espacio
 * de sobra para mostrar la rúbrica desplegada (un bloque por criterio, un
 * radio por nivel con su descripción completa) en vez de un `<Select>`
 * compacto por criterio.
 *
 * Comparte con `CeldaNotaPopover` toda la lógica real de guardado
 * (`buildCalificarCeldaInput`, `useCalificarCeldaMutation`,
 * `instrumentoCompletitud`) — lo único que cambia es la presentación y que
 * vive en un `Dialog` en vez de un `Popover` (acá hay una rúbrica entera
 * que mostrar, no una celda).
 */
export function DialogCalificarActividad({
  actividadId,
  actividadNombre,
  asignatura,
  gradoId,
  pkTactividadEstudiante,
  estudianteNombre,
  sinNota = false,
  fecha,
  onGuardado,
  bloqueo,
  onCambio,
  cambioPendiente,
  calificacionPropuesta,
}: DialogCalificarActividadProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<NotaCriterio[]>([])
  const { notify } = useNotify()
  const subjectLabel = useStudyPlanSubjectLabel(gradoId, false)
  const { puedeEditar } = usePlaneadorSoloLectura()
  // Rótulo real (Regla 13, sso V511) — nunca "Actividad" fijo.
  const { data: rotuloActividad } = useRotuloActividadQuery(gradoId)
  const rotuloLabel = rotuloActividad?.rotulo ?? ROTULO_ACTIVIDAD_FALLBACK

  const { data: instrumento, isPending: isPendingInstrumento } =
    useInstrumentoActividadQuery(actividadId)
  const { data: notaActual } = useNotaEstudianteQuery(open ? pkTactividadEstudiante : undefined)

  useEffect(() => {
    if (open) {
      setDraft(
        cambioPendiente?.notas ?? notasDeCalificacion(calificacionPropuesta) ?? notaActual?.notas ?? [],
      )
    }
  }, [open, notaActual, cambioPendiente, calificacionPropuesta])

  // Con una corrección pendiente, "sin cambios" es respecto a lo propuesto.
  const notasOriginales = notasDeCalificacion(calificacionPropuesta) ?? notaActual?.notas ?? []

  const calificar = useCalificarCeldaMutation({
    mutationConfig: {
      onSuccess: (result) => {
        notify(result.queued ? QUEUED_MESSAGE : "Nota guardada.", result.queued ? { variant: "info" } : undefined)
        setOpen(false)
        onGuardado?.()
      },
      onError: (error) => {
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  const previsualizar = usePrevisualizarNotaMutation()
  const completitud = instrumentoCompletitud(instrumento, draft)
  const guardando = calificar.isPending || previsualizar.isPending
  // Calificar y la vista previa de la nota (periodo cerrado) van al servidor:
  // Fase 2: calificar se encola sin red; la vista previa (periodo cerrado) sigue solo en línea.
  const soloEnLineaPrevia = useOnlineOnly()
  const escribible = useOfflineWritable()
  const soloEnLinea = onCambio ? soloEnLineaPrevia : escribible

  function guardar() {
    if (!instrumento) return
    const input = buildCalificarCeldaInput(instrumento, draft, pkTactividadEstudiante, fecha)
    if (!input) return
    if (onCambio) {
      // Igual a la nota vigente: no hay cambio que enviar.
      if (mismasNotas(draft, notasOriginales)) {
        onCambio(pkTactividadEstudiante, null)
        setOpen(false)
        return
      }
      previsualizar.mutate(input, {
        onSuccess: (result) => {
          onCambio(pkTactividadEstudiante, { input, notas: draft, notaPropuesta: result?.nota_homologada ?? null })
          setOpen(false)
        },
        onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
      })
      return
    }
    calificar.mutate({ ...input, actividadId, etiqueta: `${estudianteNombre} · ${actividadNombre}` })
  }

  if (!puedeEditar) return null

  if (bloqueo) {
    return (
      <Tooltip>
        {/* El span recibe el hover: un botón deshabilitado no lo dispara. */}
        <TooltipTrigger render={<span className="inline-flex" />}>
          <Button
            variant="outline"
            color="primary"
            size="icon-sm"
            disabled
            aria-label={`Calificar a ${estudianteNombre}`}
          >
            <CheckSquareOffsetIcon className="size-5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{bloqueo}</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <DialogTrigger
              render={
                <Button
                  variant={open || sinNota ? "fill" : "outline"}
                  color="primary"
                  size="icon-sm"
                  aria-label={`Calificar a ${estudianteNombre}`}
                />
              }
            />
          }
        >
          <CheckSquareOffsetIcon className="size-5" />
        </TooltipTrigger>
        <TooltipContent>{`Calificar a ${estudianteNombre}`}</TooltipContent>
      </Tooltip>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>Calificar {rotuloLabel.toLowerCase()}</DialogTitle>
          <p className="text-muted-foreground text-sm">
            Instrumento: {instrumento?.instrumentoNombre ?? "…"}
          </p>
        </DialogHeader>

        <div className="grid shrink-0 grid-cols-3 gap-4 border-y bg-muted/10 px-1 py-3 text-sm">
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-semibold uppercase">Nombres</p>
            <p className="truncate font-semibold">{estudianteNombre}</p>
          </div>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-semibold uppercase">{rotuloLabel}</p>
            <p className="truncate font-semibold">{actividadNombre}</p>
          </div>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-semibold uppercase">{subjectLabel}</p>
            <p className="truncate font-semibold">{asignatura}</p>
          </div>
        </div>

        <div className="scrollbar-slim min-h-0 flex-1 overflow-y-auto py-3">
          {isPendingInstrumento ? (
            <div className="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm">
              <LoadingLabel>Cargando…</LoadingLabel>
            </div>
          ) : instrumento?.instrumento === "RUBRICA" ? (
            <RubricaExpandida
              criterios={instrumento.definicion}
              value={draft}
              onChange={setDraft}
            />
          ) : (
            <InstrumentoGradingFields actividadId={actividadId} value={draft} onChange={setDraft} />
          )}

          {completitud.mensaje && (
            <p className="text-muted-foreground mt-3 text-xs">{completitud.mensaje}</p>
          )}
        </div>

        <DialogFooter className="m-0 shrink-0 sm:justify-end">
          {soloEnLinea.disabled && (
            <p className="text-muted-foreground mr-auto self-center text-xs">{soloEnLinea.tooltip}</p>
          )}
          <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </DialogClose>
          <Button
            variant="fill"
            color="primary"
            size="sm"
            disabled={!completitud.completo || guardando || soloEnLinea.disabled}
            onClick={guardar}
          >
            {guardando ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Rúbrica "desplegada": un bloque por criterio con TODOS sus niveles
 * mostrados como radio + etiqueta + puntos + descripción completa, en vez
 * del `<Select>` compacto de `InstrumentoGradingFields` — tiene sentido acá
 * porque el diálogo es de pantalla casi completa y solo muestra UNA
 * actividad a la vez (en la Planilla, con muchas columnas visibles a la
 * vez, el `<Select>` compacto sigue siendo lo que cabe).
 */
function RubricaExpandida({
  criterios,
  value,
  onChange,
}: {
  criterios: InstrumentoCriterio[]
  value: NotaCriterio[]
  onChange: (next: NotaCriterio[]) => void
}) {
  if (criterios.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Todavía no tiene criterios de rúbrica definidos.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {criterios.map((criterio) => {
        const actual = value.find((n) => n.criterioId === criterio.pk)
        return (
          <div key={criterio.pk}>
            <h4 className="text-sm font-semibold">
              {criterio.orden}. {criterio.nombre}
            </h4>
            <p className="text-muted-foreground mb-2 text-xs">Seleccione el nivel de desempeño</p>
            {criterio.niveles.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                &ldquo;{criterio.nombre}&rdquo; todavía no tiene niveles definidos.
              </p>
            ) : (
              <RadioGroup
                value={actual?.nivelId != null ? String(actual.nivelId) : undefined}
                onValueChange={(v) => {
                  const nivel = criterio.niveles.find((n) => String(n.pk) === v)
                  if (!nivel) return
                  onChange([
                    ...value.filter((n) => n.criterioId !== criterio.pk),
                    { criterioId: criterio.pk, valor: nivel.ponderacion, nivelId: nivel.pk },
                  ])
                }}
                className="flex flex-col gap-1"
              >
                {criterio.niveles.map((nivel) => (
                  <label
                    key={nivel.pk}
                    className="hover:bg-muted-22 flex cursor-pointer items-start gap-2 rounded-md p-1.5 text-sm"
                  >
                    <RadioGroupItem value={String(nivel.pk)} className="mt-0.5 shrink-0" />
                    <span>
                      <span className="font-semibold">
                        {nivel.etiqueta} ({nivel.ponderacion} pts.):
                      </span>{" "}
                      {nivel.descripcion}
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          </div>
        )
      })}
    </div>
  )
}
