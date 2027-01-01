import { useEffect, useRef, useState, type ReactNode } from "react"

import { NoticeOutlet } from "@/components/notice/notice-context"
import { ArrowLeftIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * Andamiaje de las pantallas de listado: encabezado pegajoso (título + barra de
 * herramientas) y cuerpo con la tabla y su paginación.
 *
 * Son piezas que se COMPONEN por anidamiento, no un componente con props
 * `title`/`toolbar`/`actions`: las pantallas que se salen del molde (las de
 * auditoría llevan pestañas, roles y menús pone un selector en la barra en vez
 * de un buscador) se resuelven agregando o quitando piezas, sin banderas.
 *
 * No usa `Card`: la card es una superficie genérica y acá la estructura tiene
 * significado —encabezado de la página, título de la página, contenido—, así
 * que se marca con `<header>`, `<h1>` y `<section>`. Los estilos de superficie
 * (fondo, radio, anillo) van sueltos, copiados de `Card`.
 *
 * El `<main>` lo pone `SidebarInset` en `ProtectedLayout`, así que el `<h1>`
 * de cada pantalla ya cuelga de él; no hay que anidar otro.
 *
 * @example
 *   <TableScreen>
 *     <TableScreenHeader>
 *       <TableScreenTitle>Establecimiento educativo</TableScreenTitle>
 *       <TableScreenToolbar>
 *         <SearchEstablishments … />
 *         <TableScreenActions>{action}</TableScreenActions>
 *       </TableScreenToolbar>
 *     </TableScreenHeader>
 *     <TableScreenBody>
 *       <DataTable … />
 *       <Pagination … />
 *     </TableScreenBody>
 *   </TableScreen>
 */
function TableScreen({ children, className }: { children: ReactNode; className?: string }) {
  // `--screen-spacing` es el equivalente al `--card-spacing` de `Card`: lo
  // declara el contenedor y lo consumen las piezas para que el padding
  // horizontal sea el mismo en encabezado, pestañas y cuerpo.
  //
  // `flex-1 flex-col` replica el contenedor del layout para que el cuerpo
  // pueda estirarse (`grow`) hasta el borde inferior con tablas cortas.
  return (
    <section
      className={cn("flex min-w-0 flex-1 flex-col [--screen-spacing:--spacing(4)]", className)}
    >
      {children}
    </section>
  )
}

/**
 * Encabezado de la pantalla. Queda pegado bajo el header de la app (`top-14`
 * = su alto): el `bg-sidebar` opaco tapa lo que scrollea por debajo.
 *
 * Es su PROPIA superficie, separada del cuerpo —tiene que serlo: el `sticky`
 * vive acá y el cuerpo scrollea por debajo—. Por eso el contorno se pinta con
 * `border` y no con `ring`: el borde se puede quitar de un solo lado
 * (`border-b-0`) y así el encuentro con el cuerpo no muestra las dos líneas de
 * 1px, una de cada superficie, que se veían como una costura en el medio.
 */
/** Si el encabezado ya está pegado arriba (el contenido pasa por debajo): su borde superior llega a la barra de la app. */
function useEncabezadoFijo() {
  const ref = useRef<HTMLElement>(null)
  const [fijo, setFijo] = useState(false)
  // Con muchos filtros (celular) taparía la lista: por encima de media pantalla se desplaza con el contenido.
  const [muyAlto, setMuyAlto] = useState(false)
  useEffect(() => {
    const medir = () => {
      const el = ref.current
      if (el) setMuyAlto(el.offsetHeight > window.innerHeight / 2)
      // 56 px = la barra superior de la app (`top-14`); +1 por redondeos del navegador.
      if (el) setFijo(el.getBoundingClientRect().top <= 57 && (document.scrollingElement?.scrollTop ?? 0) + (el.parentElement?.scrollTop ?? 0) > 0)
    }
    medir()
    // El alto del encabezado queda en `--alto-encabezado-pantalla` para lo que se fije debajo (columna de Avisos del Inicio).
    const el = ref.current
    const pantalla = el?.parentElement
    const alto = new ResizeObserver(() => {
      pantalla?.style.setProperty("--alto-encabezado-pantalla", `${el?.offsetHeight ?? 0}px`)
      medir()
    })
    if (el) alto.observe(el)
    // En captura: el desplazamiento puede ser de la ventana o de un contenedor propio.
    document.addEventListener("scroll", medir, { capture: true, passive: true })
    window.addEventListener("resize", medir)
    return () => {
      alto.disconnect()
      pantalla?.style.removeProperty("--alto-encabezado-pantalla")
      document.removeEventListener("scroll", medir, { capture: true })
      window.removeEventListener("resize", medir)
    }
  }, [])
  return { ref, fijo, muyAlto }
}

function TableScreenHeader({ children, className }: { children: ReactNode; className?: string }) {
  const { ref, fijo, muyAlto } = useEncabezadoFijo()
  return (
    <header
      ref={ref}
      data-slot="table-screen-header"
      data-fijo={(fijo && !muyAlto) || undefined}
      className={cn(
        // Pegado arriba, una sombra suave bajo el encabezado separa lo que pasa por debajo.
        "sticky top-14 z-20 bg-sidebar transition-shadow data-fijo:shadow-[0_8px_12px_-8px_rgb(0_0_0/0.25)]",
        muyAlto && "static",
        className,
      )}
    >
      {/* Sin barra de herramientas el encabezado es solo el título, que ya
          cierra con su propio `border-b`: ahí el `hr` daba línea doble, así que
          se esconde cuando no hay `TableScreenToolbar` dentro. */}
      <div className="overflow-hidden rounded-t-lg border border-b-0 border-border bg-card text-sm text-card-foreground not-has-[[data-slot=table-screen-toolbar]]:[&>hr]:hidden">
        {children}
        {/* Cierre del encabezado. Va acá dentro —y no como borde del cuerpo—
            para que viaje con el `sticky`: la línea se queda arriba mientras el
            contenido pasa por debajo. El `mx` es el mismo `--screen-spacing`
            que el padding de las piezas, así que arranca y termina donde el
            texto, no de borde a borde. */}
        <hr className="mx-(--screen-spacing) border-border" />
      </div>
    </header>
  )
}

/**
 * Título de la pantalla. Es el `<h1>` del documento: uno solo por página.
 *
 * `description` es la bajada opcional: una línea que explica de qué va la
 * pantalla, para las que no se entienden solas con el título (roles y menús).
 * Los listados que sí se explican con el título la omiten.
 *
 * `action` es para lo que acompaña al título en su misma línea (ej. el "Volver"
 * de las operaciones de auditoría). Las acciones sobre la tabla —agregar,
 * exportar— no van acá sino en `TableScreenActions`, junto al buscador.
 *
 * `ruta` es la miga de las pantallas que cuelgan de otra (formularios, detalles): el nivel o los niveles
 * anteriores, sin el «›» final (lo pone el componente). Con `onVolver`, la miga ES el regreso: «← Actividades» es un
 * enlace que vuelve a esa pantalla (regla de UI: no hay botón «Volver» suelto bajo el título). Va en texto pequeño gris y el título en negrita,
 * en la misma línea si cabe; si el título es largo, la ruta queda arriba (diseño de Figma, nov-2026). La
 * etiqueta de estado va en `children`, junto al título.
 */
function TableScreenTitle({
  children,
  ruta,
  onVolver,
  description,
  action,
  className,
}: {
  children: ReactNode
  ruta?: ReactNode
  /** Vuelve a la pantalla de `ruta`: la miga se muestra como enlace «← ruta». */
  onVolver?: () => void
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        // En celular el título va en su propia línea y las acciones debajo, para no partirlo.
        "flex flex-col items-start gap-3 border-b border-border bg-table-screen-title px-(--screen-spacing) py-4 md:flex-row md:items-center md:justify-between md:gap-4",
        className,
      )}
    >
      {/* `min-w-0` para que el título/bajada largos corten contra `action`
          en vez de empujarla fuera de la fila. `truncate`: un rótulo
          dinámico largo (p. ej. un "instrumento" sin espacios) se recorta
          con "…" en vez de desbordar la fila. */}
      <div className="min-w-0">
        {ruta ? (
          // Ruta y título en un solo `flex-wrap`: si no caben juntos, el título baja y la ruta queda arriba.
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {/* La miga y su «›» en una fila propia centrada con el título (con baseline, el ícono del enlace
                bajaba el «›»). */}
            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              {onVolver ? (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={onVolver}
                        className="inline-flex items-center gap-1 rounded-sm underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
                      />
                    }
                  >
                    <ArrowLeftIcon className="size-4" aria-hidden="true" />
                    {ruta}
                  </TooltipTrigger>
                  <TooltipContent>Volver a {ruta}</TooltipContent>
                </Tooltip>
              ) : (
                ruta
              )}
              <span aria-hidden="true">›</span>
            </span>
            <h1 className="font-heading min-w-0 text-lg font-bold [overflow-wrap:anywhere]">{children}</h1>
          </div>
        ) : (
          <h1 className="font-heading min-w-0 text-lg font-bold [overflow-wrap:anywhere] md:truncate">{children}</h1>
        )}
        {/* Texto: una línea truncada. Un nodo (p. ej. el botón «Volver a …», de 40px)
            va sin truncar: el overflow oculto del texto lo recortaba por arriba y abajo. */}
        {typeof description === "string" ? (
          <p className="mt-1 truncate text-sm text-muted-foreground">{description}</p>
        ) : description ? (
          <div className="mt-1 text-sm text-muted-foreground">{description}</div>
        ) : null}
      </div>
      {action}
    </div>
  )
}

