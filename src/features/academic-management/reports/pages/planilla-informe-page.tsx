import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider, queueNotice, useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ExportDialog } from "@/components/export-dialog"
import { AccionBarra } from "@/components/layout/acciones-secundarias"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { Input, inputTriggerVariants, inputVariants } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  CaretDownIcon,
  CaretUpIcon,
  CheckCircleFillIcon,
  ClipboardTextIcon,
  DotsThreeIcon,
  MagnifyingGlassIcon,
  PrinterIcon,
  ProhibitIcon,
  SpinnerIcon,
  WarningCircleIcon,
  XIcon,
  HourglassIcon,
} from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

import { paths } from "@/config/paths"
import { planillaInformeRoute } from "@/router"
import { useAprobarPlanillaMutation } from "@/features/academic-management/reports/api/mutations/use-aprobar-planilla"
import { useRechazarPlanillaMutation } from "@/features/academic-management/reports/api/mutations/use-rechazar-planilla"
import { usePlanillaInformeQuery } from "@/features/academic-management/reports/api/query/use-planilla-informe-query"
import type {
  CeldaPlanilla,
  FilaPlanilla,
} from "@/features/academic-management/reports/api/types"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { ROTULO_UNIDAD_FALLBACK } from "@/features/planeador/lib/unidad-instrumento-label"
import {
  pluralizarRotulo,
  terminacionRotulo,
} from "@/features/academic-management/commons/utils/rotulos"
import { useExportLibroCalificaciones } from "@/features/academic-management/reports/api/mutations/export-informe"
import { textoNotaAnterior } from "@/features/planeador/lib/registro-formativo"
import { NotaRefuerzo } from "@/features/academic-management/reports/components/table/nota-recuperada"

function formatNota(valor: number | null): string {
  return valor != null ? valor.toLocaleString("es-CO", { minimumFractionDigits: 1 }) : "—"
}

/** Columnas sacadas de cualquier fila: el backend garantiza que todas traen
 *  las mismas actividades y en el mismo orden, incluidas las `NO_ASIGNADA`. */
function columnasDe(filas: FilaPlanilla[]): CeldaPlanilla[] {
  return [...(filas[0]?.actividades ?? [])].sort((a, b) => a.orden - b.orden)
}

/** Columnas contiguas de la misma unidad temática; sin ninguna unidad no hay fila de grupos. */
function gruposPorUnidad(columnas: CeldaPlanilla[]): { unidad: string | null; span: number }[] {
  if (!columnas.some((c) => c.unidad)) return []
  const grupos: { unidad: string | null; span: number }[] = []
  for (const columna of columnas) {
    const ultimo = grupos.at(-1)
    if (ultimo && ultimo.unidad === columna.unidad) ultimo.span += 1
    else grupos.push({ unidad: columna.unidad, span: 1 })
  }
  return grupos
}

/** `2026-09-25` → `25/09`, sin pasar por Date para no correr el día por la zona horaria. */
function fechaCorta(fecha: string | null): string | null {
  return fecha ? `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}` : null
}

function cambioDefinitiva(fila: FilaPlanilla): boolean {
  const { definitivaGuardada, definitivaProyectada } = fila
  return definitivaGuardada != null && definitivaProyectada != null && definitivaGuardada !== definitivaProyectada
}

/** Fila con algo que aprobar: definitiva distinta o una corrección pendiente. */
function filaConCambios(fila: FilaPlanilla): boolean {
  return cambioDefinitiva(fila) || fila.actividades.some((c) => c.solicitudPendiente)
}

/** Igual que la columna de la planilla del Planeador; con cambio, el popover
 *  muestra la consolidada contra la que resulta de las actividades. */
