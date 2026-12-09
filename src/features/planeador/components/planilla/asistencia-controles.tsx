import { useId, useState } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  RemoveCircleOutlineIcon,
  SpinnerIcon,
  WarningCircleIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"
import { type AsistenciaActividadInput } from "@/features/planeador/api/mutations/use-asistencia-actividad"
import { useEstadoResultadoMutation } from "@/features/planeador/api/mutations/use-estado-resultado"
import type { EstadoAsistencia } from "@/features/planeador/api/types/calificacion"
import { DialogCorregirResultado } from "@/features/planeador/components/planilla/dialog-corregir-resultado"

/** Regla 62: el estudiante asistió pero no presentó evidencia. Exige que no
 *  haya nota; desmarcarlo lo deja Pendiente. */
export function NoPresentoCheckbox({
  actividadId,
  pkTactividadEstudiante,
  checked,
  motivoDeshabilitado,
  periodoCerrado = false,
}: {
  actividadId: number
  pkTactividadEstudiante: number
  checked: boolean
  motivoDeshabilitado: string | null
  /** Periodo No calificable: el cambio pide motivo y queda en aprobación. */
  periodoCerrado?: boolean
}) {
  const id = useId()
  const [pendiente, setPendiente] = useState<"NO_PRESENTO" | "PENDIENTE" | null>(null)
  const { notify } = useNotify()
  const mutation = useEstadoResultadoMutation({
    mutationConfig: {
      onSuccess: (result, input) => {
        setPendiente(null)
        notify(
          result.queued
            ? QUEUED_MESSAGE
            : periodoCerrado
              ? "Corrección enviada a aprobación del Supervisor de sede."
              : input.estado === "NO_PRESENTO"
                ? "Marcado como No presentó."
                : "Queda pendiente de calificar.",
        )
      },
      onError: (error) => {
        setPendiente(null)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })
  // Marcado se puede quitar siempre; sin marcar aplica el motivo. Sin red se encola (Fase 2).
  const soloEnLinea = useOfflineWritable()
  const disabled = soloEnLinea.disabled || (!checked && motivoDeshabilitado != null)

  const cambiar = (estado: "NO_PRESENTO" | "PENDIENTE", motivo?: string) =>
    mutation.mutate({ actividadId, pkTactividadEstudiante, estado, motivo })

  return (
    <>
    <label
      htmlFor={id}
      title={disabled ? (soloEnLinea.tooltip ?? motivoDeshabilitado ?? undefined) : undefined}
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs",
        disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer",
      )}
    >
      {mutation.isPending ? (
        <SpinnerIcon className="size-4 animate-spin" />
      ) : (
        <Checkbox
          id={id}
          checked={checked}
          disabled={disabled}
          onCheckedChange={(next) => {
            const estado = next === true ? "NO_PRESENTO" : "PENDIENTE"
            if (periodoCerrado) setPendiente(estado)
            else cambiar(estado)
          }}
        />
      )}
      No presentó
    </label>
    <DialogCorregirResultado
      open={pendiente != null}
      enviando={mutation.isPending}
      descripcion={
        <p>
          El periodo ya está No calificable. El cambio del estado del resultado a «
          {pendiente === "NO_PRESENTO" ? "No presentó" : "Sin estado"}» necesita la aprobación del Supervisor de sede.
          Mientras tanto, sigue vigente el valor anterior.
        </p>
      }
      onEnviar={(motivo) => pendiente && cambiar(pendiente, motivo)}
      onCancelar={() => setPendiente(null)}
    />
    </>
  )
}

const ESTADO_A_TIPO: Partial<Record<EstadoAsistencia, AsistenciaActividadInput["tipo"]>> = {
  asistio: 1,
  "llego-tarde": 5,
  "no-asistio": 2,
}

