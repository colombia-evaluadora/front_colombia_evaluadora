"use no memo"

import { useState, type ReactNode } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { FichaDatos } from "@/components/ficha-datos"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { TableScreen, TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { CalendarDotsIcon, ChatCircleDotsIcon, EyeIcon, FileTextIcon, SpinnerIcon, UsersIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { publicarColumnasExport } from "@/lib/columnas-export"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"
import { coberturaInformesReportesRoute } from "@/router"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { camelizar } from "@/features/coverage/matricula-complementaria/api/convocatorias"
import { useOrientar } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  temaPorValor,
  useContextoTerritorialQuery,
  useTemasOrientacionQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import { informesKeys } from "@/features/coverage/informes-reportes/api/informes"
import {
  filtrosFuera,
  SITUACIONES_FUERA,
  useHistorialFueraQuery,
  type FueraMatricula,
  type FueraPorEstablecimiento,
} from "@/features/coverage/informes-reportes/api/fuera-matricula"

const COLOR: Record<string, "neutral" | "destructive" | "warning"> = {
  RETIRADO: "neutral",
  SIN_CONTINUIDAD: "destructive",
  SIN_CUPO_PLATAFORMA: "warning",
}
const etiqueta = (s: string) => SITUACIONES_FUERA.find((x) => x.value === s)?.label ?? s
const fecha = (v: string | null) => (v ? v.slice(0, 10).split("-").reverse().join("/") : "—")

const tiene = (f: FueraMatricula, s: string) => f.situaciones.some((x) => x.situacion === s)
const liberada = (f: FueraMatricula) => f.situaciones.some((x) => x.liberadaPorRetiro)

/** Una etiqueta por situación del estudiante (y Liberada por retiro si su reserva se liberó por el retiro). */
function Situaciones({ f }: { f: FueraMatricula }) {
  return (
    <div className="flex flex-wrap items-start gap-1">
      {f.situaciones.map((x) => (
        <Badge key={x.situacion} variant="soft" color={COLOR[x.situacion] ?? "neutral"} className="text-xs">
          {etiqueta(x.situacion)}
        </Badge>
      ))}
      {liberada(f) ? (
        <Badge variant="soft" color="warning" className="text-xs">
          Liberada por retiro
        </Badge>
      ) : null}
    </div>
  )
}

/** Acción de fila: siempre visible; inactiva, el texto emergente dice por qué (Sección 3.9). */
function Accion({
  label,
  motivo,
  children,
  ...rest
}: { label: string; motivo: string | null; children: ReactNode } & ({ to: string } | { onClick: () => void })) {
  const inactiva = motivo !== null
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span>
            {"to" in rest && !inactiva ? (
              <Button render={<Link to={rest.to} />} nativeButton={false} variant="ghost" color="neutral" size="icon-sm" aria-label={label}>
                {children}
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                color="neutral"
                size="icon-sm"
                aria-label={label}
                disabled={inactiva}
                onClick={"onClick" in rest ? rest.onClick : undefined}
              >
                {children}
              </Button>
            )}
          </span>
        }
      />
      <TooltipContent>{inactiva ? `${label}: ${motivo}` : label}</TooltipContent>
    </Tooltip>
  )
}

