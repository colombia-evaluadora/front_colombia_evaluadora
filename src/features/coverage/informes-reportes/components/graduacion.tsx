"use no memo"

import { useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, type AccionFila } from "@/components/acciones-fila"
import { CampoArchivo } from "@/components/campo-archivo"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { DatePicker } from "@/components/date-picker"
import { TableScreen, TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { MarcoOpciones } from "@/components/marco-opciones"
import { PieDialogoGuardar } from "@/components/pie-dialogo-guardar"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  ArrowUUpLeftIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  FilePdfIcon,
  FloppyDiskIcon,
  GraduationCapIcon,
  ListChecksIcon,
  PersonCheckIcon,
  SpinnerIcon,
  WarningCircleIcon,
  XCircleIcon,
  XIcon,
} from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { publicarColumnasExport } from "@/lib/columnas-export"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { coberturaInformesReportesRoute } from "@/router"
import { useAuth } from "@/features/auth/hooks/use-auth"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { fetchGrados, fetchGrupos } from "@/features/coverage/matricula/api/query/use-matricula-dependent-catalogs-query"
import { informesKeys, SOLO_CONSULTA, usePuedeOperarInformes } from "@/features/coverage/informes-reportes/api/informes"
import {
  CAUSALES_DUPLICADO,
  SITUACIONES_GRADO,
  useAnularGraduacion,
  useExpedirDuplicado,
  useGenerarDiplomas,
  useGraduacionQuery,
  useMarcarRequisito,
  useRegistrarEntrega,
  useRegistrarGrado,
  useRequisitosGradoQuery,
  type Graduando,
} from "@/features/coverage/informes-reportes/api/graduacion"

type Accion = "detalle" | "requisitos" | "registrar" | "diploma" | "entrega" | "duplicado" | "anular"
type Aviso = { id: number; message: string } | null

const fecha = (v: string | null) => (v ? v.slice(0, 10).split("-").reverse().join("/") : "—")
const nuevoAviso = (err: unknown): Aviso => ({ id: Date.now(), message: getErrorMessage(err) })


/** Anular y expedir duplicado: solo el Administrador del establecimiento (Reglas 62 y 67) o el Superadministrador. */
function useEsAdministrador() {
  const user = useAuth().user
  return Boolean(user?.isSuperAdmin || user?.roles?.includes("CEVAL-RECTOR"))
}

/** Marcar requisito y Registrar grado por lote: Administrador o Gestor administrativo del establecimiento (Regla 62). */
function useEsGestorGraduacion() {
  const user = useAuth().user
  return Boolean(
    user?.isSuperAdmin ||
      user?.roles?.some((r) => r === "CEVAL-RECTOR" || r === "CEVAL-JEFE_SISTEMA_ESTABLECIMIENTO"),
  )
}