function DefinitivaCelda({ fila }: { fila: FilaPlanilla }) {
  const nota = fila.definitivaProyectada ?? fila.definitivaGuardada
  if (nota == null) return null

  const valor = (
    // El color solo en la flecha; el número va en el color del texto.
    <span className="inline-flex items-center gap-0.5 font-semibold">
      {fila.notaMinimaAprobatoria == null ? null : nota >= fila.notaMinimaAprobatoria ? (
        <CaretUpIcon className="text-green" />
      ) : (
        <CaretDownIcon className="text-red" />
      )}
      {formatNota(nota)}
    </span>
  )
  if (!cambioDefinitiva(fila)) return valor

  return (
    <Popover>
      <PopoverTrigger render={<button type="button" className="outline-none" />}>{valor}</PopoverTrigger>
      <PopoverContent className="w-64 gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Nota anterior</span>
          <span className="text-sm">{formatNota(fila.definitivaGuardada)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Nota actual</span>
          <span className="text-sm font-semibold">{formatNota(fila.definitivaProyectada)}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          La anterior es la consolidada; la actual incluye los cambios por aprobar.
        </p>
      </PopoverContent>
    </Popover>
  )
}

/** Nota con ▲ verde / ▼ rojo según el mínimo aprobatorio del colegio. */
function NotaConFlecha({ nota, minima }: { nota: number | null; minima: number | null }) {
  if (nota == null) return <span className="text-right">—</span>
  if (minima == null) return <span className="text-right font-semibold">{formatNota(nota)}</span>
  const aprueba = nota >= minima
  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-0.5 font-semibold",
        aprueba ? "text-green" : "text-red",
      )}
    >
      {aprueba ? <CaretUpIcon /> : <CaretDownIcon />}
      {formatNota(nota)}
    </span>
  )
}

/** Diferencia propuesta − actual: verde si sube, roja si baja. */
function CambioNota({ anterior, nueva }: { anterior: number | null; nueva: number | null }) {
  if (anterior == null || nueva == null) return <span className="text-right">—</span>
  const diff = Math.round((nueva - anterior) * 10) / 10
  return (
    <span className={cn("text-right font-semibold", diff < 0 ? "text-red" : diff > 0 && "text-green")}>
      {diff > 0 ? "+" : ""}
      {formatNota(diff)}
    </span>
  )
}

function CeldaActividad({
  celda,
  rotuloActividad,
  notaMinima,
}: {
  celda: CeldaPlanilla | undefined
  rotuloActividad: string
  notaMinima: number | null
}) {
  if (!celda || celda.estado === "NO_ASIGNADA") return null
  if (celda.estadoResultado === "NO_PRESENTO") {
    return (
      <Badge variant="soft" color="neutral">
        No presentó
      </Badge>
    )
  }
  if (celda.estadoResultado?.startsWith("NO_ASISTIO")) {
    return (
      <Badge variant="soft" color="neutral">
        {celda.estadoResultadoNombre ?? "No asistió"}
      </Badge>
    )
  }
  if (celda.estado === "NO_CALIFICABLE") {
    // Corrección de observación pendiente: se aprueba con la planilla. Popover
    // con scroll y no tooltip: las observaciones llegan a 1000 caracteres.
    if (celda.solicitudPendiente) {
      return (
        <Popover>
          <PopoverTrigger className="inline-flex max-w-40 cursor-pointer items-center gap-1 text-left outline-none">
            <span className="truncate">{celda.observacionPropuesta ?? celda.observacion}</span>
            <HourglassIcon className="text-orange size-4 shrink-0" />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-96 gap-3 p-4 text-sm">
            <div className="grid gap-1">
              <span className="font-semibold">Observación actual</span>
              <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-muted-foreground">
                {celda.observacion ?? "Sin texto"}
              </p>
            </div>
            <div className="grid gap-1">
              <span className="flex items-center gap-1 font-semibold">
                Observación propuesta
                <HourglassIcon className="text-orange size-4" />
              </span>
              <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words">
                {celda.observacionPropuesta ?? "Sin texto"}
              </p>
            </div>
          </PopoverContent>
        </Popover>
      )
    }
    return celda.observacion ? (
      <Tooltip>
        <TooltipTrigger className="max-w-40 truncate text-left outline-none">
          {celda.observacion}
        </TooltipTrigger>
        <TooltipContent>{celda.observacion}</TooltipContent>
      </Tooltip>
    ) : (
      <Tooltip>
        <TooltipTrigger className="text-muted-foreground outline-none">
          <ProhibitIcon className="size-4" />
        </TooltipTrigger>
        <TooltipContent>
          {rotuloActividad} no calificable
        </TooltipContent>
      </Tooltip>
    )
  }
  if (celda.estado === "PENDIENTE") {
    return (
      <Badge variant="soft" color="warning">
        Pend.
      </Badge>
    )
  }
  if (celda.solicitudPendiente) {
    return (
      <Tooltip>
        <TooltipTrigger className="inline-flex items-center gap-1 font-bold outline-none">
          {formatNota(celda.nota)}
          <HourglassIcon className="text-orange size-4" />
        </TooltipTrigger>
        <TooltipContent className="bg-popover text-popover-foreground ring-foreground/10 grid w-48 shadow-md ring-1 [&>[data-side]]:bg-popover [&>[data-side]]:fill-popover grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 p-3 text-sm">
          <span>Nota actual</span>
          <NotaConFlecha nota={celda.notaAnterior} minima={notaMinima} />
          <span>Nota propuesta</span>
          <NotaConFlecha nota={celda.nota} minima={notaMinima} />
          <span>Cambio</span>
          <CambioNota anterior={celda.notaAnterior} nueva={celda.nota} />
        </TooltipContent>
      </Tooltip>
    )
  }
  if (celda.notaOriginal != null && celda.notaRefuerzo != null) {
    return (
      <NotaRefuerzo
        original={celda.notaOriginal}
        refuerzo={celda.notaRefuerzo}
        computa={celda.nota}
        formato={formatNota}
      />
    )
  }
  // Sin nota numérica (Cualitativa, o puesta antes de pasar el Referente a Formativo): porcentaje y desempeño.
  const sinNumero = celda.nota == null ? textoNotaAnterior(celda.porcentaje, celda.valoracion) : null
  return <span>{sinNumero ?? formatNota(celda.nota)}</span>
}

