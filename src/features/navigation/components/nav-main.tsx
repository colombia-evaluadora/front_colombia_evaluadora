import { useState } from "react"

import { Link, useLocation } from "@tanstack/react-router"
import { CaretRightIcon } from "@/components/ui/icons"

import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

import { useContadoresMenu, type ContadorMenu } from "@/features/navigation/api/query/use-contadores-menu"
import { useNavItemsQuery } from "@/features/navigation/api/query/use-nav-items-query"
import type { NavMaxLines, NavSubItem } from "@/features/navigation/api/types/nav-item"
import type { Icon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { isUnder, resolveNavPathname } from "@/features/navigation/lib/route-access"

/**
 * `maxLines` viene de la API (ver `NavMaxLines`): cuántas líneas se ven de la
 * etiqueta antes de cortarla con "…". El mapa es explícito porque Tailwind
 * necesita las clases literales en el código —un `line-clamp-${n}` armado en
 * runtime no se genera—.
 *
 * Sin valor se asume 1: la gran mayoría de los títulos caben en una línea, así
 * que solo los que necesitan más lo piden explícitamente desde la API. `0`
 * desactiva el corte y deja el título completo, ocupe las líneas que ocupe.
 */
const LINE_CLAMP: Record<NavMaxLines, string> = {
  0: "",
  1: "line-clamp-1",
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
}

/**
 * Botones principales del menú (con o sin submenú), activos o no: padding de
 * 10px, radio de 8px, títulos en peso medio e ícono de 20px. Hover de los no
 * seleccionados: texto e ícono `primary` sobre `primary-22`. La carpeta activa
 * conserva su propio hover (`hover:!bg-primary/90`, con `!`).
 *
 * `[&_svg:first-child]` y no `[&_svg]`: el caret del colapsable es el último
 * `svg` y debe quedar en 16px.
 */
const BOTON_PRINCIPAL = cn(
  "rounded-[8px] p-2.5 font-medium [&_svg:first-child]:size-5",
  "not-data-active:hover:bg-primary-22 not-data-active:hover:text-primary",
  "not-data-active:data-open:hover:bg-primary-22 not-data-active:data-open:hover:text-primary",
)

/**
 * Opción principal activa (con o sin submenú): fondo `primary`, texto invertido y sombra. Los `!` fuerzan las
 * variantes de hover/active del cva para que el fondo no salte a `sidebar-accent` al pasar el cursor.
 */
const PRINCIPAL_ACTIVO =
  "bg-primary text-primary-foreground font-medium shadow-md hover:!bg-primary/90 hover:!text-primary-foreground active:!bg-primary/80 active:!text-primary-foreground data-open:hover:!bg-primary/90 data-open:hover:!text-primary-foreground"

function lineClamp(maxLines: NavMaxLines = 1) {
  return LINE_CLAMP[maxLines]
}

/** Número junto al ítem, p. ej. «(4)»; el lector de pantalla oye qué cuenta. */
function Contador({ contador }: { contador?: ContadorMenu }) {
  if (!contador) return null
  return (
    <span className="ml-auto shrink-0 tabular-nums">
      <span aria-hidden="true">({contador.cantidad})</span>
      <span className="sr-only">, {contador.descripcion}</span>
    </span>
  )
}

export function NavMain() {
  const { data: items, isPending, isError, error, refetch } = useNavItemsQuery()
  const contadores = useContadoresMenu((items ?? []).flatMap((item) => [item.url, ...(item.items ?? []).map((sub) => sub.url)]))
  const ruta = useLocation().pathname
  // Primero el ítem cuya URL contiene la ruta tal cual (p. ej. el submódulo de Bitácora); solo si ninguno la
  // contiene se usa el alias, que la lleva al ítem dueño (p. ej. Registro de actividad).
  const coincideDirecto = (items ?? []).some(
    (item) => isUnder(ruta, item.url) || item.items?.some((sub) => isUnder(ruta, sub.url)),
  )
  const pathname = coincideDirecto ? ruta : resolveNavPathname(ruta)

  /**
   * Acordeón: un único grupo abierto a la vez. El estado vive aquí (no en cada
   * `NavCollapsibleItem`) para que abrir uno pueda cerrar los demás. Se siembra
   * con el grupo que contiene la ruta actual, y solo una vez que los items han
   * cargado — de ahí el `??` en lugar de un `useState` con initializer, que se
   * evaluaría cuando `items` aún es `undefined`.
   */
  const [openTitle, setOpenTitle] = useState<string | null | undefined>(undefined)
  const activeTitle =
    openTitle !== undefined
      ? openTitle
      : (items?.find(
          (item) =>
            isUnder(pathname, item.url) || item.items?.some((sub) => isUnder(pathname, sub.url)),
        )?.title ?? null)

  if (isPending) {
    return (
      <SidebarGroup>
        <SidebarMenu>
          {Array.from({ length: 3 }).map((_, i) => (
            <SidebarMenuItem key={i}>
              <SidebarMenuSkeleton showIcon />
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
    )
  }

  if (isError) {
    return (
      <SidebarGroup>
        <div className="px-2 py-1.5 text-sm text-muted-foreground group-data-[collapsible=icon]:hidden">
          {getErrorMessage(error)}{" "}
          <Button size="sm" variant="link" className="h-auto p-0" onClick={() => refetch()}>
            Reintentar
          </Button>
        </div>
      </SidebarGroup>
    )
  }

  return (
    <SidebarGroup>
      <SidebarMenu>
        {items?.map((item) => {
          const isActive = isUnder(pathname, item.url)

          // Opción principal sin submenú (Inicio, Comunicados territoriales…): se comporta como las demás
          // principales: activa en `primary` (no el gris genérico del menú) y, al elegirla, cierra el grupo que
          // estuviera abierto, como el acordeón de las carpetas.
          if (!item.items?.length) {
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(BOTON_PRINCIPAL, isActive && PRINCIPAL_ACTIVO)}
                  render={<Link to={item.url} onClick={() => setOpenTitle(null)} />}
                >
                  <item.icon />
                  <span className={lineClamp(item.maxLines)}>{item.title}</span>
                  <Contador contador={contadores[item.url]} />
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          }

          return (
            <NavCollapsibleItem
              key={item.title}
              title={item.title}
              icon={item.icon}
              items={item.items}
              maxLines={item.maxLines}
              isActive={isActive}
              pathname={pathname}
              contadores={contadores}
              open={activeTitle === item.title}
              onOpenChange={(open) => setOpenTitle(open ? item.title : null)}
            />
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

interface NavCollapsibleItemProps {
  title: string
  icon: Icon
  items: NavSubItem[]
  maxLines?: NavMaxLines
  isActive: boolean
  pathname: string
  contadores: Record<string, ContadorMenu>
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Controlado desde `NavMain` para el comportamiento de acordeón. Sigue siendo
 * su propio componente para mantener legible el `.map` de arriba.
 */
function NavCollapsibleItem({
  title,
  icon: Icon,
  items,
  maxLines,
  isActive,
  pathname,
  contadores,
  open,
  onOpenChange,
}: NavCollapsibleItemProps) {
  const hasActiveChild = items.some((sub) => isUnder(pathname, sub.url))

  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className="group/collapsible"
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger
        render={
          <SidebarMenuButton
            tooltip={title}
            /**
             * La carpeta se pinta con los colores primarios (fondo + texto
             * invertido) cuando ella misma es la ruta activa **o** alguno de
             * sus hijos lo es — así el padre comunica el contexto aunque el
             * sub-item activo cargue con su propio indicador (el punto •).
             *
             * Se aplica en ambos modos (expandido y colapsado a iconos)
             * porque la pista visual tiene que sobrevivir al colapso, donde
             * los sub-items desaparecen. Los `!` fuerzan las variantes de
             * hover/active del cva para que el fondo no salte a
             * `sidebar-accent` al pasar el cursor.
             */
            className={cn(BOTON_PRINCIPAL, (isActive || hasActiveChild) && PRINCIPAL_ACTIVO)}
          />
        }
      >
        <Icon />
        <span className={lineClamp(maxLines)}>{title}</span>
        <CaretRightIcon className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {items.map((sub) => (
            <SidebarMenuSubItem key={sub.url}>
              <SidebarMenuSubButton
                isActive={isUnder(pathname, sub.url)}
                // Submenú activo: además del color primario, peso medio.
                className="data-active:font-medium"
                render={<Link to={sub.url} />}
              >
                <span className={lineClamp(sub.maxLines)}>{sub.title}</span>
                <Contador contador={contadores[sub.url]} />
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}