function columnas(onAccion: (g: Graduando, a: Accion) => void, esAdministrador: boolean, puedeOperar: boolean): ColumnDef<Graduando>[] {
  const c = (key: keyof Graduando, label: string, cell?: (g: Graduando) => ReactNode, centro = false): ColumnDef<Graduando> => ({
    id: key,
    accessorFn: (g) => g[key],
    meta: { label, className: centro ? "text-center" : undefined },
    header: ({ column }) => <DataTableColumnHeader column={column} title={label} className={centro ? "justify-center" : undefined} />,
    cell: ({ row }) => (cell ? cell(row.original) : ((row.original[key] as ReactNode) ?? "—")),
    enableSorting: false,
  })
  const seleccion: ColumnDef<Graduando> = {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Seleccionar página"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={table.getIsSomePageRowsSelected()}
        onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox aria-label={`Seleccionar ${row.original.estudiante}`} checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} />
    ),
    size: 40,
    enableSorting: false,
    enableHiding: false,
  }
  return [
    ...(puedeOperar ? [seleccion] : []),
    c("documento", "Documento", (g) => <span className="tabular-nums">{g.documento}</span>),
    c("estudiante", "Estudiante", (g) => <span className="font-medium">{g.estudiante}</span>),
    c("grupo", "Grupo"),
    c("estado", "Estado", (g) => (
      <div className="flex flex-col items-start gap-1">
        <Badge variant="soft" color={g.estado === "Graduado" ? "success" : g.estado === "Cursando" ? "neutral" : "info"} className="text-xs">
          {g.estado}
        </Badge>
        {g.estado !== "Graduado" && g.cumplidos < g.requisitos ? (
          <Badge variant="soft" color="warning" className="text-xs">
            Con requisitos pendientes
          </Badge>
        ) : null}
      </div>
    )),
    c("cumplidos", "Requisitos", (g) => (
      <span className="tabular-nums" title={g.faltan ?? undefined}>
        {g.cumplidos} de {g.requisitos}
      </span>
    ), true),
    c("acta", "Acta", undefined, true),
    c("diploma", "Diploma N.º", undefined, true),
    c("entrega", "Entrega", (g) => fecha(g.entrega), true),
    {
      id: "actions",
      size: 48 * 6,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const g = row.original
        const graduado = g.estado === "Graduado"
        const accion = (id: Accion, label: string, icon: ReactNode, motivo?: string | false): AccionFila => ({
          id,
          label,
          icon,
          onSelect: () => onAccion(g, id),
          disabled: Boolean(motivo),
          motivo: motivo || null,
        })
        const operar = (id: Accion, label: string, icon: ReactNode, motivo?: string | false) =>
          accion(id, label, icon, puedeOperar ? motivo : SOLO_CONSULTA)
        return (
          <AccionesFila
            etiqueta={`Acciones de ${g.estudiante}`}
            acciones={[
              accion("detalle", "Ver detalle", <EyeIcon />),
              accion("requisitos", "Requisitos de grado", <ListChecksIcon />),
              operar("registrar", "Registrar grado", <GraduationCapIcon />, g.estado !== "Aprobado" && (graduado ? "Ya está graduado." : "Solo con la matrícula Aprobado.")),
              operar("diploma", "Generar diploma", <FilePdfIcon />, !graduado && "Solo con el estudiante Graduado."),
              operar("entrega", "Registrar entrega del diploma", <PersonCheckIcon />, !g.diplomaEmitido && "Primero genere el diploma."),
              operar("duplicado", "Expedir duplicado", <CopyIcon />, (!g.entrega || !esAdministrador) && (!g.entrega ? "Solo con el diploma entregado." : "Solo el Administrador del establecimiento.")),
              operar("anular", "Anular graduación", <ArrowUUpLeftIcon />, (!graduado || g.diplomaEmitido || !esAdministrador) && (!graduado ? "No está graduado." : g.diplomaEmitido ? "El diploma ya fue emitido." : "Solo el Administrador del establecimiento.")),
            ]}
          />
        )
      },
      enableHiding: false,
      enableSorting: false,
    },
  ]
}

/**
 * Graduación (C.4.GRA.1): matrículas Aprobado y Graduado del último grado de la Media, con sus
 * requisitos, acta, diploma y entrega. Acciones por fila y en lote (Marcar requisito, Registrar
 * grado, Generar diplomas).
 */
// Columna de la tabla → columnas del reporte (reporting-service): se exportan solo las visibles, en su orden.
const COLUMNAS_EXPORT: Record<string, readonly string[]> = {
  documento: ["documento"],
  estudiante: ["estudiante"],
  grupo: ["grupo"],
  estado: ["estado", "leyenda"],
  cumplidos: ["cumplidos", "requisitos", "faltan"],
  acta: ["acta", "fecha_grado"],
  diploma: ["diploma"],
  entrega: ["entrega"],
}

