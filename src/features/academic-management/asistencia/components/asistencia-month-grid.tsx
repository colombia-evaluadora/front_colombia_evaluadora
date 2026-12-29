import * as React from "react"
import { Link } from "@tanstack/react-router"
import { DayPicker, getDefaultClassNames, type DayProps, type Locale } from "react-day-picker"
import { es } from "date-fns/locale"

import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { pendingStatusOf, useOutboxOps } from "@/lib/offline/outbox/hooks"
import { PendingStatusBadge } from "@/features/offline/components/pending-badge"
import { CaretRightIcon, XIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import { paths } from "@/config/paths"
import type { EstadoSesion } from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  TIPO_DIA_INHABIL_LABEL,
  type DiaInhabil,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import { ESTADO_SESION_LABELS, esFechaFutura, formatGrado, formatHora } from "@/features/academic-management/asistencia/api/ui-mappings"
import { AsistenciaDayCellRectorPopover, AsistenciaGrupoDrillDown } from "@/features/academic-management/asistencia/components/asistencia-day-cell-rector-popover"
import type { EntradaDiaria } from "@/features/academic-management/asistencia/utils/asistencia-diaria"
import { toIsoDate } from "@/features/academic-management/asistencia/lib/fechas"

export interface AsistenciaDayEntry {
  id: string
  fecha: string
  /** `null` = toma suelta sin bloque (`TASISTENCIA.BLOQUE` nulo). */
  bloque: number | null
  bloques: (number | null)[]
  fkGrupo: number
  grupo: string
  grado: string
  jornada: string
  fkAsignatura: number
  asignatura: string
  horaInicio: string | null
  horaFin: string | null
  estado: EstadoSesion
  /** Grupo de Preescolar: la sesión es `actividad`, no `asignatura`. */
  esFormativa: boolean
  fkActividad: number | null
  actividad: string | null
  /** Regla 76: solo quien dicta la clase la marca; los demás la consultan en solo lectura. */
  puedeEditar: boolean
}

/** Nombre a mostrar: la actividad si la sesión es formativa, la asignatura si no. */
export function nombreSesion(entry: Pick<AsistenciaDayEntry, "esFormativa" | "actividad" | "asignatura">): string {
  return entry.esFormativa ? (entry.actividad ?? "Actividad") : entry.asignatura
}

interface AsistenciaMonthGridProps {
  month: Date
  events: Map<number, AsistenciaDayEntry[]>
  /** Días inhábiles del mes por día (Regla 108): sin clases, con su motivo. */
  inhabiles: Map<number, DiaInhabil[]>
  locale?: Locale
  manualSede: number
  restrictedView: boolean
  /** Regla 115: una entrada "Asistencia diaria" por día y grupo en modo Diaria. */
  diarias?: Map<number, EntradaDiaria[]>
  /** Mientras llegan las clases del mes no se rotula ningún día como «Sin clases». */
  cargando?: boolean
}

/** Filas de clases que caben en una celda; el resto se resume y se ve al abrir el día. */
const MAX_FILAS_CELDA = 8

export function AsistenciaMonthGrid({
  month,
  events,
  inhabiles,
  locale = es,
  manualSede,
  restrictedView,
  diarias = SIN_DIARIAS,
  cargando = false,
}: AsistenciaMonthGridProps) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <MonthGridContext.Provider
      value={{ events, inhabiles, manualSede, restrictedView, diarias, cargando }}
    >
      <div
        data-slot="asistencia-month-grid"
        className={cn(
          "w-full overflow-hidden rounded-lg border bg-card [--asistencia-cell-max-width:200px] [--cell-radius:var(--radius)] [--cell-size:--spacing(24)]",
          defaultClassNames.root,
        )}
      >
        <DayPicker
          month={month}
          locale={locale}
          showOutsideDays
          hideNavigation
          weekStartsOn={1}
          formatters={{
            formatWeekdayName: (date) => {
              const corto = date.toLocaleString("es-CO", { weekday: "short" }).replace(".", "").slice(0, 3)
              return corto.charAt(0).toUpperCase() + corto.slice(1)
            },
          }}
          classNames={{
            root: cn("w-full overflow-x-auto", defaultClassNames.root),
            months: cn("relative flex min-w-[840px] flex-col", defaultClassNames.months),
            month: cn("flex w-full flex-col", defaultClassNames.month),
            month_caption: "hidden",
            caption_label: "hidden",
            button_previous: "hidden",
            button_next: "hidden",
            // `table-fixed`: el ancho lo da el contenedor, no el texto más largo de cada día (con `auto`, la tabla medía la
            // suma de los textos sin partir, ~1240 px, y el sábado quedaba fuera aunque hubiera espacio para los 7 días).
            month_grid: cn("w-full table-fixed border-collapse", defaultClassNames.month_grid),
            weekdays: cn("flex w-full min-w-[840px] border-b border-muted-22", defaultClassNames.weekdays),
            weekday: cn(
              "max-w-(--asistencia-cell-max-width) min-w-0 flex-1 border-r border-muted-22 px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground select-none last:border-r-0",
              defaultClassNames.weekday,
            ),
            week: cn("flex w-full min-w-[840px]", defaultClassNames.week),
            today: "",
          }}
          components={{ Day: GridDay }}
        />
      </div>
    </MonthGridContext.Provider>
  )
}

