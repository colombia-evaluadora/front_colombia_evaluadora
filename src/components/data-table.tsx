"use no memo"

import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { flexRender, type Column, type ColumnDef, type Row, type RowData, type Table } from "@tanstack/react-table"
import {
  ArrowCounterClockwiseIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CaretUpDownIcon,
  EyeSlashIcon,
  GearIcon,
  SyncProblemIcon,
} from "@/components/ui/icons"

import { Button } from "@/components/ui/button"
import { EstadoVacio } from "@/components/estado-vacio"
import { Skeleton } from "@/components/ui/skeleton"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { OfflineDataMessage } from "@/components/offline/offline-data-message"
import { useConnectivity } from "@/lib/offline/use-connectivity"
import { useOfflineStall } from "@/lib/offline/use-offline-stall"
import {
  Table as UITable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useFilasResaltadas } from "@/components/use-filas-resaltadas"
import { useIsMobile } from "@/hooks/use-mobile"
import { TarjetaFila } from "@/components/tarjeta-fila"

declare module "@tanstack/react-table" {
  // El `header` de cada columna es JSX, así que no sirve como etiqueta
  // legible fuera de la tabla (menú de columnas visibles, exports, etc.).
  // `meta.label` guarda ese texto en español una sola vez.
  interface ColumnMeta<TData extends RowData, TValue> {
    label?: string
    /** Clases extra para el th y los td de la columna (p. ej. fijarla con `sticky`). */
    className?: string
    /**
     * Vista en tarjetas del celular (`TarjetasTabla`): `"titulo"` es el dato principal, arriba en negrita (si
     * ninguna columna lo es, la primera); `"oculta"` no se muestra en la tarjeta. El resto va como etiqueta → valor.
     */
    tarjeta?: "titulo" | "oculta"
    /**
     * Columna de solo números: encabezado y celdas centrados (`text-center tabular-nums`). Sin definir, `DataTable`
     * lo decide solo si todos los valores de la página son números o códigos numéricos (DANE, documento…).
     */
    numerica?: boolean
    /**
     * `"baja"`: columna secundaria; en tableta (768–1279 px) arranca oculta si el usuario no guardó su propia
     * visibilidad (`useDataTable`). Sigue en «Columnas visibles»; en ≥ 1280 y en las tarjetas del celular se ve.
     */
    prioridad?: "baja"
  }
}

/** Nombre visible de una columna fuera de la tabla: su etiqueta o, si no la declara, su título. */
const etiquetaColumna = (def: ColumnDef<any>, id: string): string =>
  def.meta?.label ?? (typeof def.header === "string" ? def.header : id)

const VALOR_NUMERICO = /^\d[\d.,]*%?$/

/** Ids de las columnas cuyos valores no vacíos de la página son todos números (ver `meta.numerica`). */
function columnasNumericas(table: Table<any>): Set<string> {
  const filas = table.getRowModel().rows
  const ids = new Set<string>()
  for (const columna of table.getVisibleLeafColumns()) {
    const forzada = columna.columnDef.meta?.numerica
    if (forzada != null) {
      if (forzada) ids.add(columna.id)
      continue
    }
    if (!columna.accessorFn || columna.id === "actions" || columna.id === "select") continue
    let alguno = false
    const todas = filas.every((fila) => {
      const valor = fila.getValue(columna.id)
      if (valor == null || valor === "") return true
      if (typeof valor !== "number" && typeof valor !== "string") return false
      alguno = true
      return VALOR_NUMERICO.test(String(valor).trim())
    })
    if (todas && alguno) ids.add(columna.id)
  }
  return ids
}

const CLASE_NUMERICA = "text-center tabular-nums [&>div]:justify-center"

/** Piezas que `DataTable` presta al `footerRow` para que encaje con la grilla. */
interface FooterRowParts {
  /** La celda de respiro previa a `actions`. Va justo antes de la de acciones. */
  spacer: ReactNode
  /** Clases de la celda `actions` (sticky + ancho mínimo). */
  actionsCellClassName: string
  /**
   * Clases del bloque de acciones. Va siempre visible: el botón de agregar es
   * el sentido de la fila, no una acción secundaria que se revele al hover.
   */
  actionsOverlayClassName: string
}