/**
 * Sin actividades no hay columnas ni definitiva que proyectar: en vez de una
 * columna vacía, una sola celda junto a los estudiantes dice por qué. La ven
 * docente y coordinador, así que no le habla a ninguno de los dos.
 */
function AvisoSinActividades({
  filas,
  busqueda,
  rotuloActividad,
}: {
  filas: number
  busqueda: string
  rotuloActividad: string
}) {
  const singular = rotuloEnMinuscula(rotuloActividad)
  const plural = rotuloEnMinuscula(pluralizarRotulo(rotuloActividad))
  const a = terminacionRotulo(rotuloActividad)
  const articuloPlural = a === "a" ? "las" : "los"
  return (
    <td rowSpan={filas} className="border-l border-input bg-muted/20 px-6 py-6 align-top">
      <div className="sticky top-4 flex max-w-prose items-start gap-3 text-sm">
        {busqueda ? (
          <MagnifyingGlassIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        ) : (
          <ClipboardTextIcon className="mt-0.5 size-5 shrink-0 text-blue" />
        )}
        <div className="grid gap-1">
          {busqueda ? (
            <>
              <p className="font-semibold">
                Ningun{a} {singular} coincide con «{busqueda}»
              </p>
              <p className="text-muted-foreground">
                Pruebe con otro nombre de {singular} o de estudiante.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">
                Sin {plural} registrad{a}s en este periodo
              </p>
              <p className="text-muted-foreground">
                La asignatura no tiene {plural} en el Planeador para este grupo y periodo, por eso
                ningún estudiante tiene notas ni nota proyectada. {articuloPlural.charAt(0).toUpperCase()}
                {articuloPlural.slice(1)} {plural} aparecen aquí como columnas en cuanto el docente{" "}
                {articuloPlural} registre.
              </p>
            </>
          )}
        </div>
      </div>
    </td>
  )
}

