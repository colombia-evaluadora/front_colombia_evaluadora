import type { ComponentProps, ReactNode } from "react"

import { BloqueBuscable } from "@/components/busqueda-detalle"
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { CaretDownIcon, CaretUpIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

/** Tarjeta de una sección de detalle (también la usa `MatriculaFormSection`). */
export const TARJETA_SECCION_DETALLE = "overflow-hidden rounded-lg border border-border bg-card"

// Caret a la izquierda y título 16 px en negrita, como el detalle de Funcionario y de Sede.
const TRIGGER_CLASS =
  "flex-row-reverse justify-end items-center gap-2 py-3 text-base **:data-[slot=accordion-trigger-icon]:ml-0 **:data-[slot=accordion-trigger-icon]:size-4"

function TituloSeccion({ titulo, extra }: { titulo: ReactNode; extra?: ReactNode }) {
  if (!extra) return titulo
  return (
    <span className="flex flex-wrap items-center gap-2">
      {titulo}
      {extra}
    </span>
  )
}

/**
 * Sección de acordeón de una pantalla de detalle (va dentro de `Accordion multiple`). Se oculta mientras se busca
 * si no le queda ningún dato; `contar` la suma a «N datos en M secciones».
 */
export function SeccionDetalle({
  value,
  titulo,
  extra,
  accion,
  contar = true,
  children,
}: {
  value: string
  titulo: ReactNode
  /** Badge o nota junto al título. */
  extra?: ReactNode
  /** Botón a la derecha de la cabecera. */
  accion?: ReactNode
  contar?: boolean
  children: ReactNode
}) {
  return (
    <BloqueBuscable contar={contar}>
      <AccordionItem value={value} className={TARJETA_SECCION_DETALLE}>
        <AccordionTrigger className={TRIGGER_CLASS} accion={accion}>
          <TituloSeccion titulo={titulo} extra={extra} />
        </AccordionTrigger>
        <AccordionContent className="pb-0">
          <div className="-mx-4 flex flex-col gap-4 rounded-b-lg bg-card p-4">{children}</div>
        </AccordionContent>
      </AccordionItem>
    </BloqueBuscable>
  )
}

/** Cabecera con el mismo aspecto que `SeccionDetalle` para secciones plegables que no usan `Accordion`. */
export function CabeceraSeccionDetalle({
  abierta,
  children,
  className,
  ...props
}: Omit<ComponentProps<"button">, "type"> & { abierta: boolean }) {
  const Caret = abierta ? CaretUpIcon : CaretDownIcon
  return (
    <button
      type="button"
      aria-expanded={abierta}
      className={cn(
        "flex w-full items-center gap-2 border border-transparent bg-table-screen-title px-4 py-3 text-left text-base font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-expanded:border-b-border",
        className,
      )}
      {...props}
    >
      <Caret aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      {children}
    </button>
  )
}