interface DataTableProps {
  table: Table<any>
  isPending: boolean
  isError: boolean
  onRetry: () => void
  emptyMessage?: ReactNode
  errorMessage?: string
  /**
   * Fila expandible bajo cada fila: se renderiza en un `<tr>` propio a todo el
   * ancho. Devolver `null` para las filas cerradas.
   */
  renderSubRow?: (row: Row<any>) => ReactNode
  /**
   * Filas que muestran sus acciones siempre, sin esperar el hover. Es para las
   * filas en edición: ahí los botones de guardar/cancelar son el control
   * principal y no pueden depender de que el puntero esté encima.
   */
  isRowActive?: (row: Row<any>) => boolean
  /**
   * Fila marcada como la que se está viendo (p. ej. el grupo cuyo horario se
   * muestra debajo de la tabla). Pinta el fondo y anuncia `aria-current`.
   */
  isRowHighlighted?: (row: Row<any>) => boolean
  /**
   * Filas atenuadas (p. ej. registros inactivos). Solo baja la opacidad del
   * contenido: el overlay de acciones sigue opaco.
   */
  isRowMuted?: (row: Row<any>) => boolean
  /**
   * Fila fija al pie del cuerpo (alta en línea). Recibe las piezas de la
   * grilla porque tiene que replicar la celda de respiro y la de acciones.
   */
  footerRow?: (parts: FooterRowParts) => ReactNode
  cellClassName?: string
  /**
   * Id de la columna que absorbe el espacio sobrante (`width: 100%`). Sirve
   * para empaquetar a la izquierda las columnas angostas (expandir,
   * seleccionar) en tablas con pocas columnas, donde el ancho se reparte y
   * agranda la separación entre celdas.
   */
  growColumnId?: string
  /** Clases extra para `growColumnId`, a nivel de th/td. */
  growColumnClassName?: string
  /**
   * Ancho según el contenido (por defecto en todas las tablas): si todo cabe, cada columna va en una línea y
   * el sobrante queda al final, con las líneas de las filas de borde a borde; si no cabe, se parten solo las
   * celdas que pueden partirse (las de `whitespace-normal`, p. ej. `growColumnClassName`). Con `false` vuelve
   * el reparto anterior, con `growColumnId` llevándose el sobrante.
   */
  ajustarAlContenido?: boolean
  insideSubRow?: boolean
  /** Clases para el contenedor con scroll de `Table` (borde/radio ya viven
   *  ahí — ver `containerClassName` en `ui/table.tsx`). Sirve para ponerle
   *  alto máximo con scroll vertical propio a la tabla. */
  containerClassName?: string
}

const MENSAJE_VISIBLE = "sticky left-0 px-4 py-2 whitespace-normal"

const SIGUIENTE_AJUSTE = {
  "una-linea": "partir-respiro",
  "partir-respiro": "partir",
  partir: "partir-titulos",
  "partir-titulos": "partir-titulos",
} as const