export function GraduacionInforme({ encabezado }: { encabezado: ReactNode }) {
  const search = coberturaInformesReportesRoute.useSearch()
  const { notify } = useNotify()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const { data, isPending, isError, error, refetch } = useGraduacionQuery(search, { pageIndex, pageSize })
  const [accion, setAccion] = useState<{ sel: Graduando[]; a: Accion | "marcar" } | null>(null)
  const diplomas = useGenerarDiplomas()
  const esAdministrador = useEsAdministrador()
  const esGestor = useEsGestorGraduacion()
  const puedeOperar = usePuedeOperarInformes()
  const navigate = useNavigate()
  const { table, selectedRows, hasSelection, resetSelection } = useDataTable({
    columns: columnas(
      (g, a) =>
        a === "detalle"
          ? navigate({ to: paths.app.coberturaMatriculaDetalle.getHref(g.matriculaId) })
          : a === "diploma"
            ? generarDiplomas([g])
            : setAccion({ sel: [g], a }),
      esAdministrador,
      puedeOperar,
    ),
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    getRowId: (g) => g.matriculaId,
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-informes-graduacion",
  })
  publicarColumnasExport("informes-graduacion", table, COLUMNAS_EXPORT)

  function generarDiplomas(sel: Graduando[]) {
    diplomas.mutate(
      { ids: sel.map((g) => g.matriculaId) },
      {
        onSuccess: () => notify(sel.length === 1 ? `Se generó el diploma de ${sel[0].estudiante}.` : `Se generaron ${sel.length} diplomas.`),
        onError: (err) => notify(getErrorMessage(err), { variant: "error" }),
      },
    )
  }

  const todosAprobado = selectedRows.length > 0 && selectedRows.every((g) => g.estado === "Aprobado")
  const todosGraduado = selectedRows.length > 0 && selectedRows.every((g) => g.estado === "Graduado")

  return (
    <TableScreen>
      <TableScreenHeader>{encabezado}</TableScreenHeader>
      <TableScreenBody>
        {hasSelection ? (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <span className="mr-auto font-medium">{selectedRows.length === 1 ? "1 marcada" : `${selectedRows.length} marcadas`}</span>
            {esGestor ? (
              <Button type="button" size="sm" variant="outline" color="neutral" onClick={() => setAccion({ sel: selectedRows, a: "marcar" })}>
                <ListChecksIcon data-icon="inline-start" />
                Marcar requisito
              </Button>
            ) : null}
            {esGestor && todosAprobado ? (
              <Button type="button" size="sm" variant="outline" color="neutral" onClick={() => setAccion({ sel: selectedRows, a: "registrar" })}>
                <GraduationCapIcon data-icon="inline-start" />
                Registrar grado
              </Button>
            ) : null}
            {todosGraduado ? (
              <Button type="button" size="sm" variant="outline" color="neutral" disabled={diplomas.isPending} onClick={() => generarDiplomas(selectedRows)}>
                {diplomas.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FilePdfIcon data-icon="inline-start" />}
                Generar diplomas
              </Button>
            ) : null}
            <Button type="button" size="sm" variant="ghost" color="neutral" onClick={resetSelection}>
              <XIcon data-icon="inline-start" />
              Quitar selección
            </Button>
          </div>
        ) : null}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage="No hay matrículas Aprobado ni Graduado del último grado de la Media con estos filtros."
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
      {accion?.a === "requisitos" ? <DialogRequisitos g={accion.sel[0]} onClose={() => setAccion(null)} /> : null}
      {accion?.a === "marcar" ? <DialogMarcarRequisito sel={accion.sel} onClose={() => setAccion(null)} onDone={resetSelection} /> : null}
      {accion?.a === "registrar" ? <DialogRegistrarGrado sel={accion.sel} onClose={() => setAccion(null)} onDone={resetSelection} /> : null}
      {accion?.a === "anular" ? <DialogAnular g={accion.sel[0]} onClose={() => setAccion(null)} /> : null}
      {accion?.a === "entrega" ? <DialogEntrega g={accion.sel[0]} onClose={() => setAccion(null)} /> : null}
      {accion?.a === "duplicado" ? <DialogDuplicado g={accion.sel[0]} onClose={() => setAccion(null)} /> : null}
    </TableScreen>
  )
}

