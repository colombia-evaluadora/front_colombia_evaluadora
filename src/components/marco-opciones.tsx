import type { ReactNode } from "react"

import { IconoAyuda } from "@/components/titulo-con-ayuda"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { LockIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useTruncated } from "@/hooks/use-truncated"
import { cn } from "@/lib/utils"

/** `contentClassName` para radios largos o con descripción: uno por línea, alineados a la izquierda. */
export const RADIOS_EN_COLUMNA =
  "flex-col items-start gap-y-3 [&_[data-slot=radio-group]]:flex-col [&_[data-slot=radio-group]]:items-start [&_[data-slot=radio-group]]:gap-y-3"

interface MarcoOpcionesProps {
  /** Base de los ids: el label queda en `${id}-label` y el grupo lo usa como nombre accesible. */
  id: string
  /** Pregunta del grupo, sobre la línea del recuadro. Sin label (un interruptor suelto) el recuadro va solo. */
  label?: ReactNode
  required?: boolean
  /** Texto del ⓘ junto al label (va después del `*`). */
  ayuda?: string
  error?: string
  /** Borde y label en rojo sin mensaje propio (el mensaje lo pone otro lugar, p. ej. «Ver pendientes»). */
  invalido?: boolean
  /** Ayuda bajo el recuadro; el error la reemplaza. */
  descripcion?: ReactNode
  className?: string
  /** Clases del recuadro (p. ej. `flex-col items-start` para casillas en columna). */
  contentClassName?: string
  /** Opciones deshabilitadas: recuadro gris sólido con borde discontinuo y radios atenuados. */
  disabled?: boolean
  /** Solo lectura: fondo gris como un input de solo lectura y el candado al final del recuadro (como Jornada). */
  soloLectura?: boolean
  children: ReactNode
}

/**
 * Recuadro de opciones de los formularios: radios, casillas o un interruptor dentro de un marco con el borde de
 * los inputs (40 px de alto mínimo) y el label flotante sobre la línea, como «Modo de la escala» del Planeador.
 * Así las opciones se alinean con los inputs y selects de la misma fila. El radio elegido va relleno en azul.
 */
export function MarcoOpciones({
  id,
  label,
  required,
  ayuda,
  error,
  descripcion,
  invalido,
  className,
  contentClassName,
  disabled,
  soloLectura,
  children,
}: MarcoOpcionesProps) {
  const labelId = `${id}-label`
  return (
    <Field
      orientation="vertical"
      variant="outlined"
      className={cn("gap-2", className)}
      role={label ? "group" : undefined}
      aria-labelledby={label ? labelId : undefined}
      data-invalid={Boolean(error) || invalido || undefined}
    >
      {label && <EtiquetaMarco id={labelId} label={label} required={required} ayuda={ayuda} />}
      <div
        className={cn(
          "flex min-h-10 flex-wrap items-center gap-x-6 gap-y-2 rounded-sm border border-input px-3 py-2 text-sm",
          "group-data-[invalid=true]/field:border-red",
          // Con todas sus opciones deshabilitadas, el recuadro se ve gris como un campo deshabilitado.
          "[&:has(:is([data-disabled],[aria-disabled=true])):not(:has(:is([role=radio],[role=checkbox],[role=switch]):not([data-disabled]):not([aria-disabled=true])))]:bg-muted-22",
          // Radio elegido relleno (como en el ejemplo del Planeador), solo dentro del recuadro.
          "[&_[data-slot=radio-group-item][data-checked]]:bg-primary",
          // El grupo de radios trae `grid w-full gap-3`: adentro del recuadro las opciones van en línea.
          "[&_[data-slot=radio-group]]:flex [&_[data-slot=radio-group]]:w-auto [&_[data-slot=radio-group]]:flex-wrap [&_[data-slot=radio-group]]:items-center [&_[data-slot=radio-group]]:gap-x-6 [&_[data-slot=radio-group]]:gap-y-2",
          label && "pt-2.5",
          // Deshabilitado bien distinto del activo (blanco, borde continuo): gris sólido, borde discontinuo, radios y
          // texto atenuados y sin cursor de acción.
          disabled &&
            "cursor-not-allowed border-dashed bg-muted text-muted-foreground [&_label]:cursor-not-allowed [&_[data-slot=radio-group-item]]:opacity-50",
          soloLectura &&
            "cursor-not-allowed bg-muted-22 text-muted-foreground [&_label]:cursor-not-allowed [&_[data-slot=radio-group-item]]:opacity-50",
          contentClassName,
        )}
        aria-disabled={disabled || soloLectura || undefined}
      >
        {children}
        {soloLectura && <LockIcon aria-label="Solo lectura" className="ml-auto size-4 shrink-0 text-muted-foreground" />}
      </div>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : descripcion ? (
        <FieldDescription>{descripcion}</FieldDescription>
      ) : null}
    </Field>
  )
}

/**
 * Label en UNA línea sobre el borde: si no cabe se corta con «…» (partido en dos líneas descuadraba el recuadro) y,
 * solo entonces, al pasar el mouse se ve completo. El `*` rojo queda siempre visible al final.
 */
function EtiquetaMarco({ id, label, required, ayuda }: { id: string; label: ReactNode; required?: boolean; ayuda?: string }) {
  const { ref, isTruncated } = useTruncated<HTMLSpanElement>()
  return (
    <Tooltip disabled={!isTruncated}>
      <TooltipTrigger
        data-slot="field-label"
        render={
          <FieldLabel
            id={id}
            className={cn("flex w-max max-w-[calc(100%-1.25rem)] gap-0", isTruncated && "pointer-events-auto cursor-help")}
          />
        }
      >
        <span ref={ref} className="truncate">
          {label}
        </span>
        {required ? (
          <span data-required-mark="" className="shrink-0">
            *
          </span>
        ) : null}
        {ayuda && (
          <span className="ml-1 inline-flex shrink-0">
            <IconoAyuda titulo={typeof label === "string" ? label : "este campo"} ayuda={ayuda} />
          </span>
        )}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
