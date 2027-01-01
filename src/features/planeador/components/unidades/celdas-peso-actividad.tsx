import { useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useNotify } from "@/components/notice/notice-context"
import { Input } from "@/components/ui/input"
import { CheckIcon, SpinnerIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useUpdatePonderacionActividadUnidad } from "@/features/planeador/api/mutations/update-ponderacion-actividad-unidad"
import { useUpdatePuntajeActividadUnidad } from "@/features/planeador/api/mutations/update-puntaje-actividad-unidad"
import type { UnidadActividad } from "@/features/planeador/api/types/unidad-tematica"

/** Celda bloqueada por Regla 37: `<span>` enfocable (no botón deshabilitado) para que el tooltip con el motivo se vea. */
function ValorBloqueado({ valor, motivo }: { valor: ReactNode; motivo: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            aria-disabled="true"
            className="text-muted-foreground -mx-2 inline-flex cursor-not-allowed rounded px-2 py-1"
          />
        }
      >
        {valor}
      </TooltipTrigger>
      <TooltipContent>{motivo}</TooltipContent>
    </Tooltip>
  )
}

/** Celda "(%)" editable en línea; solo para cálculo "Ponderado". */
export function CeldaPonderacion({
  actividad,
  maxDisponible,
  soloLectura = false,
}: {
  /** Regla 28: pesos en recálculo; se ve el valor sin editarlo. */
  soloLectura?: boolean
  actividad: UnidadActividad
  /** Tope optimista (100 - resto de la unidad); el real lo topa el backend por (unidad, grupo), sso V223. */
  maxDisponible: number
}) {
  const [editando, setEditando] = useState(false)
  // Sin red no se cambian ponderaciones/puntajes (plan offline §7.5).
  const soloEnLinea = useOnlineOnly()
  const [valor, setValor] = useState(String(actividad.ponderacion))
  const [intentado, setIntentado] = useState(false)
  const { notify } = useNotify()
  const mutation = useUpdatePonderacionActividadUnidad({
    mutationConfig: {
      onSuccess: () => {
        notify("Ponderación actualizada.")
        setEditando(false)
      },
      // Motivo del backend (p. ej. Regla 37), no un genérico.
      onError: (error) =>
        notify(`No se pudo actualizar la ponderación. ${getErrorMessage(error)}`, { variant: "error" }),
    },
  })

  if (soloLectura) return <span>{actividad.ponderacion}</span>

  // Regla 18: un peso vacío (al volver de Promediar) se captura aunque haya resultados.
  if (actividad.motivoNoEditable && actividad.ponderacion > 0) {
    return <ValorBloqueado valor={actividad.ponderacion} motivo={actividad.motivoNoEditable} />
  }

  if (!editando) {
    return (
      <button
        type="button"
        className="hover:bg-muted-22 -mx-2 rounded px-2 py-1 text-left"
        onClick={() => {
          setValor(String(actividad.ponderacion))
          setIntentado(false)
          setEditando(true)
        }}
      >
        {actividad.ponderacion}
      </button>
    )
  }

  // Antes un valor vacío se ignoraba en silencio al guardar: ahora se marca en rojo con su motivo.
  const error =
    valor.trim() === ""
      ? "Ingresa la ponderación."
      : Number(valor) < 0 || Number(valor) > maxDisponible
        ? `Debe estar entre 0 y ${maxDisponible}%.`
        : null
  const invalido = intentado && error != null

  function guardar() {
    setIntentado(true)
    if (error) return
    mutation.mutate({ actividadId: actividad.actividadId, ponderacion: Number(valor) })
  }

  return (
    <div className="flex flex-col gap-0.5">
    <div className="flex items-center gap-1">
      <Input placeholder="Agregar"
        variant="outlined"
        type="number"
        min={0}
        max={maxDisponible}
        autoFocus
        value={valor}
        aria-invalid={invalido}
        aria-describedby={invalido ? `ponderacion-error-${actividad.actividadId}` : undefined}
        onChange={(e) => {
          const raw = e.target.value
          // `max` del input no bloquea el tecleo: se clampea a mano.
          setValor(raw === "" ? "" : String(Math.min(Number(raw) || 0, maxDisponible)))
          setIntentado(true)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !soloEnLinea.disabled) guardar()
          if (e.key === "Escape") setEditando(false)
        }}
        disabled={mutation.isPending}
        className="w-16"
      />
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              color="primary"
              size="icon-xs"
              disabled={mutation.isPending || soloEnLinea.disabled}
              onClick={guardar}
              aria-label="Guardar ponderación"
            />
          }
        >
          {mutation.isPending ? <SpinnerIcon className="animate-spin" /> : <CheckIcon />}
        </TooltipTrigger>
        <TooltipContent>Guardar ponderación</TooltipContent>
      </Tooltip>
    </div>
      {invalido && (
        <p id={`ponderacion-error-${actividad.actividadId}`} role="alert" className="text-red text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

/** Celda "Puntaje" para "Suma de puntos": sin tope, el backend deriva el %. */
export function CeldaPuntaje({ actividad, soloLectura = false }: { actividad: UnidadActividad; soloLectura?: boolean }) {
  const [editando, setEditando] = useState(false)
  // Sin red no se cambian ponderaciones/puntajes (plan offline §7.5).
  const soloEnLinea = useOnlineOnly()
  const [valor, setValor] = useState(String(actividad.notaMaxima ?? ""))
  const [intentado, setIntentado] = useState(false)
  const { notify } = useNotify()
  const mutation = useUpdatePuntajeActividadUnidad({
    mutationConfig: {
      onSuccess: () => {
        notify("Puntaje actualizado.")
        setEditando(false)
      },
      onError: (error) =>
        notify(`No se pudo actualizar el puntaje. ${getErrorMessage(error)}`, { variant: "error" }),
    },
  })

  if (soloLectura) return <span>{actividad.notaMaxima ?? "—"}</span>

  if (actividad.motivoNoEditable) {
    return <ValorBloqueado valor={actividad.notaMaxima ?? "—"} motivo={actividad.motivoNoEditable} />
  }

  if (!editando) {
    return (
      <button
        type="button"
        className="hover:bg-muted-22 -mx-2 rounded px-2 py-1 text-left"
        onClick={() => {
          setValor(String(actividad.notaMaxima ?? ""))
          setIntentado(false)
          setEditando(true)
        }}
      >
        {actividad.notaMaxima ?? "—"}
      </button>
    )
  }

  // Antes un valor vacío/negativo se ignoraba en silencio: ahora se marca en rojo con su motivo.
  const error = valor.trim() === "" ? "Ingresa el puntaje." : Number(valor) < 0 ? "Debe ser mayor o igual a 0." : null
  const invalido = intentado && error != null

  function guardar() {
    setIntentado(true)
    if (error) return
    mutation.mutate({ actividadId: actividad.actividadId, puntaje: Number(valor) })
  }

  return (
    <div className="flex flex-col gap-0.5">
    <div className="flex items-center gap-1">
      <Input placeholder="Agregar"
        variant="outlined"
        type="number"
        min={0}
        autoFocus
        value={valor}
        aria-invalid={invalido}
        aria-describedby={invalido ? `puntaje-error-${actividad.actividadId}` : undefined}
        onChange={(e) => {
          setValor(e.target.value)
          setIntentado(true)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !soloEnLinea.disabled) guardar()
          if (e.key === "Escape") setEditando(false)
        }}
        disabled={mutation.isPending}
        className="w-16"
      />
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              color="primary"
              size="icon-xs"
              disabled={mutation.isPending || soloEnLinea.disabled}
              onClick={guardar}
              aria-label="Guardar puntaje"
            />
          }
        >
          {mutation.isPending ? <SpinnerIcon className="animate-spin" /> : <CheckIcon />}
        </TooltipTrigger>
        <TooltipContent>Guardar puntaje</TooltipContent>
      </Tooltip>
    </div>
      {invalido && (
        <p id={`puntaje-error-${actividad.actividadId}`} role="alert" className="text-red text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

