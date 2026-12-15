import { createContext, use, useState, type ComponentType, type ReactNode } from "react"

import { MatriculaSeccionEmbebidaContext } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { FormSectionHeading } from "@/components/form-section-heading"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { CaretDownIcon, InfoIcon, WarningIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { ESTADO_RESERVA_UI } from "@/features/coverage/inscripcion-reservas/api/ui-mappings"
import type { EstadoReserva } from "@/features/coverage/inscripcion-reservas/api/types/reserva-cupo"

// Piezas comunes del detalle, Asignar grupo y los modales de la reserva.

const TONOS = {
  success: "border-green-stroke bg-green-22 [&>svg]:text-green",
  warning: "border-orange-stroke bg-orange-22 [&>svg]:text-orange",
  info: "border-blue-stroke bg-blue-22 [&>svg]:text-blue",
} as const

const ICONO_TONO: Record<keyof typeof TONOS, ComponentType<{ className?: string }>> = {
  success: InfoIcon,
  warning: WarningIcon,
  info: InfoIcon,
}

/** Recuadro de aviso de los prototipos: informativo, advertencia o éxito. */
export function Aviso({
  tono,
  icon,
  children,
  className,
}: {
  tono: keyof typeof TONOS
  icon?: ComponentType<{ className?: string }>
  children: ReactNode
  className?: string
}) {
  const Icon = icon ?? ICONO_TONO[tono]
  return (
    <div
      className={cn("flex gap-2.5 rounded-md border px-3 py-2.5 text-sm", TONOS[tono], className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  )
}

export function EstadoReservaBadge({ estado }: { estado: EstadoReserva }) {
  const ui = ESTADO_RESERVA_UI[estado]
  return (
    <Badge variant="soft" color={ui.color} className="text-xs font-medium tracking-normal">
      {ui.label}
    </Badge>
  )
}

// Mismo look que las secciones de Período académico (`academic-period/.../form-section.tsx`).
// Las secciones abiertas por defecto llegan por contexto desde `Secciones`.
const AbiertasContext = createContext<{
  abiertas: string[]
  alternar: (value: string, open: boolean) => void
}>({
  abiertas: [],
  alternar: () => {},
})

/**
 * Sin `onAbiertasChange` cada sección maneja su estado; con él, el padre
 * controla cuáles están abiertas (p. ej. "Ver pendientes" abre una).
 */
export function Secciones({
  abiertas,
  onAbiertasChange,
  numeradas = false,
  children,
}: {
  abiertas: string[]
  onAbiertasChange?: (abiertas: string[]) => void
  /** Formularios de crear/editar: «1. …», «2. …» con un contador CSS (sigue corrido si se oculta una sección). */
  numeradas?: boolean
  children: ReactNode
}) {
  const [propias, setPropias] = useState(abiertas)
  const actuales = onAbiertasChange ? abiertas : propias
  const cambiar = onAbiertasChange ?? setPropias
  const alternar = (value: string, open: boolean) =>
    cambiar(open ? [...actuales, value] : actuales.filter((v) => v !== value))
  return (
    <AbiertasContext value={{ abiertas: actuales, alternar }}>
      <div className={cn("flex flex-col gap-4", numeradas && "[counter-reset:seccion-form] [&_[data-seccion-titulo]]:before:content-[counter(seccion-form)_'._']")}>
        {children}
      </div>
    </AbiertasContext>
  )
}

/** Marca de pendientes junto al título de una sección de formulario. */
export function MarcaPendientes({ pendientes }: { pendientes: number }) {
  return (
    <Badge
      variant="soft"
      color={pendientes ? "orange" : "success"}
      className="text-xs font-medium tracking-normal"
    >
      {pendientes ? `${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}` : "Completo"}
    </Badge>
  )
}

export function Seccion({
  value,
  titulo,
  extra,
  accion,
  children,
}: {
  value: string
  titulo: string
  /** Badge junto al título (p. ej. el estado del traslado). */
  extra?: ReactNode
  /** Botón a la derecha de la cabecera (p. ej. «Agregar cupo»), como `SeccionPlegable` de Gestión estudiantil. */
  accion?: ReactNode
  children: ReactNode
}) {
  const { abiertas, alternar } = use(AbiertasContext)
  const trigger = (
    <CollapsibleTrigger
      className={cn(
        "flex items-center gap-2 text-left text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        accion ? "min-w-0 flex-1 py-1" : "w-full bg-table-screen-title px-4 py-3",
      )}
    >
      <CaretDownIcon className="size-5 shrink-0 -rotate-90 text-muted-foreground transition-transform group-data-[open]/section:rotate-0 motion-reduce:transition-none" />
      <span className="flex items-center gap-3">
        <span data-seccion-titulo="">{titulo}</span>
        {extra}
      </span>
    </CollapsibleTrigger>
  )
  return (
    <Collapsible
      id={`seccion-${value}`}
      open={abiertas.includes(value)}
      onOpenChange={(open) => alternar(value, open)}
      className="group/section overflow-hidden rounded-lg border border-border bg-background [counter-increment:seccion-form]"
    >
      {accion ? (
        <div className="flex items-center gap-2 bg-table-screen-title px-4 py-2">
          {trigger}
          {accion}
        </div>
      ) : (
        trigger
      )}
      <CollapsibleContent keepMounted className="border-t border-border px-4 py-5 data-[closed]:hidden">
        {/* La tabla va dentro del relleno; su recuadro ya lo pone `Table` (otro borde aquí la dejaba con doble línea). */}
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

/** Rejilla de 3 columnas (1 en móvil) de los formularios de los prototipos. */
export function Rejilla({ children, columnas = 3 }: { children: ReactNode; columnas?: 2 | 3 }) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-x-4 gap-y-5",
        columnas === 3 ? "md:grid-cols-3" : "md:grid-cols-2",
      )}
    >
      {children}
    </div>
  )
}

/** Campo de solo lectura con la etiqueta flotante del resto de formularios. */
export function CampoLectura({
  id,
  label,
  value,
  required,
  description,
}: {
  id: string
  label: string
  value: ReactNode
  required?: boolean
  description?: string
}) {
  return (
    <Field variant="outlined" className="gap-1.5">
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span className="text-red">*</span>}
      </FieldLabel>
      <Input placeholder="Agregar"
        id={id}
        size="sm"
        readOnly
        disabled
        value={value == null || value === "" ? "—" : String(value)}
      />
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </Field>
  )
}
/**
 * Las secciones de la matrícula traen su propio acordeón numerado; dentro de este acordeón se dibujan solo sus
 * campos (`MatriculaSeccionEmbebidaContext`): nunca un acordeón dentro de otro.
 */
export function SeccionMatricula({
  value,
  titulo,
  extra,
  children,
}: {
  value: string
  titulo: string
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <Seccion value={value} titulo={titulo} extra={extra}>
      <MatriculaSeccionEmbebidaContext value={true}>{children}</MatriculaSeccionEmbebidaContext>
    </Seccion>
  )
}

/** Sección de formulario sin plegar: la card con título de Matrícula (`MatriculaFormSection`). */
export function SeccionFija({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card className="rounded-md border border-border py-5">
      <CardContent className="grid gap-5">
        <FormSectionHeading>{titulo}</FormSectionHeading>
        {children}
      </CardContent>
    </Card>
  )
}
