import { useEffect, useRef, useState, type Ref } from "react"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"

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
 * Pestañas horizontales que no caben (celular): la fila se desplaza con el dedo, sin barra, y el borde
 * del lado que tiene pestañas ocultas se desvanece para que se note que hay más. Antes las que no
 * cabían quedaban fuera de la pantalla, sin forma de llegar a ellas.
 */
function TabsList({ className, ref, ...props }: TabsPrimitive.List.Props) {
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
    actualizar()
    el.addEventListener("scroll", actualizar, { passive: true })
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(actualizar)
    observer?.observe(el)
    return () => {
      el.removeEventListener("scroll", actualizar)
      observer?.disconnect()
    }
  }, [])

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
        "data-[desborde=fin]:[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] data-[desborde=inicio]:[mask-image:linear-gradient(to_left,black_calc(100%-2.5rem),transparent)] data-[desborde=ambos]:[mask-image:linear-gradient(to_right,transparent,black_2.5rem,black_calc(100%-2.5rem),transparent)]",
        className,
      )}
      {...props}
    />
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