function columnas(
  territorial: boolean,
  onVer: (f: FueraMatricula) => void,
  onOrientar: (f: FueraMatricula) => void,
): ColumnDef<FueraMatricula>[] {
  const c = (key: keyof FueraMatricula, label: string, cell?: (f: FueraMatricula) => ReactNode): ColumnDef<FueraMatricula> => ({
    id: key,
    accessorFn: (f) => f[key],
    meta: { label },
    header: ({ column }) => <DataTableColumnHeader column={column} title={label} />,
    cell: ({ row }) => (cell ? cell(row.original) : ((row.original[key] as ReactNode) ?? "—")),
    enableSorting: false,
  })
  return [
    c("estudiante", "Estudiante", (f) => <span className="font-medium">{f.estudiante}</span>),
    c("grado", "Grado"),
    c("municipio", "Municipio"),
    c("origen", "Origen"),
    c("situacion", "Situación", (f) => <Situaciones f={f} />),
    c("fecha", "Fecha", (f) => fecha(f.fecha)),
    c("motivo", "Motivo"),
    {
      id: "actions",
      size: 48 * 5,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const f = row.original
        return (
          <div className="flex items-center justify-end gap-1">
            <Accion label="Ver detalle" motivo={null} onClick={() => onVer(f)}>
              <EyeIcon />
            </Accion>
            <Accion
              label="Ir a la matrícula"
              motivo={
                territorial
                  ? "es del establecimiento"
                  : !(tiene(f, "RETIRADO") || liberada(f)) || !f.matriculaId
                    ? "solo con Retirado o Liberada por retiro"
                    : null
              }
              to={f.matriculaId ? paths.app.coberturaMatriculaDetalle.getHref(String(f.matriculaId)) : ""}
            >
              <FileTextIcon />
            </Accion>
            <Accion
              label="Ir a Reservas de cupo"
              motivo={
                territorial
                  ? "es del establecimiento"
                  : !(tiene(f, "SIN_CONTINUIDAD") || liberada(f))
                    ? "solo con Sin continuidad o Liberada por retiro"
                    : null
              }
              to={`${paths.app.coberturaInscritos.getHref()}?tab=reservas`}
            >
              <CalendarDotsIcon />
            </Accion>
            <Accion
              label="Ir a Redistribución"
              motivo={!territorial ? "es de la entidad territorial" : !tiene(f, "SIN_CONTINUIDAD") ? "solo con Sin continuidad" : null}
              to={`${paths.app.coberturaInscritos.getHref()}?tab=territorial&terr=redistribucion`}
            >
              <UsersIcon />
            </Accion>
            <Accion
              label="Orientar al establecimiento"
              motivo={territorial ? null : "solo la entidad territorial orienta"}
              onClick={() => onOrientar(f)}
            >
              <ChatCircleDotsIcon />
            </Accion>
          </div>
        )
      },
      enableHiding: false,
      enableSorting: false,
    },
  ]
}

/**
 * Estudiantes fuera de matrícula (C.4.FUE.1; Sección 3.9): retirados, sin
 * continuidad y sin cupo en la plataforma, para focalizar la búsqueda activa.
 * Solo datos no sensibles.
 */
// Columna de la tabla → columnas del reporte (reporting-service): se exportan solo las visibles, en su orden.
const COLUMNAS_EXPORT: Record<string, readonly string[]> = {
  estudiante: ["estudiante"],
  grado: ["grado"],
  municipio: ["municipio"],
  origen: ["origen"],
  situacion: ["situacion"],
  fecha: ["fecha"],
  motivo: ["motivo"],
}

export function FueraMatriculaInforme({ encabezado }: { encabezado: ReactNode }) {
  const { agruparFuera } = coberturaInformesReportesRoute.useSearch()
  return agruparFuera ? <FueraPorEstablecimientoInforme encabezado={encabezado} /> : <FueraPorEstudiante encabezado={encabezado} />
}

const COLUMNAS_EXPORT_EE: Record<string, readonly string[]> = {
  establecimiento: ["establecimiento"],
  estudiantes: ["estudiantes"],
  matriculados: ["matriculados"],
  porcentaje: ["porcentaje"],
}

function columnaEe(
  key: keyof FueraPorEstablecimiento,
  label: string,
  cell?: (f: FueraPorEstablecimiento) => ReactNode,
): ColumnDef<FueraPorEstablecimiento> {
  return {
    id: key,
    accessorFn: (f) => f[key],
    meta: { label },
    header: ({ column }) => <DataTableColumnHeader column={column} title={label} />,
    cell: ({ row }) => (cell ? cell(row.original) : <span className="tabular-nums">{row.original[key]}</span>),
    enableSorting: false,
  }
}

