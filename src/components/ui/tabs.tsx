import { useEffect, useRef, useState, type Ref } from "react"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"

import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

// Un solo diseño de pestañas para toda la app (el de asistencia): rótulos en
// mayúscula sobre una línea inferior, con la activa subrayada. Período
// académico conserva el suyo propio (ver scroll-tabs-list.tsx).

function Tabs({ className, orientation = "horizontal", ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn("group/tabs flex gap-2 data-horizontal:flex-col", className)}
      {...props}
    />
  )
}

/**
 * Pestañas horizontales que no caben (celular): la fila se desplaza con el dedo, sin barra, y en el
 * lado con pestañas ocultas aparece una flecha (como las del período académico). Al montar, la
 * pestaña activa se desplaza a la vista.
 */
function TabsList({ className, ref, children, ...props }: TabsPrimitive.List.Props) {
  const interno = useRef<HTMLDivElement | null>(null)
  const [desborde, setDesborde] = useState<"inicio" | "fin" | "ambos" | undefined>()

  useEffect(() => {
    const el = interno.current
    if (!el) return
    const actualizar = () => {
      const inicio = el.scrollLeft > 1
      const fin = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setDesborde(inicio && fin ? "ambos" : inicio ? "inicio" : fin ? "fin" : undefined)
    }
    // La activa a la vista (a mano: scrollIntoView movería la página en vertical). Se repite si un rótulo
    // cambia de ancho al cargar (p. ej. un contador) hasta que la persona mueva la fila.
    let tocada = false
    const marcarTocada = () => {
      tocada = true
    }
    const mostrarActiva = () => {
      const activa = el.querySelector<HTMLElement>("[data-slot=tabs-trigger][data-active]")
      if (tocada || !activa || el.scrollWidth <= el.clientWidth) return
      const sobra = activa.getBoundingClientRect().right - el.getBoundingClientRect().right + ANCHO_FLECHA
      if (sobra > 0) el.scrollLeft += sobra
    }
    const alCambiarTamano = () => {
      mostrarActiva()
      actualizar()
    }
    alCambiarTamano()
    el.addEventListener("scroll", actualizar, { passive: true })
    el.addEventListener("pointerdown", marcarTocada)
    el.addEventListener("wheel", marcarTocada, { passive: true })
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(alCambiarTamano)
    observer?.observe(el)
    for (const hijo of el.children) observer?.observe(hijo)
    return () => {
      el.removeEventListener("scroll", actualizar)
      el.removeEventListener("pointerdown", marcarTocada)
      el.removeEventListener("wheel", marcarTocada)
      observer?.disconnect()
    }
  }, [])

  const desplazar = (sentido: 1 | -1) => {
    const el = interno.current
    el?.scrollBy({ left: sentido * el.clientWidth * 0.6, behavior: "smooth" })
  }
  const hayInicio = desborde === "inicio" || desborde === "ambos"
  const hayFin = desborde === "fin" || desborde === "ambos"

  return (
    <TabsPrimitive.List
      ref={(el: HTMLDivElement | null) => {
        interno.current = el
        asignarRef(ref, el)
      }}
      data-slot="tabs-list"
      data-desborde={desborde}
      className={cn(
        "group/tabs-list inline-flex w-full items-center justify-start gap-1 border-b border-border bg-transparent p-1 text-muted-foreground group-data-horizontal/tabs:h-10 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col",
        "group-data-horizontal/tabs:overflow-x-auto group-data-horizontal/tabs:overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
      {...props}
    >
      {hayInicio ? <FlechaPestanas lado="inicio" onClick={() => desplazar(-1)} /> : null}
      {children}
      {hayFin ? <FlechaPestanas lado="fin" onClick={() => desplazar(1)} /> : null}
    </TabsPrimitive.List>
  )
}

const ANCHO_FLECHA = 40

// Pegada al borde visible de la fila (sticky) sin ocupar sitio (margen negativo = ancho + gap).
// Fuera del orden de tabulación: con el teclado las flechas ←/→ ya recorren las pestañas.
function FlechaPestanas({ lado, onClick }: { lado: "inicio" | "fin"; onClick: () => void }) {
  const Icono = lado === "inicio" ? CaretLeftIcon : CaretRightIcon
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      data-slot="tabs-flecha"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "sticky z-10 -my-1 flex w-9 shrink-0 self-stretch items-center bg-[var(--tabs-fondo,var(--color-background))] text-muted-foreground hover:text-foreground",
        lado === "inicio" ? "-left-1 -mr-10 justify-start" : "-right-1 -ml-10 justify-end",
      )}
    >
      <Icono className="size-5" />
    </button>
  )
}

function asignarRef<T>(ref: Ref<T> | undefined, valor: T | null) {
  if (typeof ref === "function") ref(valor)
  else if (ref) ref.current = valor
}

function TabsTrigger({ className, title, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      // Si el rótulo es texto plano, queda completo al pasar el mouse.
      title={title ?? (typeof props.children === "string" ? props.children : undefined)}
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-none items-center justify-center gap-2 border border-transparent px-3 py-1.5 text-sm font-normal whitespace-nowrap text-foreground/80 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start group-data-vertical/tabs:px-4 group-data-vertical/tabs:py-2 hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-active:font-semibold data-active:text-primary dark:text-muted-foreground dark:hover:text-foreground dark:data-active:text-primary [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        "after:absolute after:bg-primary after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-[3px] group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 data-active:after:opacity-100",
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