/**
 * Franja de pestañas entre el título y la barra de herramientas (las vistas de
 * auditoría). El contenido esperado es un `<nav>` con los enlaces.
 */
function TableScreenTabs({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("border-b border-border px-(--screen-spacing) pt-4 [--tabs-fondo:var(--color-card)]", className)}>
      {children}
    </div>
  )
}

/**
 * Barra de herramientas: buscador a la izquierda, acciones a la derecha.
 *
 * `items-end` porque el buscador es más alto que los botones (lleva etiqueta
 * flotante) y todos tienen que compartir la línea base de abajo.
 *
 * Debajo va el `NoticeOutlet` de la pantalla: los avisos (errores de una
 * mutación, confirmaciones) salen siempre acá, entre la barra y la tabla.
 */
function TableScreenToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    // El `data-slot` es lo que mira el encabezado para decidir si dibuja su
    // línea de cierre; sin barra, el borde del título ya cierra.
    <div data-slot="table-screen-toolbar" className={cn("px-(--screen-spacing) py-4", className)}>
      {/* El buscador (primer hijo) no baja de 18rem: si no caben él y las acciones, las acciones bajan a la línea
          siguiente en vez de aplastarlo. */}
      <div className="flex flex-wrap items-end justify-between gap-4 [&>:first-child]:min-w-[min(100%,18rem)]">{children}</div>
      <NoticeOutlet className="mt-3" prioritario />
    </div>
  )
}