const COLUMNAS_EE = [
  columnaEe("establecimiento", "Establecimiento", (f) => <span className="font-medium">{f.establecimiento}</span>),
  columnaEe("estudiantes", "Estudiantes"),
  columnaEe("matriculados", "Matriculados"),
  columnaEe("porcentaje", "Porcentaje", (f) =>
    f.porcentaje === null ? "—" : `${Number(f.porcentaje).toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`,
  ),
]

/** Agrupación por Establecimiento (C.4.FUE.1e): deserción (Sección 4.1) y su porcentaje sobre los matriculados del año. */
function FueraPorEstablecimientoInforme({ encabezado }: { encabezado: ReactNode }) {
  const search = coberturaInformesReportesRoute.useSearch()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const body = { ...filtrosFuera(search), PAGEINDEX: pageIndex, PAGESIZE: pageSize }
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...informesKeys.all, "fuera-matricula-establecimientos", body] as const,
    queryFn: async () => {
      const rows = await evalCol.postRows<Record<string, unknown> & { total_count: number }>(
        "/informes-reportes/fuera-matricula/establecimientos/query",
        body,
      )
      return toPaginated(rows, { pageSize, map: (r) => camelizar<FueraPorEstablecimiento>(r) })
    },
    placeholderData: keepPreviousData,
  })
  const { table } = useDataTable({
    columns: COLUMNAS_EE,
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    getRowId: (f) => String(f.establecimientoId),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-informes-fuera-matricula-ee",
  })
  publicarColumnasExport("informes-fuera-matricula-establecimientos", table, COLUMNAS_EXPORT_EE)

  return (
    <TableScreen>
      <TableScreenHeader>{encabezado}</TableScreenHeader>
      <TableScreenBody>
        {data ? (
          <p className="mb-3 text-sm font-medium tabular-nums">
            {data.totalCount === 1 ? "1 establecimiento" : `${data.totalCount} establecimientos`}
          </p>
        ) : null}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage="No hay establecimientos con matrícula para estos filtros."
        />
        {data ? (
          <Pagination
            viewOptions={<DataTableViewOptions table={table} />}
            pageIndex={pageIndex}
            pageCount={data.pageCount}
            canPrev={pageIndex > 0}
            canNext={pageIndex < data.pageCount - 1}
            onPageChange={goToPage}
            totalCount={data.totalCount}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
          />
        ) : null}
      </TableScreenBody>
    </TableScreen>
  )
}

function FueraPorEstudiante({ encabezado }: { encabezado: ReactNode }) {
  const search = coberturaInformesReportesRoute.useSearch()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const [ver, setVer] = useState<FueraMatricula | null>(null)
  const [orientar, setOrientar] = useState<FueraMatricula | null>(null)
  const { data: territorial } = useContextoTerritorialQuery()
  const body = { ...filtrosFuera(search), PAGEINDEX: pageIndex, PAGESIZE: pageSize }
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...informesKeys.all, "fuera-matricula", body] as const,
    queryFn: async () => {
      const rows = await evalCol.postRows<Record<string, unknown> & { total_count: number }>("/informes-reportes/fuera-matricula/query", body)
      return toPaginated(rows, { pageSize, map: (r) => camelizar<FueraMatricula>(r) })
    },
    placeholderData: keepPreviousData,
  })
  const { table } = useDataTable({
    columns: columnas(Boolean(territorial), setVer, setOrientar),
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    getRowId: (f) => f.clave,
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-informes-fuera-matricula",
  })
  publicarColumnasExport("informes-fuera-matricula", table, COLUMNAS_EXPORT)

  return (
    <TableScreen>
      <TableScreenHeader>{encabezado}</TableScreenHeader>
      <TableScreenBody>
        {data ? (
          <p className="mb-3 text-sm font-medium tabular-nums">
            {data.totalCount === 1 ? "1 estudiante" : `${data.totalCount} estudiantes`}
          </p>
        ) : null}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage="No hay estudiantes fuera de matrícula para estos filtros."
        />
        {data ? (
          <Pagination
            viewOptions={<DataTableViewOptions table={table} />}
            pageIndex={pageIndex}
            pageCount={data.pageCount}
            canPrev={pageIndex > 0}
            canNext={pageIndex < data.pageCount - 1}
            onPageChange={goToPage}
            totalCount={data.totalCount}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
          />
        ) : null}
      </TableScreenBody>
      {ver ? <DialogDetalle f={ver} onClose={() => setVer(null)} /> : null}
      {orientar ? <DialogOrientar f={orientar} onClose={() => setOrientar(null)} /> : null}
    </TableScreen>
  )
}