// Day estable: definido inline, DayPicker remontaba cada celda (y cerraba el popover) en cada render.
const MonthGridContext = React.createContext<Omit<AsistenciaMonthGridProps, "month" | "locale"> | null>(null)

const SIN_DIARIAS = new Map<number, EntradaDiaria[]>()

/** Planilla diaria de un grupo: `Volver` regresa al Calendario. */
function hrefDiaria(entrada: EntradaDiaria, sede: number) {
  return {
    to: paths.app.asistenciaDiaria.getHref(),
    search: { fecha: entrada.fecha, sede, grupo: entrada.fkGrupo, desde: "calendario" as const },
  }
}

/** Futuro sin estado: «Asistencia diaria · Sexto 02»; hasta hoy lleva Registrada o Pendiente. */
function tituloDiaria(entrada: EntradaDiaria): string {
  const base = `Asistencia diaria · ${entrada.etiqueta}`
  return entrada.estado === "SIN_ESTADO" ? base : `${base} · ${ESTADO_SESION_LABELS[entrada.estado].title}`
}

/** Badge de texto del estado de la clase; sin estado (clase futura) no lleva. */
function InsigniaEstado({ estado }: { estado: EstadoSesion }) {
  if (estado === "SIN_ESTADO") return null
  return (
    <Badge
      variant="soft"
      color={estado === "REGISTRADA" ? "success" : "warning"}
      className="shrink-0 px-1.5 py-0 text-[11px]"
    >
      {ESTADO_SESION_LABELS[estado].title}
    </Badge>
  )
}

function FilaDiaria({ entrada }: { entrada: EntradaDiaria }) {
  if (entrada.estado === "SIN_ESTADO") {
    return (
      <li className="truncate text-xs leading-tight text-muted-foreground" title={tituloDiaria(entrada)}>
        Asistencia diaria · {entrada.etiqueta}
      </li>
    )
  }
  return (
    <li className="flex min-w-0 shrink-0 items-start justify-between gap-1 text-xs leading-tight" title={tituloDiaria(entrada)}>
      <span className="min-w-0">
        <span className="block font-semibold">Asistencia diaria</span>
        <span className="block truncate text-muted-foreground">{entrada.etiqueta}</span>
      </span>
      <InsigniaEstado estado={entrada.estado} />
    </li>
  )
}