/** Grupo y Situación (C.4.GRA.1); el grupo sale del último grado del período elegido. */
export function FiltrosGraduacion() {
  const search = coberturaInformesReportesRoute.useSearch()
  const navigate = coberturaInformesReportesRoute.useNavigate()
  const set = (k: string, v: string) => navigate({ search: (prev) => ({ ...prev, [k]: v || undefined, page: 0 }), replace: true })
  const { data: grupos = [] } = useQuery({
    queryKey: [...informesKeys.all, "graduacion", "grupos", search.periodo ?? "none", search.jornada ?? ""] as const,
    queryFn: async () => {
      const grados = await fetchGrados(search.periodo ?? 0)
      // Once o el Ciclo 6 de adultos: Doce y Trece son de la Normal Superior, no de la Media.
      const ultimo = grados.find((g) => g.valor === 11 || g.valor === 26)
      return ultimo ? fetchGrupos(ultimo.id, search.jornada) : []
    },
    enabled: Boolean(search.periodo),
  })
  return (
    <>
      <ComboOpciones
        id="gra-grupo"
        label="Grupo"
        todos="Todos"
        size="sm"
        value={search.grupo ?? ""}
        options={grupos.map((g) => ({ value: g.codigo, label: g.codigo }))}
        onChange={(v) => set("grupo", v)}
      />
      <ComboOpciones id="gra-situacion" label="Situación" todos="Todas" size="sm" value={search.situacionGrado ?? ""} options={SITUACIONES_GRADO} onChange={(v) => set("situacionGrado", v)} />
    </>
  )
}

function Pie({
  pendiente,
  disabled,
  onCancel,
  onOk,
  label,
  icono,
  cambios,
  obligatorios = true,
}: {
  pendiente: boolean
  disabled?: boolean
  onCancel: () => void
  onOk: () => void
  label: string
  icono: ReactNode
  /** Sin cambios: «Cerrar» y el primario deshabilitado. */
  cambios: boolean
  obligatorios?: boolean
}) {
  return (
    <PieDialogoGuardar
      cambios={cambios}
      onCerrar={onCancel}
      accion={label}
      icono={icono}
      onAccion={onOk}
      pendiente={pendiente}
      deshabilitado={disabled}
      nota={obligatorios}
    />
  )
}

function Texto({ id, label, value, onChange, max, min = 0, required = false }: { id: string; label: string; value: string; onChange: (v: string) => void; max: number; min?: number; required?: boolean }) {
  const n = value.trim().length
  const invalido = (required || n > 0) && (n < min || n > max)
  return (
    <Field variant="outlined" className="gap-1.5" data-invalid={invalido || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required ? <span data-required-mark="">*</span> : null}
      </FieldLabel>
      <Textarea className={TEXTAREA_OUTLINED} placeholder="Agregar" kind="texto-largo" id={id} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} rows={3} />
      <div className="flex justify-between gap-2">
        <FieldDescription className={cn(invalido && "text-red")}>{min > 0 ? `Entre ${min} y ${max} caracteres.` : ""}</FieldDescription>
        <span className="text-xs text-muted-foreground tabular-nums">
          {value.length} / {max}
        </span>
      </div>
    </Field>
  )
}