function PlanillaTable({ filas, busqueda }: { filas: FilaPlanilla[]; busqueda: string }) {
  const columnas = columnasDe(filas)
  const sinActividades = columnas.length === 0
  const grupos = gruposPorUnidad(columnas)
  const rotuloUnidad = filas[0]?.rotuloUnidad ?? ROTULO_UNIDAD_FALLBACK
  const rotuloActividad = filas[0]?.rotuloActividad ?? ROTULO_ACTIVIDAD_FALLBACK

  if (filas.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No se encontraron estudiantes para la búsqueda.
      </p>
    )
  }

  return (
    <div className="overflow-auto rounded-md border border-input">
      <table className="w-full min-w-max text-sm">
        <thead className="border-b bg-muted/10">
          {grupos.length > 0 && (
            <tr>
              <th />
              {grupos.map((grupo, i) => (
                <th
                  key={`${i}-${grupo.unidad}`}
                  colSpan={grupo.span}
                  className="border-l border-input px-4 py-2 text-center font-semibold"
                >
                  {grupo.unidad ? `${rotuloUnidad}: ${grupo.unidad}` : `Sin ${rotuloEnMinuscula(rotuloUnidad)}`}
                </th>
              ))}
              <th />
            </tr>
          )}
          <tr>
            <th className="w-80 px-4 py-3 text-left font-semibold uppercase">Nombres</th>
            {sinActividades && (
              <th className="border-l border-input px-6 py-3 text-left font-semibold uppercase">
                {pluralizarRotulo(rotuloActividad)}
              </th>
            )}
            {columnas.map((columna) => (
              <th key={columna.actividadId} className="w-40 px-4 py-3 text-center font-semibold">
                <span className="line-clamp-2" title={columna.titulo}>
                  {columna.titulo}
                </span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {[fechaCorta(columna.fechaCierre), columna.ponderacion != null ? `${columna.ponderacion} %` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </th>
            ))}
            {!sinActividades && (
              <th className="w-28 bg-muted/40 px-4 py-3 text-right font-semibold">Nota proyectada</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {filas.map((fila, i) => (
            <tr key={fila.matriculaId}>
              <td
                className={cn(
                  "px-4 py-1.5 align-middle whitespace-nowrap uppercase",
                  filaConCambios(fila) ? "font-bold" : "font-medium",
                )}
              >
                {fila.nombreCompleto}
              </td>
              {sinActividades && i === 0 && (
                <AvisoSinActividades
                  filas={filas.length}
                  busqueda={busqueda}
                  rotuloActividad={rotuloActividad}
                />
              )}
              {columnas.map((columna) => {
                const celda = fila.actividades.find((c) => c.actividadId === columna.actividadId)
                return (
                  <td
                    key={columna.actividadId}
                    className={cn(
                      "px-4 py-1.5 text-center align-middle",
                      (!celda || celda.estado === "NO_ASIGNADA") && "bg-muted/40",
                    )}
                  >
                    <CeldaActividad
                      celda={celda}
                      rotuloActividad={rotuloActividad}
                      notaMinima={fila.notaMinimaAprobatoria}
                    />
                  </td>
                )
              })}
              {!sinActividades && (
                <td className="bg-muted/40 px-4 py-1.5 text-right align-middle">
                  <DefinitivaCelda fila={fila} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PlanillaInformeContent() {
  const { notify } = useNotify()
  const navigate = useNavigate()
  const { grupoId, asignaturaId, periodoId } = planillaInformeRoute.useParams()
  // El estado de Informes viajó hasta acá para poder devolverlo intacto.
  const { filtro, ...search } = planillaInformeRoute.useSearch()
  const [busqueda, setBusqueda] = React.useState("")

  // `useDeferredValue` en vez de un debounce con timers: el buscador filtra
  // filas o columnas del lado del servidor, así que cada tecla es una llamada.
  const busquedaDiferida = React.useDeferredValue(busqueda)

  const planilla = usePlanillaInformeQuery({
    grupoId: Number(grupoId),
    asignaturaId: Number(asignaturaId),
    periodoId: Number(periodoId),
    search: busquedaDiferida,
  })
  const aprobar = useAprobarPlanillaMutation()
  const { puedeEditar } = useMenuPermission("INFORMES")

  const filas = planilla.data ?? []
  const rotuloActividad = filas[0]?.rotuloActividad ?? ROTULO_ACTIVIDAD_FALLBACK
  const exportarLibro = useExportLibroCalificaciones()
  const parametrosLibro = {
    grupoId: Number(grupoId),
    asignaturaId: Number(asignaturaId),
    periodoId: Number(periodoId),
    search: busquedaDiferida,
  }
  const hayCambios = filas.some(filaConCambios)
  const hayCorrecciones = filas.some((f) => f.actividades.some((c) => c.solicitudPendiente))
  const [rechazando, setRechazando] = React.useState(false)

  async function handleAprobar() {
    if (!hayCambios && !hayCorrecciones) {
      notify("No había cambios para consolidar en esta planilla.", { variant: "info" })
      return
    }
    try {
      const { aprobadas = 0, queued } = await aprobar.mutateAsync({
        grupoId: Number(grupoId),
        asignaturaId: Number(asignaturaId),
        periodoId: Number(periodoId),
      })
      if (aprobadas === 0 && !queued) {
        notify("No había cambios para consolidar en esta planilla.", { variant: "info" })
        return
      }
      navigate({ to: paths.app.gestionAcademicaInformes.getHref(), search })
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <div className="flex gap-2">
              <AccionBarra
                icono={<PrinterIcon />}
                texto="Imprimir"
                disabled={exportarLibro.isPending}
                soloEnLinea
                onClick={() =>
                  exportarLibro.mutate(
                    { ...parametrosLibro, accion: "IMPRIMIR" },
                    {
                      onSuccess: (r) => notify(r.message, { variant: r.status === "error" ? "error" : "success" }),
                      onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
                    },
                  )
                }
              />
              <ExportDialog
                label="Exportar el libro de calificaciones"
                description="El libro de calificaciones del grupo, asignatura y periodo, con la búsqueda aplicada."
                disabled={exportarLibro.isPending}
                onExport={(format) =>
                  exportarLibro.mutateAsync({
                    ...parametrosLibro,
                    accion: format === "excel" ? "EXPORTAR_EXCEL" : "EXPORTAR_PDF",
                  })
                }
              />
              {/* Solo lectura en el menú: puede ver la planilla pero no aprobar. */}
              {puedeEditar && (
                <div className="flex gap-0">
                  <Button
                    color="primary"
                    size="sm"
                    variant="fill"
                    className="rounded-r-none border-r-0"
                    disabled={aprobar.isPending}
                    onClick={handleAprobar}
                  >
                    <CheckCircleFillIcon data-icon="inline-start" />
                    Aprobar y actualizar consolidado
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          color="primary"
                          size="sm"
                          variant="fill"
                          aria-label="Más opciones"
                          className="rounded-l-none"
                        />
                      }
                    >
                      <DotsThreeIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {/* Solo hay qué rechazar si hay correcciones de nota (Regla 55):
                          una primera nota se aplica directo y solo se consolida. */}
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={!hayCorrecciones}
                        onClick={() => setRechazando(true)}
                      >
                        <span className="flex flex-col">
                          Rechazar cambios
                          {!hayCorrecciones && (
                            <span className="text-muted-foreground text-xs">
                              No hay correcciones por aprobar: las notas nuevas ya se aplicaron.
                            </span>
                          )}
                        </span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
              <Button
                variant="outline"
                color="neutral"
                size="sm"
                render={<Link to={paths.app.gestionAcademicaInformes.getHref()} search={search} />}
                nativeButton={false}
              >
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
            </div>
          }
        >
          Planilla de calificación
        </TableScreenTitle>

        {hayCambios && (
          <div
            role="status"
            className="border-orange-stroke bg-orange-22 text-orange mx-(--screen-spacing) mt-4 flex min-h-8 items-center gap-3 rounded-md border px-4 py-1 text-sm"
          >
            <WarningCircleIcon className="size-5 shrink-0" />
            <span>
              <span className="font-semibold">Periodo cerrado</span> – Cambios pendientes de aprobación
            </span>
          </div>
        )}

        <TableScreenToolbar>
          <div className="grid flex-1 gap-4 sm:grid-cols-3">
            {/* Las columnas se agrupan por unidad en el encabezado; el selector sigue siendo por ejecución. */}
            <Field variant="outlined">
              <FieldLabel>Ver por</FieldLabel>
              <Select value="actividad" disabled>
                <SelectTrigger>
                  <SelectValue>{() => rotuloActividad}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="actividad">{rotuloActividad}</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field variant="outlined">
              <FieldLabel htmlFor="planilla-informe-search">Buscar</FieldLabel>
              <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="planilla-informe-search"
                  placeholder={`Buscar estudiante o ${rotuloEnMinuscula(rotuloActividad)}`}
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="pl-9"
                />
              </div>
            </Field>

            {/* Solo lectura: la planilla la fija la alerta desde la que se llegó. */}
            <Field variant="outlined">
              <FieldLabel>Filtro</FieldLabel>
              <div
                aria-disabled
                className={cn(
                  inputVariants({ variant: "outlined" }),
                  inputTriggerVariants({ variant: "outlined" }),
                  "flex items-center justify-between gap-2 opacity-80",
                )}
              >
                <span className="min-w-0 truncate">{filtro ?? "Grupo / Periodo"}</span>
                <CaretDownIcon className="size-4 shrink-0 text-muted-foreground" />
              </div>
            </Field>
          </div>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        {planilla.isPending && (
          <p className="py-8 text-center text-sm text-muted-foreground">Cargando planilla…</p>
        )}
        {planilla.isError && (
          <p className="py-8 text-center text-sm text-red">{getErrorMessage(planilla.error)}</p>
        )}
        {!planilla.isPending && !planilla.isError && <PlanillaTable filas={filas} busqueda={busquedaDiferida.trim()} />}
      </TableScreenBody>

      <DialogRechazarCambios
        open={rechazando}
        onOpenChange={setRechazando}
        grupoId={Number(grupoId)}
        asignaturaId={Number(asignaturaId)}
        periodoId={Number(periodoId)}
        onRechazado={() => navigate({ to: paths.app.gestionAcademicaInformes.getHref(), search })}
      />
    </TableScreen>
  )
}

const MOTIVO_MAX = 1000

// Mismo borde que el motivo de la revisión de asistencia.
const TEXTAREA_OUTLINED =
  "rounded-sm border border-input px-3 py-2 hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"

/** Rechaza las correcciones de nota pendientes de la planilla (Regla 55):
 *  queda la nota vigente y vuelve a Informes. */
function DialogRechazarCambios({
  open,
  onOpenChange,
  grupoId,
  asignaturaId,
  periodoId,
  onRechazado,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRechazado: () => void
  grupoId: number
  asignaturaId: number
  periodoId: number
}) {
  const { notify } = useNotify()
  const [motivo, setMotivo] = React.useState("")
  const rechazar = useRechazarPlanillaMutation()

  async function confirmar() {
    try {
      const { rechazadas, fallidas } = await rechazar.mutateAsync({ grupoId, asignaturaId, periodoId, motivo })
      setMotivo("")
      onOpenChange(false)
      if (rechazadas === 0) {
        notify("No había correcciones pendientes en esta planilla.", { variant: "info" })
        return
      }
      // Igual que Aprobar: resuelto, vuelve a Informes.
      if (fallidas > 0)
        queueNotice(`Se rechazaron ${rechazadas} cambios; ${fallidas} no se pudieron rechazar.`, { variant: "warning" })
      else queueNotice("Cambios rechazados.")
      onRechazado()
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !rechazar.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rechazar cambios</DialogTitle>
          <DialogDescription>
            Se descartan las correcciones pendientes de esta planilla y queda la nota vigente.
          </DialogDescription>
        </DialogHeader>
        <Field variant="outlined">
          <FieldLabel htmlFor="motivo-rechazo">Motivo</FieldLabel>
          <Textarea kind="texto-largo"
            id="motivo-rechazo"
            value={motivo}
            maxLength={MOTIVO_MAX}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Por qué rechazas los cambios"
            className={TEXTAREA_OUTLINED}
          />
        </Field>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" color="neutral" size="sm" disabled={rechazar.isPending} />}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </DialogClose>
          <Button
            size="sm"
            variant="fill"
            color="destructive"
            disabled={motivo.trim() === "" || rechazar.isPending}
            onClick={confirmar}
          >
            {rechazar.isPending && <SpinnerIcon className="animate-spin" data-icon="inline-start" />}
            Rechazar cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PlanillaInformePage() {
  return (
    <NoticeProvider>
      <PlanillaInformeContent />
    </NoticeProvider>
  )
}