/** Historial de la gestión (C.4.FUE.2), del más antiguo al más reciente. */
function HistorialGestion({ clave }: { clave: string }) {
  const { data: eventos = [], isPending, error } = useHistorialFueraQuery(clave)
  if (isPending) return <SpinnerIcon className="animate-spin" />
  if (error) return <p className="text-sm text-red">{getErrorMessage(error)}</p>
  if (eventos.length === 0) return <p className="text-sm text-muted-foreground">Sin gestión registrada.</p>
  return (
    <ol className="flex flex-col gap-2 text-sm">
      {eventos.map((e) => (
        <li key={`${e.fecha}-${e.actor}-${e.texto}`}>
          <p className="text-muted-foreground">
            {fecha(e.fecha)} · {e.actor}
          </p>
          <p className="whitespace-pre-line [overflow-wrap:anywhere]">{e.texto}</p>
        </li>
      ))}
    </ol>
  )
}

/** Ver detalle (C.4.FUE.2): situaciones e historial de la gestión, sin datos sensibles ni de contacto. */
function DialogDetalle({ f, onClose }: { f: FueraMatricula; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Fuera de matrícula › {f.estudiante}</DialogTitle>
        </DialogHeader>
        <FichaDatos
          datos={[
            { etiqueta: "Estudiante", valor: f.estudiante, ancho: true },
            { etiqueta: "Grado", valor: [f.grado, f.situaciones[0]?.anio].filter(Boolean).join(" · ") || "—", ancho: true },
            { etiqueta: "Origen", valor: [f.origen, f.municipio].filter(Boolean).join(" · ") || "—", ancho: true },
          ]}
        />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Situaciones</p>
          <ul className="flex flex-col gap-2 text-sm">
            {f.situaciones.map((x) => (
              <li key={x.situacion} className="rounded-md border px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="soft" color={COLOR[x.situacion] ?? "neutral"} className="text-xs">
                    {etiqueta(x.situacion)}
                  </Badge>
                  {x.liberadaPorRetiro ? (
                    <Badge variant="soft" color="warning" className="text-xs">
                      Liberada por retiro
                    </Badge>
                  ) : null}
                  <span className="text-muted-foreground">{fecha(x.fecha)}</span>
                </div>
                <p className="mt-1">{x.motivo ?? "—"}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Historial de la gestión</p>
          <HistorialGestion clave={f.clave} />
        </div>
        <DialogFooter>
          <Button type="button" variant="fill" color="primary" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Orientar al establecimiento (C.4.FUE.3): tema Permanencia y un texto sugerido; solo la entidad territorial envía. */
function DialogOrientar({ f, onClose }: { f: FueraMatricula; onClose: () => void }) {
  const { notify } = useNotify()
  const orientar = useOrientar()
  const { data: temas = [] } = useTemasOrientacionQuery()
  // Permanencia preseleccionado (de la Lista de Valores) hasta que la persona elija otro.
  const [temaElegido, setTemaElegido] = useState(0)
  const temaId = temaElegido || temaPorValor(temas, "PERMANENCIA")
  const [texto, setTexto] = useState(
    `Seguimiento de un estudiante ${f.situaciones.map((x) => etiqueta(x.situacion).toLowerCase()).join(" y ")} del grado ${f.grado ?? ""}: por favor contacte a la familia y registre la gestión de permanencia.`,
  )
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const valido = temaId > 0 && texto.trim().length > 0 && texto.length <= 1000

  function enviar() {
    if (!f.establecimientoId) return
    setErrorEnvio(null)
    orientar.mutate(
      { establecimientoId: f.establecimientoId, motivo: null, temaId, orientacion: texto.trim() },
      {
        onSuccess: () => {
          notify("Orientación enviada al establecimiento.", { variant: "success" })
          onClose()
        },
        onError: (e) => setErrorEnvio(getErrorMessage(e)),
      },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !orientar.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Orientar al establecimiento</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            Establecimiento: <b>{f.origen}</b>
          </p>
          <ComboOpciones
            id="fue-tema"
            label="Tema"
            required
            todos={false}
            value={temaId ? String(temaId) : ""}
            options={temas.map((t) => ({ value: String(t.value), label: t.label }))}
            onChange={(v) => setTemaElegido(Number(v) || 0)}
          />
          <Field variant="outlined" className="gap-1.5">
            <FieldLabel htmlFor="fue-orientacion">
              Orientación<span data-required-mark="">*</span>
            </FieldLabel>
            <Textarea className={TEXTAREA_OUTLINED} placeholder="Agregar" kind="texto-largo" id="fue-orientacion" maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} />
            <FieldDescription>
              {texto.length} / 1000 · No incluya datos sensibles de estudiantes.
            </FieldDescription>
          </Field>
          {errorEnvio ? <p className="text-sm text-red">{errorEnvio}</p> : null}
        </div>
        <DialogFooter className="items-center">
          <span className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</span>
          <Button type="button" variant="outline" color="neutral" onClick={onClose} disabled={orientar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="button" variant="fill" color="primary" onClick={enviar} disabled={!valido || orientar.isPending}>
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Filtros del informe: Año, Grado, Municipio, Establecimiento y Situación (C.4.FUE.1). */
export function FiltrosFuera() {
  const search = coberturaInformesReportesRoute.useSearch()
  const navigate = coberturaInformesReportesRoute.useNavigate()
  const { data: opciones } = useQuery({
    queryKey: [...informesKeys.all, "fuera-matricula-opciones"] as const,
    queryFn: async () => {
      const [fila] = await evalCol.getRows<{ opciones: { establecimientos: Opcion[]; municipios: Opcion[] } }>("/informes-reportes/fuera-matricula/opciones")
      return fila?.opciones
    },
    staleTime: 5 * 60_000,
  })
  const anio = new Date().getFullYear()
  const set = (k: string, v: string) =>
    navigate({ search: (prev) => ({ ...prev, [k]: v === "" ? undefined : k === "situacionFuera" || k === "agruparFuera" ? v : Number(v), page: 0 }), replace: true })
  // Agrupar por Establecimiento: la entidad territorial y quien ve varios.
  const { data: territorial } = useContextoTerritorialQuery()
  const puedeAgrupar = Boolean(territorial) || (opciones?.establecimientos.length ?? 0) > 1
  return (
    <>
      <ComboOpciones id="fue-anio" label="Año" size="sm" value={search.anio ? String(search.anio) : ""} options={[0, 1, 2, 3].map((i) => ({ value: String(anio - i), label: String(anio - i) }))} onChange={(v) => set("anio", v)} />
      <ComboOpciones id="fue-municipio" label="Municipio" size="sm" value={search.municipio ? String(search.municipio) : ""} options={opciones?.municipios ?? []} onChange={(v) => set("municipio", v)} />
      <ComboOpciones id="fue-establecimiento" label="Establecimiento" size="sm" value={search.establecimiento ? String(search.establecimiento) : ""} options={opciones?.establecimientos ?? []} onChange={(v) => set("establecimiento", v)} />
      {search.agruparFuera ? null : (
        <ComboOpciones id="fue-situacion" label="Situación" todos="Todas" size="sm" value={search.situacionFuera ?? ""} options={SITUACIONES_FUERA} onChange={(v) => set("situacionFuera", v)} />
      )}
      {puedeAgrupar || search.agruparFuera ? (
        <ComboOpciones id="fue-agrupar" label="Agrupar por" todos="Estudiante" size="sm" value={search.agruparFuera ?? ""} options={[{ value: "ESTABLECIMIENTO", label: "Establecimiento" }]} onChange={(v) => set("agruparFuera", v)} />
      ) : null}
    </>
  )
}

interface Opcion {
  value: string
  label: string
}