export function DataTable({
  table,
  isPending,
  isError,
  onRetry,
  emptyMessage = "Sin resultados.",
  errorMessage = "Ocurrió un error al cargar los datos.",
  renderSubRow,
  isRowActive,
  isRowHighlighted,
  isRowMuted,
  footerRow,
  cellClassName,
  growColumnId,
  growColumnClassName,
  ajustarAlContenido = true,
  insideSubRow = false,
  containerClassName,
}: DataTableProps) {
  const visibleColumns = table.getAllColumns().filter((c) => c.getIsVisible())
  const skeletonRowCount = table.getState().pagination.pageSize
  // Sin conexión la tabla nunca queda en skeleton para siempre ni muestra un
  // error genérico: si los datos no están guardados en el equipo, lo dice.
  // `isPending` puede seguir en `true` sin red (query deshabilitada porque su
  // filtro padre no cargó): a los 1,5 s se reemplaza por el aviso.
  const offline = useConnectivity().status === "offline"
  const pendingStalled = useOfflineStall(isPending)
  const showOfflineMessage = pendingStalled || (isError && offline)
  // Filas recién creadas o modificadas: se resaltan unos segundos (ver `useFilasResaltadas`).
  const resaltadas = useFilasResaltadas(table, isRowActive)

  const hayFilas = table.getRowModel().rows.length > 0
  // Celular: una tarjeta por fila en vez de la tabla con scroll lateral, que dejaba fuera el estado y las acciones.
  // Solo con filas y sin piezas propias de la grilla (alta en línea, sub-tablas); cargando, vacío o con error se
  // sigue usando la tabla, que ya tiene esos estados.
  const movil = useIsMobile()
  const enTarjetas =
    movil && hayFilas && !isPending && !isError && !showOfflineMessage && !footerRow && !insideSubRow

  // `ajustarAlContenido`: primero se prueba todo en una línea (nada se parte) con una columna de relleno al
  // final que se lleva el sobrante, así las líneas de las filas llegan al borde. Si así la tabla no cabe, se
  // pasa a «partir»: la tabla ocupa el ancho y el navegador parte solo los textos largos. La prueba se hace en
  // `useLayoutEffect` (antes de pintar, sin salto visible) y se repite al cambiar los datos, las columnas o el
  // ancho del contenedor. Solo CSS no alcanza: un `width: 100%` de relleno encoge las demás columnas a su
  // mínimo, y una tabla `w-max` deja las líneas cortas.
  // `enTarjetas` va en las dependencias porque las tarjetas desmontan el `<table>`: al volver es otro elemento, y
  // sin repetir la medición y el observador la tabla se quedaba en «una-linea» y desbordada.
  const tablaRef = useRef<HTMLTableElement>(null)
  const [anchoContenedor, setAnchoContenedor] = useState(0)
  // «partir» parte solo los textos de las celdas (los títulos siguen en una línea); si aun así no cabe,
  // «partir-titulos» parte también los títulos (sobre todo los de columnas cortas, como Sí/No o números).
  // «partir-respiro» es «partir» reservando el hueco del bloque de acciones, para que al pasar el mouse no tape texto;
  // si así no cabe, se suelta el hueco y el bloque se dibuja encima solo durante el hover.
  const [modoAjuste, setModoAjuste] = useState<"una-linea" | "partir-respiro" | "partir" | "partir-titulos">("una-linea")
  const datosTabla = table.options.data
  // Mensajes de vacío, error y sin conexión: del ancho visible del contenedor y fijos a la izquierda. Si la
  // tabla es más ancha que la pantalla (celular), centrados sobre todo su ancho quedaban cortados.
  const estiloMensaje = anchoContenedor ? { width: anchoContenedor } : undefined
  useLayoutEffect(() => {
    const contenedor = tablaRef.current?.parentElement
    if (!ajustarAlContenido || !contenedor) return
    const observador = new ResizeObserver(() => setAnchoContenedor(Math.round(contenedor.clientWidth)))
    observador.observe(contenedor)
    return () => observador.disconnect()
  }, [ajustarAlContenido, enTarjetas])
  useLayoutEffect(() => {
    if (ajustarAlContenido) setModoAjuste("una-linea")
  }, [ajustarAlContenido, datosTabla, anchoContenedor, visibleColumns.length, enTarjetas])
  useLayoutEffect(() => {
    if (!ajustarAlContenido || modoAjuste === "partir-titulos") return
    const tabla = tablaRef.current
    const contenedor = tabla?.parentElement
    if (tabla && contenedor && tabla.scrollWidth > contenedor.clientWidth + 1)
      setModoAjuste(SIGUIENTE_AJUSTE[modoAjuste])
  }, [ajustarAlContenido, modoAjuste, datosTabla, anchoContenedor, visibleColumns.length, enTarjetas])
  const unaLinea = ajustarAlContenido && modoAjuste === "una-linea"
  const numericas = columnasNumericas(table)

  // Los botones de fila son un overlay ABSOLUTO sobre la celda `actions`, no
  // contenido en flujo: así no empujan el layout y solo se revelan al hacer
  // hover (o foco) sobre la fila.
  //
  // La celda ancla ese overlay y va pegada al borde derecho del contenedor de
  // scroll (`sticky right-0`), para que los botones sigan alcanzables con la
  // tabla scrolleada en horizontal. La celda NO lleva fondo —así las columnas
  // que pasan por debajo se ven normal—; lo único opaco es el overlay.
  // `w-px`: con `table-layout: auto` el sobrante de ancho se reparte entre las
  // columnas, y esta se llevaba una tajada grande pese a no tener contenido en
  // flujo (los botones son absolutos, su min-content es 0). Pedir 1px la deja
  // en el mínimo y el sobrante se va a las columnas con texto.
  const isActionsColumn = (id: string) => id === "actions"
  const actionsCellClass = "sticky right-0 z-10 w-px"
  // `inset-y-0 right-0` y sin radio: el bloque va a sangre contra el borde de
  // la tabla, con el alto completo de la fila.
  //
  // El fondo es el MISMO color del hover de `TableRow` (`bg-muted-22`, o sea
  // muted al 28%) pero ya resuelto sobre la card: acá hace falta opaco,
  // porque el bloque tapa las
  // columnas que pasan por debajo al scrollear. El mix va `in srgb` porque eso
  // es exactamente lo que hace el navegador al componer un color translúcido
  // sobre el fondo —mezclar en oklab da otro tono y el bloque se nota—.
  //
  // Aparece con el mismo fade que el hover de la fila: ambos usan la duración y
  // curva por defecto de Tailwind (150ms), uno sobre `color` y este sobre
  // `opacity`, así que entran juntos.
  //
  // `px-2` y no `px-3` como el resto de celdas: el overlay tiene que caber en el
  // `size` declarado. Con un botón icon (`size-8`) da 32+16 = 48, justo el
  // `size: 48` de auditoría; con dos, 84, dentro del `size: 96` del resto.
  //
  // `active` (fila en edición) lo deja fijo: los botones de guardar/cancelar
  // no pueden esconderse al salir el puntero.
  //
  // `insideSubRow` (tabla dentro de una sub-fila con `bg-muted/20`): usa ese
  // mismo tono como base del overlay. Mezclar `muted` con `--card` queda muy
  // oscuro sobre el gris de la sub-fila y los botones ghost se ven rellenos.
  //
  // El revelado por teclado va con `has(:focus-visible)` y no con `focus-within`:
  // al hacer click el botón queda enfocado y el bloque se quedaba pegado hasta
  // hacer click en otro lado —se nota al cerrar un diálogo de acción, que
  // devuelve el foco a su trigger—. `:focus-visible` solo lo activa el foco por
  // teclado, que es a quien apunta la regla.
  const overlayClass = (active = false) =>
    cn(
      "absolute inset-y-0 right-0 z-10 flex items-center gap-1 px-2",
      ACTIONS_BUTTON_HOVER_CLASS,
      insideSubRow ? "bg-muted/20" : "bg-[color-mix(in_srgb,var(--muted)_28%,var(--card))]",
      // Fila recién guardada (`data-resaltada`): el bloque se resalta con ella y vuelve a su fondo.
      !insideSubRow && "group-data-[resaltada]/row:animate-[resaltar-acciones-fila_3.5s_ease-out]",
      "transition-opacity",
      active
        ? "opacity-100"
        : "opacity-0 group-hover/row:opacity-100 group-has-[:focus-visible]/row:opacity-100",
    )

  // Ancho y clases de la columna que absorbe el sobrante, para th y td.
  const growCellClass = (columnId: string) =>
    columnId === growColumnId ? growColumnClassName : undefined
  // Sin filas (vacío, cargando o error) no hay texto que justifique el ancho:
  // la columna dejaba un hueco grande entre los encabezados y el sobrante se
  // reparte entre todas las columnas.
  const growCellStyle = (columnId: string) =>
    !ajustarAlContenido && hayFilas && columnId === growColumnId ? { width: "100%" } : undefined

  // Columna de respiro, JUSTO ANTES de la de acciones: el overlay está anclado
  // al borde derecho de su celda y crece hacia la IZQUIERDA, así que el hueco
  // tiene que quedar de ese lado. Si va después (al final de la fila) no
  // protege nada y los botones terminan encima de la última columna con datos.
  //
  // El ancho sale del `size` que cada `columns.tsx` declara para `actions`, así
  // que el hueco mide exactamente lo que ocupan los botones de esa tabla.
  //
  // El ancho va SOLO en la celda, como sugerencia: con `table-layout: auto` y
  // `min-content: 0` (celda vacía) el navegador lo respeta si sobra espacio y
  // lo colapsa si no. Antes iba también en un `div` interno con ancho fijo, y
  // ese hueco vacío —276px con 6 acciones— forzaba scroll horizontal en tablas
  // que sin él cabían. Si la tabla no tiene espacio, el overlay (opaco) se
  // dibuja encima de las últimas columnas solo mientras dura el hover.
  const actionsColumn = visibleColumns.find((c) => isActionsColumn(c.id))
  const hasActionsColumn = actionsColumn !== undefined
  // `ajustarAlContenido` sin columna de acciones: una celda vacía al final hace de relleno (la última columna
  // de datos no, porque si es numérica y centrada quedaría flotando en medio del sobrante).
  const conRellenoFinal = ajustarAlContenido && !hasActionsColumn
  const rellenoStyle = { width: unaLinea && hayFilas ? "100%" : undefined }
  const rellenoFinal = conRellenoFinal ? <td aria-hidden className="p-0" style={rellenoStyle} /> : null
  const columnCount = visibleColumns.length + (hasActionsColumn ? 1 : 0) + (conRellenoFinal ? 1 : 0)
  const spacerWidth = actionsColumn?.getSize() ?? 96
  // `ajustarAlContenido`: en una línea el respiro se lleva el sobrante; al partir se reserva solo si así cabe
  // («partir-respiro»); si no, el overlay se dibuja encima solo durante el hover.
  const conRespiro = !ajustarAlContenido || modoAjuste === "partir-respiro"
  const spacerStyle = {
    width: unaLinea && hayFilas ? "100%" : !conRespiro && hayFilas ? undefined : spacerWidth,
  }
  const spacerCell = <td aria-hidden className="p-0" style={spacerStyle} />

  if (enTarjetas)
    return (
      <div data-slot="tarjetas-tabla" className="flex flex-col gap-3">
        {table.getRowModel().rows.map((row) => {
          const celdas = row.getVisibleCells()
          const seleccion = celdas.find((c) => c.column.id === "select")
          const acciones = celdas.find((c) => isActionsColumn(c.column.id))
          // La columna `expand` (flecha de la sub-fila) va antes del título, no como dato.
          const expandir = celdas.find((c) => c.column.id === "expand")
          const datos = celdas.filter(
            (c) => c !== seleccion && c !== acciones && c !== expandir && c.column.columnDef.meta?.tarjeta !== "oculta",
          )
          const titulo = datos.find((c) => c.column.columnDef.meta?.tarjeta === "titulo") ?? datos[0]
          const resto = datos.filter((c) => c !== titulo)
          const subRow = renderSubRow?.(row)
          return (
            <TarjetaFila
              key={row.id}
              data-state={row.getIsSelected() ? "selected" : undefined}
              className={cn(
                "data-[state=selected]:border-primary-stroke data-[state=selected]:bg-primary-22",
                isRowHighlighted?.(row) && "border-blue-stroke bg-blue-22",
              )}
              inactiva={isRowMuted?.(row) ?? false}
              inicio={
                seleccion || expandir ? (
                  <span className="flex items-center gap-2">
                    {seleccion ? flexRender(seleccion.column.columnDef.cell, seleccion.getContext()) : null}
                    {expandir ? flexRender(expandir.column.columnDef.cell, expandir.getContext()) : null}
                  </span>
                ) : undefined
              }
              titulo={titulo ? flexRender(titulo.column.columnDef.cell, titulo.getContext()) : undefined}
              pares={resto.map((c) => ({
                id: c.id,
                etiqueta: etiquetaColumna(c.column.columnDef, c.column.id),
                valor: flexRender(c.column.columnDef.cell, c.getContext()),
              }))}
              valorClassName="text-left [&_*]:max-w-full [&_*]:justify-start [&_*]:text-left [&_[data-slot=badge]]:whitespace-normal"
              extra={subRow || undefined}
              acciones={acciones ? flexRender(acciones.column.columnDef.cell, acciones.getContext()) : undefined}
            />
          )
        })}
      </div>
    )

  return (
    // El borde, el radio y el scroll horizontal los pone el contenedor propio
    // de `Table`; acá no se envuelve en otro scroller para no anidar dos.
    <div className="w-full">
      <UITable
        ref={tablaRef}
        // En una línea, nada se parte (también los `whitespace-normal` de las celdas). Al partir, cualquier celda de
        // texto puede partirse (no solo las marcadas): así la tabla cabe sin scroll y se parte lo necesario. Lo que
        // trae `whitespace-nowrap` propio (etiquetas, fechas, textos cortos) no se toca.
        className={cn(
          "w-full",
          // En una línea tampoco valen los anchos máximos de las celdas (`max-w-*`): el texto sin partir se salía encima de la
          // columna siguiente. Solo sirven al partir.
          unaLinea && "[&_td]:whitespace-nowrap [&_td_*]:whitespace-nowrap [&_td_*]:max-w-none",
          ajustarAlContenido && !unaLinea && "[&_td]:whitespace-normal",
          // Al partir, se corta entre palabras (`break-word`) y no en cualquier letra: con `overflow-wrap:anywhere` el
          // ancho mínimo de la celda es una sola letra y el navegador apretaba esa columna primero, hasta dejar
          // «Acompañamiento» letra por letra. Así ninguna columna queda más angosta que su palabra más larga; si aun así
          // no cabe, la tabla se desplaza en horizontal (lo hace el contenedor de `Table`).
          ajustarAlContenido && !unaLinea && "[&_td]:[overflow-wrap:break-word] [&_td_*]:[overflow-wrap:break-word]",
          // Si no cabe, también se parten los encabezados largos («Límite para matricular»), que si no fijaban
          // el ancho y sacaban la tabla del borde. Si cabe, quedan en una línea como el resto.
          ajustarAlContenido &&
            modoAjuste === "partir-titulos" &&
            // Además el relleno se achica (botón de 12 a 4 px, celdas y encabezados de 16 a 12 px, todo parejo para
            // seguir alineado): con el ícono de ordenar, ese relleno era lo que no dejaba caber la tabla.
            "[&_th_button]:h-auto [&_th_button]:min-w-0 [&_th_button]:shrink [&_th_button]:py-1 [&_th_button]:text-left [&_th_button]:whitespace-normal [&_th_button]:-ml-1 [&_th_button]:px-1 [&_th_button]:pr-1! [&_th]:px-3 [&_td]:px-3",
        )}
        containerClassName={containerClassName}
      >
        <TableHeader>
          {/* El encabezado no lleva fondo propio ni hover: comparte el de la
              tabla en reposo, igual que una fila sin el puntero encima. */}
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="hover:bg-transparent has-aria-expanded:bg-transparent"
            >
              {headerGroup.headers.map((header) => {
                const isActions = isActionsColumn(header.column.id)
                return (
                  <Fragment key={header.id}>
                    {isActions ? (
                      <th aria-hidden className="p-0" style={spacerStyle} />
                    ) : null}
                    <TableHead
                      className={cn(
                        "text-foreground",
                        cellClassName,
                        isActions && "w-px",
                        growCellClass(header.column.id),
                        numericas.has(header.column.id) && CLASE_NUMERICA,
                        header.column.columnDef.meta?.className,
                      )}
                      style={growCellStyle(header.column.id)}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  </Fragment>
                )
              })}
              {conRellenoFinal ? <th aria-hidden className="p-0" style={rellenoStyle} /> : null}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {showOfflineMessage ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount} className="p-0 whitespace-normal">
                <div className={MENSAJE_VISIBLE} style={estiloMensaje}>
                  <OfflineDataMessage />
                </div>
              </TableCell>
            </TableRow>
          ) : isPending ? (
            Array.from({ length: skeletonRowCount }).map((_, i) => (
              <TableRow key={i}>
                {visibleColumns.map((col, j) => {
                  const isActions = isActionsColumn(col.id)
                  return (
                    <Fragment key={j}>
                      {isActions ? spacerCell : null}
                      <TableCell className={cn(cellClassName, isActions && actionsCellClass)}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </Fragment>
                  )
                })}
                {rellenoFinal}
              </TableRow>
            ))
          ) : isError ? (
            <TableRow>
              <TableCell colSpan={columnCount} className="h-24 p-0 text-center">
                <div className={cn(MENSAJE_VISIBLE, "py-8")} style={estiloMensaje}>
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <SyncProblemIcon className="size-14 text-border" aria-hidden />
                    <span>{errorMessage}</span>
                    <Button variant="outline" color="neutral" size="sm" onClick={onRetry}>
                      <ArrowCounterClockwiseIcon data-icon="inline-start" />
                      Reintentar
                    </Button>
                  </div>
                </div>
              </TableCell>
            </TableRow>
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => {
              const active = isRowActive?.(row) ?? false
              const muted = isRowMuted?.(row) ?? false
              const subRow = renderSubRow?.(row)
              return (
                <Fragment key={row.id}>
                  <TableRow
                    data-state={row.getIsSelected() && "selected"}
                    aria-current={isRowHighlighted?.(row) || undefined}
                    className={cn(
                      "group/row",
                      isRowHighlighted?.(row) && "bg-blue-22 hover:bg-blue-22",
                      // Fila en edición: toda la fila con el mismo gris del bloque de acciones (antes solo
                      // el bloque quedaba gris y el resto de la fila en blanco).
                      active &&
                        !insideSubRow &&
                        "bg-[color-mix(in_srgb,var(--muted)_28%,var(--card))] hover:bg-[color-mix(in_srgb,var(--muted)_28%,var(--card))]",
                      // Los campos editables de esa fila, en blanco sobre el gris (los inputs son transparentes);
                      // los deshabilitados conservan su gris.
                      active &&
                        !insideSubRow &&
                        "[&_.border-input:not(:disabled):not([data-disabled])]:bg-card",
                      resaltadas.has(row.id) && "animate-[resaltar-fila_3.5s_ease-out]",
                    )}
                    data-resaltada={resaltadas.has(row.id) || undefined}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const isActions = isActionsColumn(cell.column.id)
                      return (
                        <Fragment key={cell.id}>
                          {isActions ? spacerCell : null}
                          <TableCell
                            className={cn(
                              cellClassName,
                              isActions && actionsCellClass,
                              growCellClass(cell.column.id),
                              numericas.has(cell.column.id) && CLASE_NUMERICA,
                              cell.column.columnDef.meta?.className,
                            )}
                            style={growCellStyle(cell.column.id)}
                          >
                            <div
                              className={cn(
                                isActions
                                  ? overlayClass(active)
                                  : // Inactiva: todo el texto en el gris secundario (6,4:1), sin opacidad. Al 50 % el
                                    // texto quedaba en 2,7:1 y los datos grises en 2,2:1, bajo el mínimo (WCAG AA 4,5:1).
                                    muted && "text-muted-foreground [&_*]:text-muted-foreground!",
                              )}
                            >
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </div>
                          </TableCell>
                        </Fragment>
                      )
                    })}
                    {rellenoFinal}
                  </TableRow>
                  {subRow != null && (
                    <TableRow className="hover:bg-transparent" data-sub-row>
                      <TableCell
                        colSpan={columnCount}
                        className="whitespace-normal bg-muted/20 p-4"
                      >
                        {/* El div (no el <tr>, que no reenvía ref) solo se
                            monta al abrir la subfila -- el ref dispara el
                            scroll una vez por apertura, no en cada render. */}
                        <div
                          ref={(el) => el?.scrollIntoView({ behavior: "smooth", block: "nearest" })}
                        >
                          {subRow}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })
          ) : (
            <TableRow>
              <TableCell colSpan={columnCount} className="h-24 p-0 text-center">
                <div className={cn(MENSAJE_VISIBLE, "py-8")} style={estiloMensaje}>
                  <EstadoVacio className="py-0">{emptyMessage}</EstadoVacio>
                </div>
              </TableCell>
            </TableRow>
          )}

          {/* La fila de alta va siempre al pie, incluso con la tabla vacía: es
              la forma de cargar el primer registro. */}
          {!isPending && !isError && footerRow != null && (
            <TableRow className="group/row hover:bg-transparent">
              {footerRow({
                spacer: spacerCell,
                actionsCellClassName: actionsCellClass,
                actionsOverlayClassName: overlayClass(true),
              })}
            </TableRow>
          )}
        </TableBody>
      </UITable>
    </div>
  )
}

