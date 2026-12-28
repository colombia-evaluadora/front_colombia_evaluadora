import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react"

import { SearchQueryBar } from "@/components/search/search-query-bar"
import { cn } from "@/lib/utils"

/**
 * Buscador de los «Ver detalle» largos (CLAUDE.md §13): filtra los datos de las fichas por etiqueta o valor,
 * resalta lo encontrado y oculta los bloques que se quedan sin datos. Sin texto, el detalle se ve igual.
 *
 * Piezas:
 * - `DetalleConBusqueda`: la línea del buscador (a la izquierda) con las acciones (a la derecha), el contador
 *   debajo y el aviso de «sin coincidencias». Envuelve el contenido del detalle.
 * - `FichaDatos` lee la búsqueda sola (filtra y resalta sus pares); los pares visibles llevan `data-par-ficha`.
 * - `BloqueBuscable`: título + ficha (o cualquier grupo de fichas) que se oculta si no le queda ningún par.
 *   Con `contar`, cuenta como «sección» en el contador.
 */
export const BusquedaDetalleContext = createContext("")

const ALTO_HEADER_APP = 56

/** Alto del header de la app más el título de la pantalla (también pegajoso): ahí se pega el buscador. */
function useTopBajoEncabezado() {
  const [top, setTop] = useState(ALTO_HEADER_APP)
  useEffect(() => {
    const encabezado = document.querySelector("[data-slot=table-screen-header]")
    if (!encabezado) return
    const medir = () => setTop(ALTO_HEADER_APP + encabezado.getBoundingClientRect().height)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(encabezado)
    return () => observador.disconnect()
  }, [])
  return top
}

/** Si la barra ya quedó pegada (el contenido pasa por debajo): ahí lleva sombra de división. */
function usePegada(barra: RefObject<HTMLElement | null>, top: number) {
  const [pegada, setPegada] = useState(false)
  useEffect(() => {
    const revisar = () => setPegada(!!barra.current && window.scrollY > 0 && barra.current.getBoundingClientRect().top <= top + 1)
    revisar()
    window.addEventListener("scroll", revisar, { passive: true })
    window.addEventListener("resize", revisar)
    return () => {
      window.removeEventListener("scroll", revisar)
      window.removeEventListener("resize", revisar)
    }
  }, [barra, top])
  return pegada
}

export const useBusquedaDetalle = () => useContext(BusquedaDetalleContext)

/**
 * La búsqueda coincide con el título del bloque que contiene a este dato («acudiente» en «Información del
 * acudiente»): el bloque se muestra entero, y sus datos cuentan como coincidencias aunque no tengan el texto.
 */
export const CoincideTodoContext = createContext(false)

/** Minúsculas y sin tildes, para que «matricula» encuentre «Matrícula». */
export const normalizarBusqueda = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()

/** ¿El texto contiene la búsqueda? Sin búsqueda, siempre. */
export const coincideBusqueda = (texto: string, busqueda: string) => {
  const q = normalizarBusqueda(busqueda)
  return !q || normalizarBusqueda(texto).includes(q)
}

/** Resalta las apariciones de la búsqueda en un texto (en un solo span: las celdas de la ficha son flex). */
export function Resaltado({ texto, busqueda }: { texto: string; busqueda: string }) {
  const q = normalizarBusqueda(busqueda)
  if (!q) return <>{texto}</>
  const base = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  // NFD solo separa las tildes: si la longitud cambia, el texto tiene algo raro y se muestra sin resaltar.
  if (base.length !== texto.length) return <>{texto}</>
  const partes: ReactNode[] = []
  let desde = 0
  for (let i = base.indexOf(q); i !== -1; i = base.indexOf(q, i + q.length)) {
    if (i > desde) partes.push(texto.slice(desde, i))
    partes.push(
      <mark key={i} className="rounded-xs bg-yellow-22 px-0.5 text-foreground ring-1 ring-yellow-stroke">
        {texto.slice(i, i + q.length)}
      </mark>,
    )
    desde = i + q.length
  }
  partes.push(texto.slice(desde))
  return <span>{partes}</span>
}

/**
 * Bloque de un detalle (título + ficha, un acordeón…): mientras se busca, se oculta si no contiene ningún dato
 * que coincida. `contar` lo suma a «N datos en M secciones» (solo en los bloques más internos).
 */