export function AsistenciaSelect({
  estado,
  justificada,
  onChange,
  guardando,
  actividadSinComenzar,
  congelada,
}: {
  estado: EstadoAsistencia
  /** Regla 73: solo aplica para "no-asistio" -- viene de la excusa cargada
   *  en Asistencia, acá solo se muestra. */
  justificada?: boolean
  onChange?: (tipo: AsistenciaActividadInput["tipo"]) => void
  guardando?: boolean
  actividadSinComenzar?: boolean
  /** Ya hay resultado: la asistencia de la actividad no se puede cambiar. */
  congelada?: boolean
}) {
  const id = useId()
  const campo = (
    <Field variant="outlined" className="min-w-0 flex-1">
      <FieldLabel htmlFor={id}>Asistencia</FieldLabel>
      <Select
        items={ASISTENCIA_ITEMS}
        value={estado}
        onValueChange={(next) => {
          const tipo = next ? ESTADO_A_TIPO[next as EstadoAsistencia] : undefined
          if (tipo != null) onChange?.(tipo)
        }}
        disabled={!onChange || guardando}
      >
        <SelectTrigger id={id} className="min-w-0">
          <SelectValue>
            {(value) => {
              const opt = ASISTENCIA_OPTIONS.find((o) => o.value === value)
              if (!opt) return null
              const label =
                estado === "no-asistio" && justificada != null
                  ? `${opt.label} — ${justificada ? "Justificada" : "No justificada"}`
                  : opt.label
              return (
                <span className="flex min-w-0 items-center gap-2" title={label}>
                  {guardando ? (
                    <SpinnerIcon className="size-4 shrink-0 animate-spin text-primary" />
                  ) : (
                    <opt.Icon className={cn("size-4 shrink-0", opt.iconClass)} />
                  )}
                  <span className={cn("truncate", guardando && "text-muted-foreground")}>
                    {guardando ? "Guardando…" : label}
                  </span>
                </span>
              )
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {ASISTENCIA_OPTIONS.filter((opt) => opt.value !== "sin-registrar").map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              <span className="flex items-center gap-2">
                <opt.Icon className={cn("size-4", opt.iconClass)} />
                {opt.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )

  const motivo = actividadSinComenzar
    ? "Esta actividad todavía no comienza: no se puede tomar asistencia."
    : congelada
      ? "Ya tiene resultado: su asistencia en la actividad no se puede cambiar."
      : null
  if (!motivo) return campo

  return (
    <Tooltip>
      {/* Mismo ancho que el select editable (flex-1). */}
      <TooltipTrigger render={<span className="flex min-w-0 flex-1" />}>{campo}</TooltipTrigger>
      <TooltipContent>{motivo}</TooltipContent>
    </Tooltip>
  )
}

const ASISTENCIA_OPTIONS = [
  {
    value: "asistio",
    label: "Asistió",
    Icon: CheckCircleIcon,
    iconClass: "text-green",
  },
  {
    value: "llego-tarde",
    label: "Llegó tarde",
    Icon: ClockIcon,
    iconClass: "text-amber",
  },
  {
    value: "no-asistio",
    label: "No asistió",
    Icon: WarningCircleIcon,
    iconClass: "text-red",
  },
  {
    value: "sin-registrar",
    label: "Sin registrar",
    Icon: RemoveCircleOutlineIcon,
    iconClass: "text-muted-foreground",
  },
] as const

const ASISTENCIA_ITEMS = toSelectItemsMap(ASISTENCIA_OPTIONS.map((o) => ({ value: o.value, label: o.label })))

/** Abre la excusa (archivo de soporte) cargada en el módulo de Asistencia. */
function VerExcusaButton({ fkSoporteArchivo }: { fkSoporteArchivo: number }) {
  const { data: url, isPending } = useArchivoViewUrl(fkSoporteArchivo)

  return (
    <button
      type="button"
      aria-label="Ver excusa"
      title="Ver excusa"
      disabled={!url || isPending}
      className="text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
    >
      <EyeIcon className="size-3.5 shrink-0" />
    </button>
  )
}

/**
 * Excusa de una inasistencia/tardanza (Regla 73): SOLO LECTURA. La Excusa se
 * adjunta en el módulo de Asistencia (manual/calendario) -- Planeador
 * únicamente refleja ese soporte ya cargado; no ofrece adjuntar, cambiar ni
 * quitar desde acá, para no duplicar el punto de captura que exige el
 * requerimiento.
 */
export function ExcusaField({
  adjuntos,
  fkSoporteArchivo,
}: {
  adjuntos: number
  fkSoporteArchivo?: number | null
}) {
  if (adjuntos <= 0 || fkSoporteArchivo == null) return null
  return (
    <div className="flex shrink-0 items-center">
      <VerExcusaButton fkSoporteArchivo={fkSoporteArchivo} />
    </div>
  )
}
