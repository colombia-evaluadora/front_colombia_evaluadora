"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Link, useNavigate } from "@tanstack/react-router"

import { DataTable } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeBanner } from "@/components/notice/notice-banner"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadList,
  FileUploadTrigger,
} from "@/components/ui/file-upload"
import {
  ArrowLeftIcon,
  CheckIcon,
  FileDownloadOutlinedIcon,
  FileUploadOutlinedIcon,
  XIcon,
} from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Stepper } from "@/components/ui/stepper"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider } from "@/hooks/use-table-pagination"
import { coberturaMatriculaImportarRoute } from "@/router"

import {
  TIPO_IMPORTACION_SLUG,
  TITULO_IMPORTACION,
  descargarErrores,
  descargarPlantilla,
  useConfirmarImportacion,
  usePeriodosImportacionQuery,
  useValidarImportacion,
  type Diferencia,
  type FilaValidacion,
  type ResultadoFila,
  type ResultadoImportacion,
  type TipoImportacion,
  type Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import {
  Paginas,
  usePaginado,
} from "@/features/coverage/inscripcion-reservas/components/table/paginado-territorial"

const RESULTADO_UI: Record<ResultadoFila, { label: string; color: "success" | "neutral" | "warning" | "destructive" | "info" }> = {
  NUEVO: { label: "Nuevo", color: "success" },
  SIN_CAMBIOS: { label: "Sin cambios", color: "neutral" },
  CON_DIFERENCIAS: { label: "Con diferencias", color: "warning" },
  CON_ERROR: { label: "Con error", color: "destructive" },
  CONCUERDA: { label: "Concuerda", color: "success" },
  DISCORDANTE: { label: "Discordante", color: "warning" },
  SOLO_SIMAT: { label: "Solo en el SIMAT", color: "info" },
  SOLO_PLATAFORMA: { label: "Solo en la plataforma", color: "neutral" },
}

const RESUMEN: Record<"PLATAFORMA" | "SIMAT", ResultadoFila[]> = {
  PLATAFORMA: ["NUEVO", "SIN_CAMBIOS", "CON_DIFERENCIAS", "CON_ERROR"],
  SIMAT: ["CONCUERDA", "DISCORDANTE", "SOLO_SIMAT", "CON_ERROR", "SOLO_PLATAFORMA"],
}

// .txt: el SIMAT descarga la matrícula como texto separado por «;».
const ACCEPT = ".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain"
const MAX_MB = 20
const kb = (b: number) => `${Math.max(1, Math.round(b / 1024)).toLocaleString("es-CO")} KB`
const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString("es-CO")} ${n === 1 ? uno : varios}`

/** Asistente de una importación (C.1.IMP.2 a 6, 8 a 9a y 10 a 12). */
export function ImportarPage() {
  const { tipo: slug } = coberturaMatriculaImportarRoute.useParams()
  const tipo = TIPO_IMPORTACION_SLUG[slug as keyof typeof TIPO_IMPORTACION_SLUG] ?? "MATRICULAS"
  // `key`: cambiar de tipo reinicia el asistente.
  return <Asistente key={tipo} tipo={tipo} />
}

function Asistente({ tipo }: { tipo: TipoImportacion }) {
  const [validacion, setValidacion] = useState<Validacion | null>(null)
  const [revisando, setRevisando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null)

  // La revisión solo existe con diferencias que decidir y para quien ve los datos (C.1.IMP.9a, 11).
  const conRevision = tipo !== "SIMAT" && (validacion?.veSensible ?? true)
  const pasos = conRevision
    ? ["Archivo", "Validación previa", "Revisión", "Resultado"]
    : ["Archivo", "Validación previa", "Resultado"]
  const paso = resultado ? pasos.length - 1 : revisando ? 2 : validacion ? 1 : 0

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>{TITULO_IMPORTACION[tipo]}</TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-6">
          <Stepper steps={pasos} currentStep={paso} />
          {resultado && validacion ? (
            <PasoResultado tipo={tipo} validacion={validacion} resultado={resultado} />
          ) : revisando && validacion ? (
            <PasoRevision
              validacion={validacion}
              volver={() => setRevisando(false)}
              onConfirmado={setResultado}
            />
          ) : validacion ? (
            <PasoValidacion
              tipo={tipo}
              validacion={validacion}
              conRevision={conRevision}
              volver={() => setValidacion(null)}
              continuar={() => setRevisando(true)}
              onConfirmado={setResultado}
            />
          ) : (
            <PasoArchivo tipo={tipo} onValidado={setValidacion} />
          )}
        </div>
      </TableScreenBody>
    </TableScreen>
  )
}

// --- Paso 1: archivo -----------------------------------------------------------------

function PasoArchivo({ tipo, onValidado }: { tipo: TipoImportacion; onValidado: (v: Validacion) => void }) {
  const conPeriodo = tipo !== "SIMAT"
  const { data: periodos = [] } = usePeriodosImportacionQuery(conPeriodo)
  const [periodo, setPeriodo] = useState("")
  const [archivos, setArchivos] = useState<File[]>([])
  const [rechazo, setRechazo] = useState<string | null>(null)
  const validar = useValidarImportacion()
  const archivo = archivos[0]
  const listo = Boolean(archivo) && (!conPeriodo || Boolean(periodo))

  return (
    <>
      <TableScreenToolbar>
        <Button
          render={<Link to={paths.app.coberturaMatriculaImportaciones.getHref()} />}
          nativeButton={false}
          variant="outline"
          color="neutral"
        >
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <TableScreenActions>
          <Button variant="outline" color="neutral" onClick={() => descargarPlantilla(tipo)}>
            <FileDownloadOutlinedIcon data-icon="inline-start" />
            Descargar plantilla
          </Button>
          <Button
            disabled={!listo || validar.isPending}
            onClick={() =>
              validar.mutate(
                { tipo, periodo: conPeriodo ? periodo : null, archivo },
                { onSuccess: onValidado },
              )
            }
          >
            {validar.isPending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            Validar archivo
          </Button>
        </TableScreenActions>
      </TableScreenToolbar>

      <div className="grid gap-4 md:max-w-xl">
        {conPeriodo && (
          <div className="grid gap-1">
            <MatriculaSelectField
              id="importar-periodo"
              label="Período Académico"
              required
              value={periodo}
              onChange={setPeriodo}
              options={periodos.map((p) => p.clave)}
              labelFor={(c) => periodos.find((p) => p.clave === c)?.nombre ?? c}
              description="Solo períodos Abiertos. El sistema no supone el período en curso."
            />
            <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          </div>
        )}
        {tipo === "BARRERAS" && (
          <p className="text-sm text-muted-foreground">
            La barrera se guarda en la matrícula del período: importe primero las matrículas.
          </p>
        )}
        {tipo === "SIMAT" && (
          <p className="text-sm text-muted-foreground">
            Cargue el reporte de matrícula contratada que descarga del SIMAT. No crea ni modifica matrículas ni
            reservas: guarda una foto con su fecha para la concordancia de registros.
          </p>
        )}
        <ErrorNoticeBanner error={validar.error} />
        <NoticeBanner
          notice={rechazo ? { id: 1, message: rechazo } : null}
          onClose={() => setRechazo(null)}
          variant="error"
        />
        <FileUpload
          value={archivos}
          onValueChange={(f) => {
            setRechazo(null)
            validar.reset()
            setArchivos(f)
          }}
          accept={ACCEPT}
          maxFiles={1}
          maxSize={MAX_MB * 1024 * 1024}
          onFileReject={(_, message) => setRechazo(message)}
        >
          {!archivo && (
            <FileUploadDropzone className="flex flex-col items-center gap-2 p-8 text-sm text-muted-foreground">
              Arrastre aquí el archivo .xlsx, .csv o .txt
              <FileUploadTrigger render={<Button type="button" variant="outline" color="neutral" />}>
                <FileUploadOutlinedIcon data-icon="inline-start" />
                Seleccionar archivo
              </FileUploadTrigger>
            </FileUploadDropzone>
          )}
          <FileUploadList>
            {archivos.map((f) => (
              <FileUploadItem key={f.name} value={f}>
                <FileUploadItemPreview />
                <FileUploadItemMetadata />
                <FileUploadItemDelete />
              </FileUploadItem>
            ))}
          </FileUploadList>
        </FileUpload>
        {archivo && !validar.error && (
          <p className="text-sm text-muted-foreground">Listo para validar. Todavía no se guarda nada.</p>
        )}
      </div>
    </>
  )
}

// --- Paso 2: validación previa -------------------------------------------------------

function Resumen({ items }: { items: { label: string; valor: number; nota?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {items.map((i) => (
        <div key={i.label} className="rounded-md border p-3">
          <div className="text-sm text-muted-foreground">{i.label}</div>
          <div className="text-2xl font-semibold tabular-nums">{i.valor.toLocaleString("es-CO")}</div>
          {i.nota && <div className="text-xs text-muted-foreground">{i.nota}</div>}
        </div>
      ))}
    </div>
  )
}

function columnasValidacion(tipo: TipoImportacion, veCondicion: boolean): ColumnDef<FilaValidacion>[] {
  const texto = (v: string | null | undefined) => <span className="whitespace-normal">{v || "—"}</span>
  const resultado: ColumnDef<FilaValidacion> = {
    id: "resultado",
    accessorFn: (r) => r.resultado,
    header: "Resultado",
    meta: { label: "Resultado" },
    cell: ({ row }) => {
      const ui = RESULTADO_UI[row.original.resultado]
      const motivo = row.original.resultado === "DISCORDANTE" && row.original.detalle
      return (
        <Badge variant="soft" color={ui.color} className="text-xs font-medium tracking-normal">
          {motivo ? `${ui.label}: ${motivo.toLowerCase()}` : ui.label}
        </Badge>
      )
    },
  }
  const documento: ColumnDef<FilaValidacion> = {
    id: "documento",
    accessorFn: (r) => r.documento,
    header: "Documento",
    meta: { label: "Documento" },
    cell: ({ row }) => <span className="tabular-nums">{row.original.documento}</span>,
  }
  const estudiante: ColumnDef<FilaValidacion> = {
    id: "estudiante",
    accessorFn: (r) => r.estudiante,
    header: "Estudiante",
    meta: { label: "Estudiante" },
    cell: ({ row }) => (
      <div className="whitespace-normal">
        <div>{row.original.estudiante}</div>
        {row.original.advertencia && (
          <Badge variant="soft" color="warning" className="text-xs font-medium tracking-normal">
            Con advertencia
          </Badge>
        )}
      </div>
    ),
  }
  if (tipo === "SIMAT") {
    return [
      documento,
      estudiante,
      { id: "simat", accessorFn: (r) => r.segunSimat, header: "Según el SIMAT", meta: { label: "Según el SIMAT" }, cell: ({ row }) => texto(row.original.segunSimat ?? (row.original.resultado === "CON_ERROR" ? row.original.detalle : null)) },
      { id: "plataforma", accessorFn: (r) => r.segunPlataforma, header: "Según la plataforma", meta: { label: "Según la plataforma" }, cell: ({ row }) => texto(row.original.segunPlataforma) },
      resultado,
    ]
  }
  return [
    {
      id: "fila",
      accessorFn: (r) => r.fila,
      header: () => <span className="block text-center">Fila</span>,
      meta: { label: "Fila" },
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.fila ?? "—"}</span>,
    },
    documento,
    estudiante,
    ...(veCondicion
      ? [
          {
            id: "condicion",
            accessorFn: (r: FilaValidacion) => r.condicion,
            header: "Condición especial",
            meta: { label: "Condición especial" },
            cell: ({ row }: { row: { original: FilaValidacion } }) => texto(row.original.condicion),
          } as ColumnDef<FilaValidacion>,
        ]
      : []),
    resultado,
    {
      id: "detalle",
      accessorFn: (r) => r.detalle,
      header: "Detalle",
      meta: { label: "Detalle" },
      cell: ({ row }) => texto(row.original.advertencia ?? row.original.detalle),
    },
  ]
}

function TablaPaginada<T>({
  filas,
  columns,
  getRowId,
  emptyMessage,
}: {
  filas: T[]
  columns: ColumnDef<T>[]
  getRowId: (r: T) => string
  emptyMessage: string
}) {
  const p = usePaginado(filas)
  const { table } = useDataTable({
    ...p.pagination,
    columns,
    data: p.pagina,
    pageCount: p.pageCount,
    getRowId,
  })
  return (
    <>
      <DataTable table={table} isPending={false} isError={false} onRetry={() => undefined} emptyMessage={emptyMessage} />
      <Paginas p={p} />
    </>
  )
}

function PasoValidacion({
  tipo,
  validacion: v,
  conRevision,
  volver,
  continuar,
  onConfirmado,
}: {
  tipo: TipoImportacion
  validacion: Validacion
  conRevision: boolean
  volver: () => void
  continuar: () => void
  onConfirmado: (r: ResultadoImportacion) => void
}) {
  const confirmar = useConfirmarImportacion()
  const [filtro, setFiltro] = useState<ResultadoFila | null>(null)
  const errores = v.resumen.CON_ERROR ?? 0
  const simat = tipo === "SIMAT"
  const claves = RESUMEN[simat ? "SIMAT" : "PLATAFORMA"]
  const filas = filtro ? v.filas.filter((f) => f.resultado === filtro) : v.filas
  const veCondicion = tipo === "BARRERAS" && v.veSensible
  const totalArchivo = claves
    .filter((k) => k !== "SOLO_PLATAFORMA")
    .reduce((s, k) => s + (v.resumen[k] ?? 0), 0)

  return (
    <>
      <TableScreenToolbar>
        <Button variant="outline" color="neutral" onClick={volver} disabled={confirmar.isPending}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver
        </Button>
        <TableScreenActions>
          {errores > 0 && (
            <Button variant="outline" color="neutral" onClick={() => descargarErrores(v.id)}>
              <FileDownloadOutlinedIcon data-icon="inline-start" />
              Descargar errores
            </Button>
          )}
          {conRevision ? (
            <Button onClick={continuar}>
              <CheckIcon data-icon="inline-start" />
              Continuar a la revisión
            </Button>
          ) : (
            <Button
              disabled={confirmar.isPending}
              onClick={() => confirmar.mutate({ id: v.id, delArchivo: [] }, { onSuccess: onConfirmado })}
            >
              {confirmar.isPending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
              {simat ? "Confirmar carga" : "Confirmar importación"}
            </Button>
          )}
        </TableScreenActions>
      </TableScreenToolbar>

      {!v.veSensible && (
        <NoticeBanner
          notice={{
            id: 1,
            message: `Como Administrador territorial usted ve solo las cantidades y los errores. Las ${v.resumen.CON_DIFERENCIAS ?? 0} diferencias de barreras se conservan como están, sin paso de revisión, y las filas con error no se importan. La barrera de cada estudiante la ve el Profesional de orientación de su establecimiento.`,
          }}
          onClose={() => undefined}
          variant="info"
        />
      )}
      {v.columnasIgnoradas.length > 0 && (
        <NoticeBanner
          notice={{
            id: 2,
            message: `Se ignoraron ${plural(v.columnasIgnoradas.length, "columna", "columnas")} que el sistema no reconoce: ${v.columnasIgnoradas.map((c) => `«${c}»`).join(" y ")}.`,
          }}
          onClose={() => undefined}
          variant="warning"
        />
      )}
      <ErrorNoticeBanner error={confirmar.error} />

      <p className="text-sm text-muted-foreground">
        {v.archivo} · {kb(v.tamanoBytes)} · {plural(totalArchivo, "fila", "filas")}
      </p>
      <Resumen
        items={claves.map((k) => ({
          label: RESULTADO_UI[k].label,
          valor: v.resumen[k] ?? 0,
          nota: k === "NUEVO" && v.conAdvertencia ? `${v.conAdvertencia} de ellas con advertencia` : undefined,
        }))}
      />
      <p className="text-sm text-muted-foreground">
        {simat
          ? `Las ${totalArchivo.toLocaleString("es-CO")} filas del archivo se reparten en las cuatro primeras categorías; los ${(v.resumen.SOLO_PLATAFORMA ?? 0).toLocaleString("es-CO")} de «Solo en la plataforma» no están en el archivo.`
          : errores > 0
            ? `Las ${plural(errores, "fila con error no se importará", "filas con error no se importarán")}; descárguelas para corregirlas.`
            : "No hay filas con error."}
      </p>

      {v.veSensible && (
        <ToggleGroup
          value={filtro ? [filtro] : []}
          onValueChange={(val) => setFiltro((val[0] as ResultadoFila) ?? null)}
          multiple={false}
          className="flex-wrap"
        >
          {claves.map((k) => (
            <ToggleGroupItem key={k} value={k} size="sm">
              {RESULTADO_UI[k].label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <TablePaginationProvider key={filtro ?? "todos"}>
        <TablaPaginada
          filas={filas}
          columns={columnasValidacion(tipo, veCondicion)}
          getRowId={(r) => `${r.fila}-${r.documento}`}
          emptyMessage="No hay filas con ese resultado."
        />
      </TablePaginationProvider>
    </>
  )
}

// --- Paso 3: revisión de diferencias -------------------------------------------------

function PasoRevision({
  validacion: v,
  volver,
  onConfirmado,
}: {
  validacion: Validacion
  volver: () => void
  onConfirmado: (r: ResultadoImportacion) => void
}) {
  const confirmar = useConfirmarImportacion()
  // Todas parten con el dato de la plataforma (C.1.IMP.4).
  const [delArchivo, setDelArchivo] = useState<Set<string>>(new Set())
  const [aplicarTodas, setAplicarTodas] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const total = v.diferencias.length
  const n = delArchivo.size
  const datos = [...new Set(v.diferencias.map((d) => d.dato.toLowerCase()))]

  const columns: ColumnDef<Diferencia>[] = [
    { id: "documento", accessorFn: (r) => r.documento, header: "Documento", meta: { label: "Documento" }, cell: ({ row }) => <span className="tabular-nums">{row.original.documento}</span> },
    { id: "estudiante", accessorFn: (r) => r.estudiante, header: "Estudiante", meta: { label: "Estudiante" }, cell: ({ row }) => <span className="whitespace-normal">{row.original.estudiante}</span> },
    { id: "dato", accessorFn: (r) => r.dato, header: "Dato", meta: { label: "Dato" }, cell: ({ row }) => row.original.dato },
    { id: "plataforma", accessorFn: (r) => r.enPlataforma, header: "En la plataforma", meta: { label: "En la plataforma" }, cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.enPlataforma}</span> },
    { id: "archivo", accessorFn: (r) => r.enArchivo, header: "En el archivo", meta: { label: "En el archivo" }, cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.enArchivo}</span> },
    {
      id: "decision",
      accessorFn: (r) => delArchivo.has(r.id),
      header: "Dato que se guarda",
      meta: { label: "Dato que se guarda" },
      cell: ({ row }) => (
        <ToggleGroup
          value={[delArchivo.has(row.original.id) ? "ARCHIVO" : "PLATAFORMA"]}
          onValueChange={(val) => {
            const next = new Set(delArchivo)
            if (val[0] === "ARCHIVO") next.add(row.original.id)
            else if (val[0] === "PLATAFORMA") next.delete(row.original.id)
            setDelArchivo(next)
          }}
          multiple={false}
          aria-label={`Dato que se guarda — ${row.original.estudiante}, ${row.original.dato}`}
        >
          <ToggleGroupItem value="PLATAFORMA" size="sm">Plataforma</ToggleGroupItem>
          <ToggleGroupItem value="ARCHIVO" size="sm">Archivo</ToggleGroupItem>
        </ToggleGroup>
      ),
    },
  ]

  const creadas = v.resumen.NUEVO ?? 0
  const actualizadas = v.resumen.CON_DIFERENCIAS ?? 0

  return (
    <>
      <TableScreenToolbar>
        <Button variant="outline" color="neutral" onClick={volver} disabled={confirmar.isPending}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver
        </Button>
        <TableScreenActions>
          <Button onClick={() => setConfirmando(true)} disabled={confirmar.isPending}>
            <CheckIcon data-icon="inline-start" />
            Confirmar importación
          </Button>
        </TableScreenActions>
      </TableScreenToolbar>
      <ErrorNoticeBanner error={confirmar.error} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {total === 0
            ? "No hay filas con diferencias. Los vacíos se llenan solos."
            : n === 0
              ? `${plural(total, "fila con diferencias", "filas con diferencias")} · todas parten con el dato de la plataforma`
              : `${plural(total, "fila con diferencias", "filas con diferencias")} · ${n} con el dato del archivo, ${total - n} con el de la plataforma`}
        </p>
        {total > 0 && (
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" size="sm" onClick={() => setDelArchivo(new Set())}>
              Conservar todas las de la plataforma
            </Button>
            <Button variant="outline" color="neutral" size="sm" onClick={() => setAplicarTodas(true)}>
              Aplicar todas del archivo
            </Button>
          </div>
        )}
      </div>

      <TablePaginationProvider>
        <TablaPaginada
          filas={v.diferencias}
          columns={columns}
          getRowId={(r) => r.id}
          emptyMessage="No hay diferencias que decidir."
        />
      </TablePaginationProvider>

      <AlertDialog open={aplicarTodas} onOpenChange={setAplicarTodas}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Aplicar todas del archivo</AlertDialogTitle>
            <AlertDialogDescription>
              Se aplicará el dato del archivo en las {total} filas con diferencias y se sustituirán{" "}
              {datos.length > 1 ? `${datos.slice(0, -1).join(", ")} y ${datos.at(-1)}` : datos[0]} que hoy
              tiene la plataforma. Puede cambiar cualquier fila después, con su control Plataforma | Archivo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" color="neutral" onClick={() => setAplicarTodas(false)}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setDelArchivo(new Set(v.diferencias.map((d) => d.id)))
                setAplicarTodas(false)
              }}
            >
              <CheckIcon data-icon="inline-start" />
              Aplicar a las {total}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmando} onOpenChange={(o) => !confirmar.isPending && setConfirmando(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar importación</AlertDialogTitle>
            <AlertDialogDescription>
              Se crearán {plural(creadas, "estudiante", "estudiantes")} y se actualizarán {actualizadas}. No se
              deshace: lo creado se corrige o se anula como cualquier matrícula.
              {v.tipo === "MATRICULAS" &&
                " Las matrículas creadas quedan sin la autorización de tratamiento de datos del acudiente."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" color="neutral" disabled={confirmar.isPending} onClick={() => setConfirmando(false)}>
              <ArrowLeftIcon data-icon="inline-start" />
              Volver
            </Button>
            <Button
              disabled={confirmar.isPending}
              onClick={() =>
                confirmar.mutate(
                  { id: v.id, delArchivo: [...delArchivo] },
                  {
                    onSuccess: (r) => {
                      setConfirmando(false)
                      onConfirmado(r)
                    },
                    onError: () => setConfirmando(false),
                  },
                )
              }
            >
              {confirmar.isPending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
              Confirmar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// --- Último paso: resultado ----------------------------------------------------------

function PasoResultado({
  tipo,
  validacion: v,
  resultado: r,
}: {
  tipo: TipoImportacion
  validacion: Validacion
  resultado: ResultadoImportacion
}) {
  const navigate = useNavigate()
  const simat = tipo === "SIMAT"
  const comparadas = (r.concuerdan ?? 0) + (r.discordantes ?? 0) + (r.soloSimat ?? 0)
  const mensaje = simat
    ? `Carga guardada con fecha ${r.fecha ? r.fecha.split("-").reverse().join("/") : ""}: ${comparadas} de las ${comparadas + r.rechazadas} filas del archivo comparadas; ${r.rechazadas} con error.`
    : `Importación terminada: ${plural(r.creadas + r.actualizadas, "estudiante cargado", "estudiantes cargados")}.`

  return (
    <>
      <TableScreenToolbar>
        <span />
        <TableScreenActions>
          <Button
            variant="outline"
            color="neutral"
            onClick={() => navigate({ to: paths.app.coberturaMatriculaImportaciones.getHref() })}
          >
            Ver importaciones
          </Button>
          <Button onClick={() => navigate({ to: paths.app.coberturaMatricula.getHref() })}>
            Ir a Matrícula
          </Button>
        </TableScreenActions>
      </TableScreenToolbar>
      <NoticeBanner notice={{ id: 3, message: mensaje }} onClose={() => undefined} variant="success" />
      <Resumen
        items={
          simat
            ? [
                { label: "Concuerdan", valor: r.concuerdan ?? 0 },
                { label: "Discordantes", valor: r.discordantes ?? 0 },
                { label: "Solo en el SIMAT", valor: r.soloSimat ?? 0 },
                { label: "Solo en la plataforma", valor: r.soloPlataforma ?? 0 },
              ]
            : [
                { label: "Creadas", valor: r.creadas },
                { label: "Actualizadas", valor: r.actualizadas },
                { label: "Sin cambios", valor: r.sinCambios },
                { label: "Rechazadas", valor: r.rechazadas },
              ]
        }
      />
      {r.rechazadas > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Button variant="outline" color="neutral" onClick={() => descargarErrores(v.id)}>
            <FileDownloadOutlinedIcon data-icon="inline-start" />
            Descargar errores
          </Button>
          {r.rechazadas === 1
            ? `1 fila no se ${simat ? "comparó" : "cargó"}; el archivo trae el motivo.`
            : `${r.rechazadas} filas no se ${simat ? "compararon" : "cargaron"}; el archivo trae el motivo de cada una.`}
        </div>
      )}
    </>
  )
}