export function BloqueBuscable({
  children,
  className,
  contar = false,
}: {
  children: ReactNode
  className?: string
  contar?: boolean
}) {
  const busqueda = useBusquedaDetalle()
  const buscando = normalizarBusqueda(busqueda) !== ""
  const ref = useRef<HTMLDivElement>(null)
  const [vacio, setVacio] = useState(false)
  useLayoutEffect(() => {
    setVacio(buscando && !ref.current?.querySelector("[data-par-ficha]"))
  }, [buscando, busqueda, children])
  return (
    <div ref={ref} className={className} hidden={vacio} data-seccion-detalle={contar ? "" : undefined}>
      {children}
    </div>
  )
}

/**
 * Detalle largo con buscador. El buscador va a la izquierda y `acciones` a la derecha, en la misma línea y
 * alineados abajo (regla de las pantallas de lista); el contador va debajo del buscador.
 */
export function DetalleConBusqueda({
  acciones,
  children,
  className,
  etiqueta = "Buscar un dato o valor",
  onBuscandoChange,
}: {
  acciones?: ReactNode
  children: ReactNode
  className?: string
  etiqueta?: string
  /** Avisa si hay texto: la página abre sus acordeones mientras se busca (los cerrados no muestran datos). */
  onBuscandoChange?: (buscando: boolean) => void
}) {
  const [busqueda, setBusquedaInterna] = useState("")
  const setBusqueda = (texto: string) => {
    setBusquedaInterna(texto)
    onBuscandoChange?.(normalizarBusqueda(texto) !== "")
  }
  const contenedor = useRef<HTMLDivElement>(null)
  const [conteo, setConteo] = useState({ datos: 0, secciones: 0 })
  const buscando = normalizarBusqueda(busqueda) !== ""
  const top = useTopBajoEncabezado()
  const barra = useRef<HTMLDivElement>(null)
  const pegada = usePegada(barra, top)

  // Después de que fichas y bloques se filtraron: cuántos pares quedan y en cuántas secciones.
  useLayoutEffect(() => {
    const raiz = contenedor.current
    if (!raiz || !buscando) return
    const secciones = [...raiz.querySelectorAll("[data-seccion-detalle]")].filter((s) => s.querySelector("[data-par-ficha]"))
    setConteo({ datos: raiz.querySelectorAll("[data-par-ficha]").length, secciones: secciones.length })
  }, [busqueda, buscando, children])

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* Fija al hacer scroll, bajo el título de la pantalla: buscador y acciones siempre a mano. */}
      <div
        ref={barra}
        style={{ top }}
        className={cn(
          "sticky z-10 -mx-(--screen-spacing) -mt-2 flex flex-col gap-1.5 bg-card px-(--screen-spacing) pt-2 pb-3 transition-shadow",
          pegada && "shadow-[0_8px_12px_-6px_rgb(0_0_0/0.18)]",
        )}
      >
        {/* Buscador de 18rem como mínimo: si las acciones no caben a su lado, pasan a la línea siguiente, a la derecha. */}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <SearchQueryBar
            className="min-w-72 flex-1"
            id="buscar-en-detalle"
            label={etiqueta}
            placeholder={etiqueta}
            value={busqueda}
            onValueChange={setBusqueda}
            onClearAll={() => setBusqueda("")}
            activeFilterCount={0}
          />
          {acciones ? <div className="ml-auto flex shrink-0 flex-wrap justify-end gap-2 max-md:ml-0 max-md:justify-start">{acciones}</div> : null}
        </div>
        {buscando ? (
          <p role="status" className="text-xs text-muted-foreground">
            {conteo.datos === 0
              ? "Sin coincidencias"
              : `${conteo.datos} ${conteo.datos === 1 ? "dato" : "datos"} en ${conteo.secciones} ${conteo.secciones === 1 ? "sección" : "secciones"}`}
          </p>
        ) : null}
      </div>
      {buscando && conteo.datos === 0 ? (
        <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          Ningún dato coincide con «{busqueda.trim()}». Pruebe con otra palabra.
        </p>
      ) : null}
      {/* Las secciones del detalle van separadas (antes quedaban pegadas dentro de un div sin espacio). */}
      <div ref={contenedor} className="flex flex-col gap-4">
        <BusquedaDetalleContext value={busqueda}>{children}</BusquedaDetalleContext>
      </div>
    </div>
  )
}
