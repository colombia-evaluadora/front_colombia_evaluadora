import { useState } from "react"
import { Link } from "@tanstack/react-router"

import { paths } from "@/config/paths"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AccessibilityIcon,
  CheckCircleIcon,
  CheckIcon,
  ChecksIcon,
  InfoIcon,
  PaperPlaneTiltIcon,
  SpinnerIcon,
  TrashIcon,
  WarningCircleIcon,
} from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useCompletarActividadMutation } from "@/features/planeador/api/mutations/use-completar-actividad"
import { useEnviarRecuperacionAprobacionMutation } from "@/features/planeador/api/mutations/use-enviar-recuperacion-aprobacion"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { RegistroResumen } from "@/features/planeador/api/types/registro-resultados"
import { esActividadFormativa } from "@/features/planeador/lib/actividad-formativa"
import { useUnidadInstrumentoLabel } from "@/features/planeador/lib/unidad-instrumento-label"
import {
  articuloDefinidoRotulo,
  demostrativoRotulo,
  pluralizarRotulo,
  terminacionRotulo,
} from "@/features/academic-management/commons/utils/rotulos"
import { DialogEnviarAprobacionRecuperacion } from "@/features/planeador/components/planilla/dialog-enviar-aprobacion-recuperacion"

function formatoNota(valor: number): string {
  return valor.toFixed(1).replace(".", ",")
}

interface CalificacionesCabeceraProps {
  actividad: Actividad
  resumen: RegistroResumen | undefined
  periodoCerrado: boolean
  onEliminarTodos: () => void
}

