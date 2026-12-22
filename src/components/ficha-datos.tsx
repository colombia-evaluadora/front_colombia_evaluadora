import { Fragment, useContext, type ReactNode } from "react"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { CoincideTodoContext, coincideBusqueda, normalizarBusqueda, Resaltado, useBusquedaDetalle } from "@/components/busqueda-detalle"
import { cn } from "@/lib/utils"

export interface DatoFicha {
  etiqueta: string
  valor: ReactNode
  /** Ocupa la fila entera (textos largos como el motivo). */
  ancho?: boolean
  /** Explicación del dato: ⓘ con tooltip junto a la etiqueta. */
  ayuda?: string
}

type Fila = { datos: DatoFicha[]; completa: boolean }

/**
 * Agrupa de a `n` pares; un dato `ancho` va en su propia fila, y el último par de una fila incompleta se estira
 * hasta el final (sin celdas vacías).
 */
function aFilas(datos: DatoFicha[], n: number): Fila[] {
  const filas: Fila[] = []
  let pendientes: DatoFicha[] = []
  const cerrar = () => {
    if (pendientes.length) filas.push({ datos: pendientes, completa: pendientes.length < n })
    pendientes = []
  }
  for (const d of datos) {
    if (d.ancho) {
      cerrar()
      filas.push({ datos: [d], completa: true })
    } else {
      pendientes.push(d)
      if (pendientes.length === n) cerrar()
    }
  }
  cerrar()
  return filas
}

/** Columnas que ocupa el valor del último par de una fila incompleta: hasta el final de la fila (clases literales). */
const ESTIRAR: Record<number, Record<number, string>> = {
  2: { 1: "@2xl:col-span-3" },
  3: { 1: "@5xl:col-span-5", 2: "@5xl:col-span-3" },
}

/**
 * Datos de solo lectura en tabla: celda del nombre en gris claro y celda del valor en blanco, dos pares por
 * fila, con líneas finas y marco redondeado (como la ficha de datos personales de la referencia de diseño).
 * Con poco ancho va un par por fila: lo decide el ancho del contenedor (`@container`), no el de la pantalla,
 * porque en un modal angosto dos pares por fila partían los valores letra a letra. Las líneas salen del `gap-px` sobre el fondo del borde, así que
 * las celdas van con fondos sólidos (un gris semitransparente dejaba ver el borde y se veía oscuro).
 */
export function FichaDatos({
  datos,
  className,
  pares = 2,
  compacta = false,
}: {
  datos: DatoFicha[]
  className?: string
  /**
   * Pares por fila con ancho de sobra. Con 3 (resúmenes de una pantalla de detalle, sobre la tabla) va un par por
   * fila en angosto y tres desde `@5xl`.
   */
  pares?: 2 | 3
  /** Celdas más bajas: para resúmenes que no deben quitarle alto a la tabla de abajo. */
  compacta?: boolean
}) {
  // Dentro de un detalle con buscador (`DetalleConBusqueda`): solo los pares que coinciden, resaltados.
  const busqueda = useBusquedaDetalle()
  const textoDe = (v: ReactNode) => (typeof v === "string" || typeof v === "number" ? String(v) : "")
  const todo = useContext(CoincideTodoContext)
  const visibles = todo ? datos : datos.filter((d) => coincideBusqueda(`${d.etiqueta} ${textoDe(d.valor)}`, busqueda))
  if (normalizarBusqueda(busqueda) && visibles.length === 0) return null
  return (
    <div className={cn("@container", className)}>
    <dl
      className={cn(
        // Angosta (celular): la etiqueta toma lo que necesita hasta el 45 % (`fit-content`), sin partir palabras
        // («Establecimiento»), y el valor el resto; antes la etiqueta reservaba 12rem y el valor se partía letra a letra.
        "grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-px overflow-hidden rounded-lg border border-border bg-border text-sm @md:grid-cols-[minmax(7rem,12rem)_1fr]",
        pares === 3 ? "@5xl:grid-cols-[auto_1fr_auto_1fr_auto_1fr]" : "@2xl:grid-cols-[12rem_1fr_12rem_1fr]",
      )}
    >
      {aFilas(visibles, pares).map((f, i) => (
        <Fragment key={i}>
          {f.datos.map((d, j) => (
            <Fragment key={d.etiqueta}>
              <dt
                data-par-ficha=""
                className={cn("flex items-center bg-table-screen-title px-3 text-muted-foreground @md:px-4", compacta ? "py-1.5" : "py-2.5")}
              >
                {d.ayuda ? (
                  <TituloConAyuda titulo={d.etiqueta} ayuda={d.ayuda}>
                    <Resaltado texto={d.etiqueta} busqueda={busqueda} />
                  </TituloConAyuda>
                ) : (
                  <Resaltado texto={d.etiqueta} busqueda={busqueda} />
                )}
              </dt>
              <dd
                className={cn(
                  "flex min-w-0 items-center bg-background px-3 [overflow-wrap:anywhere] @md:px-4",
                  compacta ? "py-1.5" : "py-2.5",
                  f.completa && j === f.datos.length - 1 && (d.ancho ? (pares === 3 ? "@5xl:col-span-5" : "@2xl:col-span-3") : ESTIRAR[pares][f.datos.length]),
                )}
              >
                {textoDe(d.valor) ? <Resaltado texto={textoDe(d.valor)} busqueda={busqueda} /> : d.valor || "—"}
              </dd>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </dl>
    </div>
  )
}