/** Enlace del día a la planilla diaria; los días futuros no se eligen. */
function DiariaDelDia({ entrada, sede }: { entrada: EntradaDiaria; sede: number }) {
  if (entrada.estado === "SIN_ESTADO") {
    return (
      <li className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground">
        Asistencia diaria · {entrada.etiqueta}
      </li>
    )
  }
  const { to, search } = hrefDiaria(entrada, sede)
  return (
    <li>
      <Link
        to={to}
        search={search}
        title={ESTADO_SESION_LABELS[entrada.estado].title}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">Asistencia diaria</span> · {entrada.etiqueta}
        </span>
        <InsigniaEstado estado={entrada.estado} />
        <CaretRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}

/** Una clase del día en la celda: «7:00 · 6°A · Aritmética» con su badge; sin estado (futura), una línea gris. */
function FilaClase({ item }: { item: AsistenciaDayEntry }) {
  const hora = horaCorta(item.horaInicio)
  const detalle = `${formatGrado(item.grado)}${item.grupo} · ${nombreSesion(item)}`
  const title = `${hora ? `${hora} · ` : ""}${detalle} (${item.jornada})`
  if (item.estado === "SIN_ESTADO") {
    return (
      <li className="truncate text-xs leading-tight text-muted-foreground" title={title}>
        {hora ? `${hora} · ` : ""}
        {detalle}
      </li>
    )
  }
  return (
    <li className="flex min-w-0 shrink-0 flex-col gap-0.5 text-xs leading-tight" title={title}>
      <span className="flex items-center justify-between gap-1">
        <span className="font-semibold tabular-nums">{hora ?? "Sin hora"}</span>
        <InsigniaEstado estado={item.estado} />
      </span>
      <span className="truncate text-muted-foreground">{detalle}</span>
    </li>
  )
}

function GridDay({ day, modifiers, className, ...tdProps }: DayProps) {
  const { events, inhabiles, manualSede, restrictedView, diarias, cargando } =
    React.useContext(MonthGridContext)!
    const date = day.date
    const fechaDia = toIsoDate(date)
    const isOutside = Boolean(modifiers.outside)
    const isToday = Boolean(modifiers.today) && !isOutside
    const items = isOutside ? [] : (events.get(date.getDate()) ?? [])
    const inhabilesDia = isOutside ? [] : (inhabiles.get(date.getDate()) ?? [])
    const motivoInhabil = textoInhabil(inhabilesDia)
    // El día inhábil no se elige aunque el back mandara una entrada.
    const diariasDia = isOutside || motivoInhabil ? [] : (diarias?.get(date.getDate()) ?? [])
    // Una fecha posterior a hoy muestra sus clases atenuadas y sin elegirse.
    const futura = !isOutside && esFechaFutura(fechaDia)
    const sinClases = !isOutside && !cargando && !motivoInhabil && items.length === 0 && diariasDia.length === 0
    const visibles = items.slice(0, MAX_FILAS_CELDA)
    return (
      <td
        {...tdProps}
        className={cn(
          "max-w-(--asistencia-cell-max-width) min-w-0 flex-1 overflow-hidden border-r border-b border-muted-22 p-0 align-top last:border-r-0",
          isOutside && "bg-muted/20",
          (motivoInhabil || sinClases || futura) && "bg-muted/40",
          className,
        )}
      >
        {(() => {
          const cellBody = (
            <div
              className={cn(
                "flex h-full min-h-(--cell-size) w-full min-w-0 flex-col gap-1 px-2 py-1.5",
                isOutside && "text-muted-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center text-sm leading-none font-semibold",
                    isToday && "rounded-full bg-primary text-primary-foreground",
                  )}
                >
                  {date.getDate()}
                </span>
                {isToday && <span className="text-xs font-medium text-primary">Hoy</span>}
              </span>
              {motivoInhabil && (
                <span
                  className="flex min-w-0 flex-col text-xs leading-tight text-muted-foreground"
                  title={motivoInhabil}
                  aria-label={`Día inhábil: ${motivoInhabil}`}
                >
                  <span>Inhábil</span>
                  <span className="truncate">{motivoInhabil}</span>
                </span>
              )}
              {sinClases && <span className="text-xs text-muted-foreground">Sin clases</span>}
              {(items.length > 0 || diariasDia.length > 0) && (
                <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
                  {diariasDia.map((d) => (
                    <FilaDiaria key={`diaria-${d.fkGrupo}`} entrada={d} />
                  ))}
                  {visibles.map((item) => (
                    <FilaClase key={item.id} item={item} />
                  ))}
                  {items.length > visibles.length && (
                    <li className="text-xs text-muted-foreground">+{items.length - visibles.length} más</li>
                  )}
                </ul>
              )}
            </div>
          )
          if (items.length === 0 && diariasDia.length === 0) return cellBody
          if (futura) return cellBody

          // Solo la planilla diaria (grupo Diaria sin clases por asignatura propias): un enlace directo.
          if (items.length === 0 && diariasDia.length === 1 && diariasDia[0].estado !== "SIN_ESTADO") {
            const { to, search } = hrefDiaria(diariasDia[0], manualSede)
            return (
              <Link to={to} search={search} className="block h-full w-full min-w-0 text-left" aria-label="Abrir la planilla diaria">
                {cellBody}
              </Link>
            )
          }

          if (restrictedView && items.length > 0) {
            return (
              <AsistenciaDayCellRectorPopover items={items} seguimientoSede={manualSede}>{cellBody}</AsistenciaDayCellRectorPopover>
            )
          }

          return (
            <DayCellPopover
              items={items}
              diarias={diariasDia}
              fechaDia={fechaDia}
              manualSede={manualSede}
            >
              {cellBody}
            </DayCellPopover>
          )
        })()}
      </td>
    )
}

function formatFechaTitulo(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number)
  const texto = new Date(anio, mes - 1, dia).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
  return texto.charAt(0).toUpperCase() + texto.slice(1).replace(",", "")
}

/** Planilla de una clase propia: `Volver` regresa al Calendario. */
function hrefPlanilla(item: AsistenciaDayEntry, sede: number) {
  return {
    to: paths.app.asistenciaManual.getHref(),
    search: {
      fecha: item.fecha,
      sede,
      grupo: item.fkGrupo,
      asignatura: item.fkAsignatura,
      ...(item.bloque != null && { bloque: item.bloque }),
      ...(item.fkActividad != null && { formativa: item.fkActividad }),
      desde: "calendario" as const,
    },
  }
}