/** Resumen del registro (Registrados N de M), completar, eliminar todos y avisos de periodo y recuperación. */
export function CalificacionesCabecera({ actividad, resumen, periodoCerrado, onEliminarTodos }: CalificacionesCabeceraProps) {
  const { notify } = useNotify()
  const enLinea = useOnlineOnly()
  const [enviando, setEnviando] = useState(false)
  const completar = useCompletarActividadMutation({
    mutationConfig: {
      onSuccess: () => notify(`${actividad.nombre} marcada como completada.`),
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })
  const enviar = useEnviarRecuperacionAprobacionMutation({
    mutationConfig: {
      onSuccess: (result) => {
        setEnviando(false)
        notify(
          `${result.enviadas} ${result.enviadas === 1 ? "nota enviada" : "notas enviadas"} a aprobación.`,
        )
      },
      onError: (error) => {
        setEnviando(false)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })
  const formativa = esActividadFormativa(actividad)
  const referenteInactivo = actividad.referenteAviso?.inactivo === true
  const porcentaje = resumen && resumen.total > 0 ? Math.round((resumen.registrados / resumen.total) * 100) : 0
  const completadaBloqueada = resumen ? resumen.sinRegistro > 0 : false
  const motivoCompletar = resumen && resumen.sinRegistro > 0
    ? `${resumen.sinRegistro} ${resumen.sinRegistro === 1 ? "estudiante sin registro" : "estudiantes sin registro"}`
    : null
  const periodo = resumen?.periodoNombre ?? "El periodo"
  // Rótulos del referente (Reglas 13 y 15) y vocabulario del enfoque (Regla 104).
  const rotulo = (actividad.rotuloEjecucion ?? "Actividad").toLowerCase()
  const rotulos = pluralizarRotulo(rotulo)
  const rotuloUnidad = useUnidadInstrumentoLabel(actividad.gradoId).toLowerCase()

  return (
    <div className="flex flex-col gap-3">
      {referenteInactivo && (
        <Aviso icono={<InfoIcon className="size-5 shrink-0" />}>
          {`El Referente ${actividad.referenteAviso?.referente} está inactivo. Puede terminar ${demostrativoRotulo(rotulo)} ${rotulo}, pero no crear ${rotulos} nuev${terminacionRotulo(rotulo)}s con él.`}
        </Aviso>
      )}
      {periodoCerrado && (
        <Aviso icono={<WarningCircleIcon className="size-5 shrink-0" />} orange>
          {periodo} · {formativa ? "Cerrado" : "No calificable"}: las correcciones necesitan la aprobación del Supervisor de sede.
        </Aviso>
      )}
      {resumen?.esRecuperacion && resumen.requiereAprobacion && (
        <Aviso icono={<InfoIcon className="size-5 shrink-0" />}>
          {`Esta recuperación necesita la aprobación del Supervisor de sede. Las notas no se aplican ${articuloDefinidoRotulo(rotuloUnidad) === "la" ? "a la" : "al"} ${rotuloUnidad} ni a la nota final hasta que se aprueben.`}
        </Aviso>
      )}
      {resumen && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-sm">
            Registrados: <strong>{resumen.registrados} de {resumen.total}</strong>
          </span>
          <div
            role="progressbar"
            aria-valuenow={porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
            className="bg-muted h-1.5 w-40 overflow-hidden rounded-full"
          >
            <div className="bg-primary h-full" style={{ width: `${porcentaje}%` }} />
          </div>
          {resumen.esRecuperacion && resumen.notaMaximaRecuperacion != null && (
            <span className="text-sm">
              Nota Máxima de Recuperación: <strong>{formatoNota(resumen.notaMaximaRecuperacion)}</strong>
            </span>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {actividad.adaptaciones.length > 0 && (
              <Button
                variant="outline"
                color="neutral"
                size="sm"
                nativeButton={false}
                render={<Link to={paths.app.planeadorSeguimientoAdaptaciones.getHref(String(actividad.id))} />}
              >
                <AccessibilityIcon data-icon="inline-start" />
                Seguimiento de adaptaciones
              </Button>
            )}
            {resumen.conResultado >= 1 && (
              <Button
                variant="ghost"
                color="destructive"
                size="sm"
                disabled={enLinea.disabled}
                title={enLinea.tooltip ?? undefined}
                onClick={onEliminarTodos}
              >
                <TrashIcon data-icon="inline-start" />
                Eliminar todos los resultados
              </Button>
            )}
            {resumen.esRecuperacion && (
              <Button
                variant="outline"
                color="neutral"
                size="sm"
                disabled={resumen.sinEnviar === 0 || enLinea.disabled}
                title={enLinea.tooltip ?? undefined}
                onClick={() => setEnviando(true)}
              >
                <PaperPlaneTiltIcon data-icon="inline-start" />
                Enviar a aprobación ({resumen.sinEnviar})
              </Button>
            )}
            {formativa && (
              <span className="text-success flex items-center gap-1 text-sm">
                <CheckIcon className="size-4" />
                Guardado automático
              </span>
            )}
            {resumen.completada ? (
              <Badge variant="soft" color="success">
                <CheckCircleIcon data-icon="inline-start" />
                Completada
              </Badge>
            ) : (
              <div className="flex flex-col items-end gap-0.5">
                <Button
                  variant="outline"
                  color="neutral"
                  size="sm"
                  disabled={completadaBloqueada || completar.isPending || enLinea.disabled}
                  title={enLinea.tooltip ?? undefined}
                  onClick={() => completar.mutate(actividad.id)}
                >
                  {completar.isPending ? (
                    <SpinnerIcon className="animate-spin" data-icon="inline-start" />
                  ) : (
                    <ChecksIcon data-icon="inline-start" />
                  )}
                  Marcar completada
                </Button>
                {motivoCompletar && <span className="text-muted-foreground text-xs">{motivoCompletar}</span>}
              </div>
            )}
          </div>
        </div>
      )}
      <DialogEnviarAprobacionRecuperacion
        open={enviando}
        enviando={enviar.isPending}
        cantidad={resumen?.sinEnviar ?? 0}
        ejecucion={actividad.nombre}
        onEnviar={() => enviar.mutate(actividad.id)}
        onCancelar={() => setEnviando(false)}
      />
    </div>
  )
}

function Aviso({ icono, orange = false, children }: { icono: React.ReactNode; orange?: boolean; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={
        orange
          ? "border-orange-stroke bg-orange-22 text-orange flex items-center gap-3 rounded-md border px-4 py-2 text-sm font-semibold"
          : "border-blue-stroke bg-blue-22 text-foreground flex items-center gap-3 rounded-md border px-4 py-2 text-sm"
      }
    >
      {icono}
      <span>{children}</span>
    </div>
  )
}