interface DataTableViewOptionsProps {
  table: Table<any>
}

export function DataTableViewOptions({ table }: DataTableViewOptionsProps) {
  const hideableColumns = table
    .getAllColumns()
    .filter((column) => typeof column.accessorFn !== "undefined" && column.getCanHide())
  // La última visible no se puede ocultar (useDataTable también lo impide).
  const visibles = hideableColumns.filter((column) => column.getIsVisible()).length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" color="muted" size="icon" aria-label="Columnas visibles" />}
      >
        <GearIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Columnas visibles</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {hideableColumns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={column.getIsVisible()}
              disabled={visibles === 1 && column.getIsVisible()}
              onCheckedChange={(value) => column.toggleVisibility(!!value)}
            >
              {etiquetaColumna(column.columnDef, column.id)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface DataTableColumnHeaderProps<TData, TValue> extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>
  title: string
}

/**
 * Rendered inside `columnDef.header` callbacks (e.g. `columns.tsx`), which
 * hand it a `column` directly — no `DataTable` context needed here, all
 * state (`getIsSorted`, `toggleSorting`, `getCanHide`, ...) lives on the
 * `Column` object itself.
 */
export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort() && !column.getCanHide()) {
    return <div className={cn("text-sm font-bold", className)}>{title}</div>
  }

  const sorted = column.getIsSorted()

  return (
    <div className={cn("flex items-center", className)}>
      <DropdownMenu>
        {/* `text-sm`: el botón trae `text-xs` de la base y el encabezado tiene
            que leerse igual que las celdas. `px-3` + `-ml-3` alinean el título
            con el texto de la columna que va debajo. */}
        <DropdownMenuTrigger
          render={
            <Button
              size="sm"
              variant="ghost"
              color="neutral"
              className="-ml-3 h-8 px-3 text-sm font-bold has-data-[icon=inline-end]:pr-3 data-[state=open]:bg-accent"
            />
          }
        >
          {/* El indicador va DESPUÉS del título: en DOM order queda a la
              derecha. `data-icon` solo ajusta el padding de ese lado. */}
          <span>{title}</span>
          {sorted === "desc" ? (
            <ArrowDownIcon data-icon="inline-end" />
          ) : sorted === "asc" ? (
            <ArrowUpIcon data-icon="inline-end" />
          ) : (
            <CaretUpDownIcon data-icon="inline-end" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuGroup>
            {column.getCanSort() && (
              <>
                <DropdownMenuCheckboxItem
                  closeOnClick
                  checked={sorted === "asc"}
                  onCheckedChange={() =>
                    sorted === "asc" ? column.clearSorting() : column.toggleSorting(false)
                  }
                >
                  <ArrowUpIcon data-icon="inline-start" />
                  Asc
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  closeOnClick
                  checked={sorted === "desc"}
                  onCheckedChange={() =>
                    sorted === "desc" ? column.clearSorting() : column.toggleSorting(true)
                  }
                >
                  <ArrowDownIcon data-icon="inline-start" />
                  Desc
                </DropdownMenuCheckboxItem>
              </>
            )}
            {column.getCanHide() && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
                  <EyeSlashIcon data-icon="inline-start" />
                  Ocultar
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
