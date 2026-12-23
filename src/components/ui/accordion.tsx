import type { ReactNode } from "react"
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"

import { cn } from "@/lib/utils"
import { CaretDownIcon, CaretUpIcon } from "@/components/ui/icons"

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn("flex w-full flex-col", className)}
      {...props}
    />
  )
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("not-last:border-b", className)}
      {...props}
    />
  )
}

function AccordionTrigger({
  className,
  children,
  accion,
  ...props
}: AccordionPrimitive.Trigger.Props & {
  /**
   * Acción de la cabecera, a la derecha y fuera del botón que pliega (p. ej. «Agregar planta física»,
   * CLAUDE.md §13): un botón no puede ir dentro de otro.
   */
  accion?: ReactNode
}) {
  return (
    <AccordionPrimitive.Header
      data-con-accion={accion ? "" : undefined}
      className="group/accordion-header flex flex-col bg-table-screen-title md:flex-row"
    >
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/accordion-trigger px-4 relative flex flex-1 items-start justify-between gap-6 rounded-none border border-transparent bg-table-screen-title py-4 aria-expanded:border-b-border text-left text-sm font-semibold transition-all outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-disabled:pointer-events-none aria-disabled:opacity-50 **:data-[slot=accordion-trigger-icon]:ml-auto **:data-[slot=accordion-trigger-icon]:size-3.5 **:data-[slot=accordion-trigger-icon]:self-center **:data-[slot=accordion-trigger-icon]:text-muted-foreground max-md:group-data-con-accion/accordion-header:pb-2 max-md:group-data-con-accion/accordion-header:aria-expanded:border-b-transparent",
          className,
        )}
        {...props}
      >
        {children}
        <CaretDownIcon
          data-slot="accordion-trigger-icon"
          className="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden"
        />
        <CaretUpIcon
          data-slot="accordion-trigger-icon"
          className="pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline"
        />
      </AccordionPrimitive.Trigger>
      {accion ? (
        // Misma línea inferior que el disparador cuando la sección está desplegada. En celular va debajo del título.
        <div className="flex items-center border-b border-transparent bg-table-screen-title px-4 pb-4 group-has-aria-expanded/accordion-header:border-b-border md:pb-0 md:pl-0">
          {accion}
        </div>
      ) : null}
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({ className, children, ...props }: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className="overflow-hidden px-4 text-sm data-open:animate-accordion-down data-closed:animate-accordion-up"
      {...props}
    >
      <div
        className={cn(
          "h-(--accordion-panel-height) pt-0 pb-4 data-ending-style:h-0 data-starting-style:h-0 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
          className,
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Panel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