/** Requisitos de grado (C.4.GRA.3): los del sistema en solo lectura y los que se marcan. */
function DialogRequisitos({ g, onClose }: { g: Graduando; onClose: () => void }) {
  const { notify } = useNotify()
  const { data = [], isPending } = useRequisitosGradoQuery(g.matriculaId)
  const marcar = useMarcarRequisito()
  const puedeOperar = usePuedeOperarInformes()
  const [cambios, setCambios] = useState<Record<string, boolean>>({})
  const [aviso, setAviso] = useState<Aviso>(null)

  async function guardar() {
    try {
      for (const [codigo, cumplido] of Object.entries(cambios)) {
        await marcar.mutateAsync({ ids: [g.matriculaId], codigo, cumplido })
      }
      notify(`Se guardaron los requisitos de ${g.estudiante}.`)
      onClose()
    } catch (err) {
      setAviso(nuevoAviso(err))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !marcar.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Requisitos de grado</DialogTitle>
          <DialogDescription>
            {g.estudiante} · {g.grupo} · {g.estado}
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        {isPending ? (
          <SpinnerIcon className="mx-auto animate-spin" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-1.5 font-medium">Requisito</th>
                <th className="py-1.5 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r) => {
                const cumplido = cambios[r.codigo] ?? r.cumplido
                return (
                  <tr key={r.codigo} className="border-b last:border-0">
                    <td className="py-2">{r.nombre}</td>
                    <td className="py-2">
                      {r.delSistema ? (
                        <span className="flex items-center gap-2">
                          <Badge variant="soft" color={r.cumplido ? "success" : "warning"} className="text-xs">
                            {r.cumplido ? "Cumplido" : "Pendiente"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{r.detalle}</span>
                        </span>
                      ) : (
                        <label className="flex items-center gap-2">
                          <Switch
                            checked={cumplido}
                            disabled={g.estado === "Graduado" || !puedeOperar}
                            onCheckedChange={(v) => setCambios((c) => ({ ...c, [r.codigo]: v }))}
                          />
                          <span>{cumplido ? "Cumplido" : "Pendiente"}</span>
                        </label>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        {g.estado === "Graduado" ? (
          <p className="text-xs text-muted-foreground">La matrícula está Graduado: sus requisitos son de solo lectura.</p>
        ) : null}
        <Pie pendiente={marcar.isPending} cambios={Object.keys(cambios).length > 0} onCancel={onClose} onOk={guardar} label="Guardar" icono={<FloppyDiskIcon data-icon="inline-start" />} obligatorios={false} />
      </DialogContent>
    </Dialog>
  )
}

/** Marcar requisito en lote: un requisito que se marca, Cumplido o Pendiente, para las marcadas. */
function DialogMarcarRequisito({ sel, onClose, onDone }: { sel: Graduando[]; onClose: () => void; onDone: () => void }) {
  const { notify } = useNotify()
  const marcar = useMarcarRequisito()
  const { data: requisitos = [] } = useRequisitosGradoQuery(sel[0].matriculaId)
  const manuales = requisitos.filter((r) => !r.delSistema).map((r) => ({ value: r.codigo, label: r.nombre }))
  const graduadas = sel.filter((g) => g.estado === "Graduado").length
  const [codigo, setCodigo] = useState("")
  const [cumplido, setCumplido] = useState(true)
  const [aviso, setAviso] = useState<Aviso>(null)
  return (
    <Dialog open onOpenChange={(o) => !o && !marcar.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Marcar requisito</DialogTitle>
          <DialogDescription>{sel.length === 1 ? "1 matrícula marcada" : `${sel.length} matrículas marcadas`}</DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        {graduadas ? (
          <p className="text-sm text-red">
            Hay {graduadas === 1 ? "1 matrícula Graduado" : `${graduadas} matrículas Graduado`} entre las marcadas: sus requisitos no se modifican.
            Quítelas de la selección.
          </p>
        ) : null}
        <ComboOpciones id="gra-marcar-req" label="Requisito" required todos="" value={codigo} options={manuales} onChange={setCodigo} />
        <MarcoOpciones id="gra-marcar-estado" label="Estado">
          <RadioGroup value={cumplido ? "S" : "N"} onValueChange={(v) => setCumplido(v === "S")} className="flex gap-x-5">
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="S" />
              Cumplido
            </label>
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="N" />
              Pendiente
            </label>
          </RadioGroup>
        </MarcoOpciones>
        <Pie
          pendiente={marcar.isPending}
          disabled={!codigo || graduadas > 0}
          cambios={codigo !== "" || !cumplido}
          onCancel={onClose}
          label="Marcar"
          icono={<CheckIcon data-icon="inline-start" />}
          onOk={() =>
            marcar.mutate(
              { ids: sel.map((g) => g.matriculaId), codigo, cumplido },
              {
                onSuccess: () => {
                  notify(`Se marcó el requisito en ${sel.length === 1 ? "1 matrícula" : `${sel.length} matrículas`}.`)
                  onDone()
                  onClose()
                },
                onError: (err) => setAviso(nuevoAviso(err)),
              },
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}

/** Registrar grado (C.4.GRA.7): una fecha, acta, modalidad y observación para todas; quien no cumple sigue Aprobado. */
function DialogRegistrarGrado({ sel, onClose, onDone }: { sel: Graduando[]; onClose: () => void; onDone: () => void }) {
  const { notify } = useNotify()
  const registrar = useRegistrarGrado()
  const [fechaGrado, setFechaGrado] = useState<Date | undefined>(new Date())
  const [hoy] = useState(() => new Date().toDateString())
  const [acta, setActa] = useState("")
  const [modalidad, setModalidad] = useState<"CEREMONIA" | "VENTANILLA">("CEREMONIA")
  const [observacion, setObservacion] = useState("")
  const [aviso, setAviso] = useState<Aviso>(null)
  const noCumplen = sel.filter((g) => g.cumplidos < g.requisitos)
  const valido = Boolean(fechaGrado) && acta.trim().length > 0 && acta.trim().length <= 30

  return (
    <Dialog open onOpenChange={(o) => !o && !registrar.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar grado</DialogTitle>
          <DialogDescription>{sel.map((g) => g.estudiante).join(" · ")}</DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        {noCumplen.length ? (
          <div className="rounded-md border border-yellow-stroke bg-yellow-22 p-3 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <WarningCircleIcon />
              No cumplen los requisitos de grado y no se graduarán:
            </p>
            <ul className="mt-1 list-disc pl-6">
              {noCumplen.map((g) => (
                <li key={g.matriculaId}>
                  <span className="font-semibold">{g.estudiante}</span> — {g.faltan}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field variant="outlined" className="gap-1.5">
            <FieldLabel htmlFor="gra-fecha">
              Fecha de grado<span data-required-mark="">*</span>
            </FieldLabel>
            <DatePicker id="gra-fecha" value={fechaGrado} onChange={setFechaGrado} maxDate={new Date()} />
          </Field>
          <Field variant="outlined" className="gap-1.5">
            <FieldLabel htmlFor="gra-acta">
              Número de acta<span data-required-mark="">*</span>
            </FieldLabel>
            <Input placeholder="Agregar" id="gra-acta" kind="texto"variant="outlined" maxLength={30} value={acta} onChange={(e) => setActa(e.target.value)} />
            <span className="self-end text-xs text-muted-foreground tabular-nums">{acta.length} / 30</span>
          </Field>
        </div>
        <MarcoOpciones id="gra-modalidad" label="Modalidad" required>
          <RadioGroup value={modalidad} onValueChange={(v) => setModalidad(v as "CEREMONIA" | "VENTANILLA")} className="flex gap-x-5">
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="CEREMONIA" />
              Ceremonia
            </label>
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="VENTANILLA" />
              Ventanilla
            </label>
          </RadioGroup>
        </MarcoOpciones>
        <Texto id="gra-obs" label="Observación" value={observacion} onChange={setObservacion} max={500} />
        <Pie
          pendiente={registrar.isPending}
          disabled={!valido || noCumplen.length === sel.length}
          cambios={acta.trim() !== "" || observacion.trim() !== "" || modalidad !== "CEREMONIA" || fechaGrado?.toDateString() !== hoy}
          onCancel={onClose}
          label="Registrar grado"
          icono={<GraduationCapIcon data-icon="inline-start" />}
          onOk={() =>
            registrar.mutate(
              { ids: sel.map((g) => g.matriculaId), fecha: fechaGrado as Date, acta, modalidad, observacion },
              {
                onSuccess: (filas) => {
                  const n = filas.filter((f) => f.graduado).length
                  notify(n === 1 ? "Se registró el grado de 1 estudiante." : `Se registró el grado de ${n} estudiantes.`)
                  onDone()
                  onClose()
                },
                onError: (err) => setAviso(nuevoAviso(err)),
              },
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}

/** Anular graduación (C.4.GRA.4): con motivo, mientras no se haya emitido el diploma. */
function DialogAnular({ g, onClose }: { g: Graduando; onClose: () => void }) {
  const { notify } = useNotify()
  const anular = useAnularGraduacion()
  const [motivo, setMotivo] = useState("")
  const [aviso, setAviso] = useState<Aviso>(null)
  const n = motivo.trim().length
  return (
    <Dialog open onOpenChange={(o) => !o && !anular.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningCircleIcon className="text-red" />
            Anular graduación — {g.estudiante}
          </DialogTitle>
          <DialogDescription>La matrícula vuelve a Aprobado y se quita su fecha de grado y su acta. Úselo solo para corregir un grado registrado por error.</DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        <Texto id="gra-motivo" label="Motivo" value={motivo} onChange={setMotivo} min={10} max={500} required />
        <Pie
          pendiente={anular.isPending}
          disabled={n < 10 || n > 500}
          cambios={motivo.trim() !== ""}
          onCancel={onClose}
          label="Anular graduación"
          icono={<XCircleIcon data-icon="inline-start" />}
          onOk={() =>
            anular.mutate(
              { id: g.matriculaId, motivo },
              {
                onSuccess: () => {
                  notify(`Se anuló la graduación de ${g.estudiante}.`)
                  onClose()
                },
                onError: (err) => setAviso(nuevoAviso(err)),
              },
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}

/** Registrar entrega del diploma (C.4.GRA.5): fecha y quién lo recibe. */
function DialogEntrega({ g, onClose }: { g: Graduando; onClose: () => void }) {
  const { notify } = useNotify()
  const entrega = useRegistrarEntrega()
  const [fechaEntrega, setFechaEntrega] = useState<Date | undefined>(new Date())
  const [hoy] = useState(() => new Date().toDateString())
  const [recibe, setRecibe] = useState<"GRADUADO" | "AUTORIZADO">("GRADUADO")
  const [nombre, setNombre] = useState("")
  const [documento, setDocumento] = useState("")
  const [observacion, setObservacion] = useState("")
  const [aviso, setAviso] = useState<Aviso>(null)
  const valido = Boolean(fechaEntrega) && (recibe === "GRADUADO" || (nombre.trim() && documento.trim()))
  return (
    <Dialog open onOpenChange={(o) => !o && !entrega.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar entrega del diploma</DialogTitle>
          <DialogDescription>
            {g.estudiante} · Diploma N.º {g.diploma}
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        <Field variant="outlined" className="gap-1.5">
          <FieldLabel htmlFor="gra-entrega-fecha">
            Fecha de entrega<span data-required-mark="">*</span>
          </FieldLabel>
          <DatePicker id="gra-entrega-fecha" value={fechaEntrega} onChange={setFechaEntrega} maxDate={new Date()} />
        </Field>
        <MarcoOpciones id="gra-recibe" label="Recibe" required>
          <RadioGroup value={recibe} onValueChange={(v) => setRecibe(v as "GRADUADO" | "AUTORIZADO")} className="flex gap-x-5">
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="GRADUADO" />
              El graduado
            </label>
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="AUTORIZADO" />
              Un autorizado
            </label>
          </RadioGroup>
        </MarcoOpciones>
        {recibe === "AUTORIZADO" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field variant="outlined" className="gap-1.5">
              <FieldLabel htmlFor="gra-aut-nombre">
                Nombre del autorizado<span data-required-mark="">*</span>
              </FieldLabel>
              <Input placeholder="Agregar" id="gra-aut-nombre" kind="nombre"variant="outlined" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </Field>
            <Field variant="outlined" className="gap-1.5">
              <FieldLabel htmlFor="gra-aut-doc">
                Documento<span data-required-mark="">*</span>
              </FieldLabel>
              <Input placeholder="Agregar" id="gra-aut-doc" kind="documento-alfanumerico"variant="outlined" maxLength={30} value={documento} onChange={(e) => setDocumento(e.target.value)} />
            </Field>
          </div>
        ) : null}
        <Texto id="gra-entrega-obs" label="Observación" value={observacion} onChange={setObservacion} max={500} />
        <Pie
          pendiente={entrega.isPending}
          disabled={!valido}
          cambios={recibe !== "GRADUADO" || nombre.trim() !== "" || documento.trim() !== "" || observacion.trim() !== "" || fechaEntrega?.toDateString() !== hoy}
          onCancel={onClose}
          label="Registrar entrega"
          icono={<CheckIcon data-icon="inline-start" />}
          onOk={() =>
            entrega.mutate(
              { id: g.matriculaId, fecha: fechaEntrega as Date, recibe, nombre, documento, observacion },
              {
                onSuccess: () => {
                  notify(`Se registró la entrega del diploma de ${g.estudiante}.`)
                  onClose()
                },
                onError: (err) => setAviso(nuevoAviso(err)),
              },
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}

/** Expedir duplicado del diploma (C.4.GRA.6): causal, soporte obligatorio, fecha y observación. */
function DialogDuplicado({ g, onClose }: { g: Graduando; onClose: () => void }) {
  const { notify } = useNotify()
  const duplicado = useExpedirDuplicado()
  const [causal, setCausal] = useState("")
  const [soporte, setSoporte] = useState<File | null>(null)
  const [fechaExp, setFechaExp] = useState<Date | undefined>(new Date())
  const [hoyExp] = useState(() => new Date().toDateString())
  const [observacion, setObservacion] = useState("")
  const [aviso, setAviso] = useState<Aviso>(null)
  const ayuda = CAUSALES_DUPLICADO.find((c) => c.value === causal)
  const hoy = new Date().toLocaleDateString("es-CO")
  return (
    <Dialog open onOpenChange={(o) => !o && !duplicado.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Expedir duplicado del diploma</DialogTitle>
          <DialogDescription>
            {g.estudiante} · Diploma N.º {g.diploma} · entregado el {fecha(g.entrega)}
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
        <MarcoOpciones id="gra-causal" label="Causal" required>
          <RadioGroup value={causal} onValueChange={(v) => setCausal(String(v))} className="grid gap-2 sm:grid-cols-2">
            {CAUSALES_DUPLICADO.map((c) => (
              <label key={c.value} className="flex items-center gap-2 text-sm">
                <RadioGroupItem value={c.value} />
                {c.label}
              </label>
            ))}
          </RadioGroup>
        </MarcoOpciones>
        <CampoArchivo
          id="gra-soporte"
          label="Soporte"
          required
          archivo={soporte}
          onChange={setSoporte}
          accept=".pdf,image/*"
          descripcion={ayuda ? `${ayuda.label}: ${ayuda.soporte}.` : "Elija la causal para saber qué soporte adjuntar."}
        />
        <Field variant="outlined" className="gap-1.5">
          <FieldLabel htmlFor="gra-dup-fecha">
            Fecha de expedición<span data-required-mark="">*</span>
          </FieldLabel>
          <DatePicker id="gra-dup-fecha" value={fechaExp} onChange={setFechaExp} maxDate={new Date()} />
        </Field>
        <Texto id="gra-dup-obs" label="Observación" value={observacion} onChange={setObservacion} max={500} />
        <p className="text-xs text-muted-foreground">
          El duplicado lleva la leyenda «DUPLICADO — expedido el {fechaExp ? fechaExp.toLocaleDateString("es-CO") : hoy}»; el diploma anterior queda Reemplazado en la verificación.
        </p>
        <Pie
          pendiente={duplicado.isPending}
          disabled={!causal || !soporte || !fechaExp}
          cambios={causal !== "" || soporte != null || observacion.trim() !== "" || fechaExp?.toDateString() !== hoyExp}
          onCancel={onClose}
          label="Expedir duplicado"
          icono={<CopyIcon data-icon="inline-start" />}
          onOk={() =>
            duplicado.mutate(
              { id: g.matriculaId, causal, soporte: soporte as File, fecha: fechaExp as Date, observacion },
              {
                onSuccess: () => {
                  notify(`Se expidió el duplicado del diploma de ${g.estudiante}. Genérelo desde la fila para imprimirlo.`)
                  onClose()
                },
                onError: (err) => setAviso(nuevoAviso(err)),
              },
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}