/**
 * Bloque de acciones de la barra de herramientas (agregar, exportar, ...). Si no caben en una línea
 * (celular), los botones bajan a la siguiente alineados a la derecha, con el primario al final: antes la
 * fila no se partía y el primario quedaba cortado fuera de la pantalla.
 */
function TableScreenActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("ml-auto flex max-w-full flex-wrap items-center justify-end gap-2 max-md:ml-0 max-md:justify-start", className)}>{children}</div>
}

/**
 * Barra de acciones pegada al borde inferior. Espejo de `TableScreenHeader`:
 * el `sticky` lo lleva un contenedor con `bg-sidebar` opaco —que tapa lo que
 * scrollea por debajo— y adentro va la superficie, para que la barra quede
 * DENTRO de la página y no como una franja suelta de borde a borde.
 *
 * La usan las pantallas de formulario (agregar/editar), donde el guardar tiene
 * que estar siempre a la vista; los listados no la montan. Cuando está, el
 * cuerpo pierde su radio inferior: `<TableScreenBody className="rounded-b-none">`.
 */
function TableScreenFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <footer className={cn("sticky bottom-0 z-30 bg-sidebar", className)}>
      {/* Una sola línea arriba: la del propio contorno, que acá hace de
          separador con el cuerpo (por eso el cuerpo se monta con `border-b-0`
          cuando hay footer). */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-b-lg border border-border bg-background px-(--screen-spacing) py-4 text-sm text-card-foreground">
        {children}
      </div>
    </footer>
  )
}

/**
 * Cuerpo: la tabla y su paginación. `overflow-visible` para no romper el
 * sticky del encabezado; sin borde arriba porque lo pone el encabezado, y sin
 * radio superior para pegarse a su base plana.
 *
 * Cuando debajo va un `TableScreenFooter`, también pierde el de abajo:
 * `<TableScreenBody className="rounded-b-none border-b-0">`.
 */
function TableScreenBody({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode
  className?: string
  /** Clases del contenedor interno (el del padding), p. ej. para encadenar `flex-1 min-h-0` hasta el contenido. */
  contentClassName?: string
}) {
  return (
    <div
      className={cn(
        "grow overflow-visible rounded-b-lg border border-t-0 border-border bg-card py-4 text-sm text-card-foreground",
        className,
      )}
    >
      <div className={cn("px-(--screen-spacing)", contentClassName)}>{children}</div>
    </div>
  )
}

export {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenFooter,
  TableScreenHeader,
  TableScreenTabs,
  TableScreenTitle,
  TableScreenToolbar,
}