function horaCorta(iso: string | null): string | null {
  if (!iso) return null
  // Del string, sin Date: el huso del navegador corría la hora (08:00 → 3:00).
  return formatHora(iso)
}

/** Una fila de "elija la clase": hora · Grado/Grupo · [Área], estado y flecha. */
function ClaseDelDia({ item, sede }: { item: AsistenciaDayEntry; sede: number }) {
  const { to, search } = hrefPlanilla(item, sede)
  // Punto "Pendiente" del día: cualquier op de la sesión (grupo + fecha) en cola.
  const ops = useOutboxOps()
  const prefijo = `asistencia:sesion:${item.fkGrupo}:`
  const pendiente = pendingStatusOf(ops, (k) => k.startsWith(prefijo) && k.includes(`:${item.fecha}:`))
  const hora = horaCorta(item.horaInicio)
  return (
    <li>
      <Link
        to={to}
        search={search}
        title={ESTADO_SESION_LABELS[item.estado].title}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-primary"
      >
        {hora && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{hora}</span>}
        <span className="shrink-0 font-medium">
          {formatGrado(item.grado)}
          {item.grupo}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{nombreSesion(item)}</span>
        {pendiente && <PendingStatusBadge status={pendiente} />}
        <InsigniaEstado estado={item.estado} />
        <CaretRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}

interface DayCellPopoverProps {
  items: AsistenciaDayEntry[]
  /** Regla 115: planillas diarias del día (grupos en modo Diaria). */
  diarias?: EntradaDiaria[]
  fechaDia?: string
  manualSede: number
  children: React.ReactNode
}

/** Sección 7: al elegir un día, si tiene una sola clase se abre su planilla;
 *  si tiene varias, se elige la clase. Los días futuros no llegan aquí: no se eligen. */
function DayCellPopover({ items, diarias = [], fechaDia, manualSede, children }: DayCellPopoverProps) {
  const [open, setOpen] = React.useState(false)
  const fecha = items[0]?.fecha ?? diarias[0]?.fecha ?? fechaDia
  const misClases = items.filter((item) => item.puedeEditar)
  const clasesDelGrupo = items.filter((item) => !item.puedeEditar)

  if (misClases.length === 1 && clasesDelGrupo.length === 0 && diarias.length === 0) {
    const { to, search } = hrefPlanilla(misClases[0], manualSede)
    return (
      <Link
        to={to}
        search={search}
        className="block h-full w-full min-w-0 text-left"
        aria-label="Abrir la planilla de esta clase"
      >
        {children}
      </Link>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<button type="button" className="h-full w-full min-w-0 text-left" />}>
        {children}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-2 p-2">
        <div className="flex items-center justify-between px-2 pt-1">
          <span className="text-sm font-semibold">
            {fecha ? formatFechaTitulo(fecha) : ""}
            {misClases.length > 0 && (
              <span className="font-normal text-muted-foreground"> · elija la clase</span>
            )}
          </span>
          <button
            type="button"
            aria-label="Cerrar"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setOpen(false)}
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <div className="flex max-h-96 flex-col gap-2 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {diarias.length > 0 && (
            <ul className="flex flex-col">
              {diarias.map((d) => (
                <DiariaDelDia key={d.fkGrupo} entrada={d} sede={manualSede} />
              ))}
            </ul>
          )}
          {misClases.length > 0 && (
            <ul className="flex flex-col">
              {misClases.map((item) => (
                <ClaseDelDia key={item.id} item={item} sede={manualSede} />
              ))}
            </ul>
          )}
          {clasesDelGrupo.length > 0 && (
            <div
              className={cn(
                "flex flex-col gap-2 px-2",
                (misClases.length > 0 || diarias.length > 0) && "border-t border-border pt-2",
              )}
            >
              <span className="text-xs font-semibold text-muted-foreground">
                {misClases.length > 0 ? "Clases de su grupo (solo lectura)" : "Clases (solo lectura)"}
              </span>
              {/* Clases ajenas: cada materia abre su planilla en solo lectura. */}
              <AsistenciaGrupoDrillDown items={clasesDelGrupo} omitirGrados seguimientoSede={manualSede} />
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** «Festivo (Día de la Raza)» por cada motivo distinto del día; con varias
 *  jornadas en la sede y motivos distintos, antepone la jornada. */
function textoInhabil(dias: DiaInhabil[]): string | null {
  if (dias.length === 0) return null
  const texto = (d: DiaInhabil) =>
    d.motivo ? `${TIPO_DIA_INHABIL_LABEL[d.tipo]} (${d.motivo})` : TIPO_DIA_INHABIL_LABEL[d.tipo]
  const textos = new Set(dias.map(texto))
  if (textos.size === 1) return [...textos][0]
  return dias.map((d) => `${d.jornada ?? ""}: ${texto(d)}`).join(" / ")
}
