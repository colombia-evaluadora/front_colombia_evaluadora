"use no memo"

import { useRef, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { SelectOpciones } from "@/components/select-opciones"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckIcon, ControlPointIcon, EyeIcon, PaperclipIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { fileTooLarge, invalidFileType } from "@/lib/forms/messages"
import { toPageCount } from "@/lib/pagination"
import {
  ACCEPT_SOPORTE,
  DECISION_LABEL,
  Dato,
  ESTADO_RECLAMACION,
  EFECTO_LABEL,
  ListaSoportes,
  MAX_BYTES,
  MAX_SOPORTES,
  Pie,
  SoloLectura,
  fecha,
} from "@/features/comunicaciones/procesos/components/reclamaciones-formalizacion"
import {
  useMisProcesosQuery,
  useMisReclamacionesQuery,
  usePresentarReclamacion,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { MiProceso, MiReclamacion } from "@/features/comunicaciones/procesos/api/procesos"

const MAX_MOTIVO = 1000
const EXTENSIONES = [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"]

const decisionLabel = (r: MiReclamacion) => (r.estado === "EN_TRAMITE" ? "Sin decisión" : DECISION_LABEL[r.estado])

function crearColumnas(onVer: (r: MiReclamacion) => void): ColumnDef<MiReclamacion>[] {
  return [
    {
      id: "eleccion",
      accessorFn: (r) => r.eleccionNombre,
      meta: { label: "Elección" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Elección" />,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-semibold">{row.original.eleccionNombre}</span>
          <span className="text-xs text-muted-foreground">{row.original.procesoNombre}</span>
        </div>
      ),
    },
    {
      id: "motivo",
      accessorKey: "motivo",
      meta: { label: "Motivo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Motivo" />,
      cell: ({ row }) => <span className="line-clamp-2">{row.original.motivo}</span>,
    },
    {
      id: "presentada",
      accessorKey: "creadoEn",
      meta: { label: "Presentada" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Presentada" />,
      cell: ({ row }) => fecha(row.original.creadoEn),
    },
    {
      id: "estado",
      accessorFn: (r) => ESTADO_RECLAMACION[r.estado]?.label,
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => {
        const e = ESTADO_RECLAMACION[row.original.estado] ?? ESTADO_RECLAMACION.EN_TRAMITE
        return <Badge variant="soft" color={e.color}>{e.label}</Badge>
      },
    },
    {
      id: "decision",
      accessorFn: decisionLabel,
      meta: { label: "Decisión" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Decisión" />,
      cell: ({ row }) => (
        <span className={row.original.estado === "EN_TRAMITE" ? "text-muted-foreground" : undefined}>{decisionLabel(row.original)}</span>
      ),
    },
    {
      id: "actions",
      size: anchoAccionesFila(1),
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Opciones de la reclamación de ${row.original.eleccionNombre}`}
          acciones={[{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onVer(row.original) }]}
        />
      ),
    },
  ]
}

function valor(r: MiReclamacion, id: string) {
  if (id === "eleccion") return r.eleccionNombre
  if (id === "motivo") return r.motivo
  if (id === "estado") return ESTADO_RECLAMACION[r.estado]?.label ?? ""
  if (id === "decision") return decisionLabel(r)
  return r.creadoEn
}

/**
 * M.4.REC.2 Mis reclamaciones: bandeja del participante con las reclamaciones que presentó en cualquier
 * elección. Búsqueda, orden y paginación en estado local (la URL es la de Procesos). «Presentar reclamación»
 * solo aparece si alguna elección la admite (legitimado y dentro del plazo sobre los provisionales).
 */
export function MisReclamaciones() {
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Contenido />
    </TablePaginationProvider>
  )
}

function Contenido() {
  const { notify } = useNotify()
  const q = useMisReclamacionesQuery()
  const mios = useMisProcesosQuery()
  const [busqueda, setBusqueda] = useState("")
  const [ver, setVer] = useState<MiReclamacion | null>(null)
  const [presentar, setPresentar] = useState(false)
  const paginacion = useTablePagination()
  const reclamables = (mios.data ?? []).filter((m) => m.puedeReclamar)

  const texto = busqueda.trim().toLocaleLowerCase("es")
  const filas = (q.data ?? []).filter(
    (r) => !texto || `${r.eleccionNombre} ${r.procesoNombre} ${r.motivo}`.toLocaleLowerCase("es").includes(texto),
  )
  const [orden] = paginacion.sorting
  const ordenadas = orden
    ? [...filas].sort((a, b) => {
        const r = valor(a, orden.id).localeCompare(valor(b, orden.id), "es", { numeric: true })
        return orden.desc ? -r : r
      })
    : filas
  const pageCount = Math.max(1, toPageCount(ordenadas.length, paginacion.pageSize))
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const pagina = ordenadas.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize)

  const { table } = useDataTable({
    columns: crearColumnas(setVer),
    data: pagina,
    pageCount,
    getRowId: (r) => String(r.id),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "procesos-mis-reclamaciones-column-visibility",
  })

  return (
    <section aria-label="Mis reclamaciones" className="flex flex-col gap-3 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <SearchQueryBar
          id="mis-reclamaciones-q"
          label="Buscar por elección o motivo"
          placeholder="Buscar por elección o motivo"
          value={busqueda}
          onValueChange={(v) => { setBusqueda(v); paginacion.goToPage(0) }}
          onClearAll={() => { setBusqueda(""); paginacion.goToPage(0) }}
          activeFilterCount={busqueda ? 1 : 0}
        />
        <div className="flex items-end gap-2">
          <DataTableViewOptions table={table} />
          {reclamables.length > 0 && (
            <Button onClick={() => setPresentar(true)}>
              <ControlPointIcon data-icon="inline-start" /> Presentar reclamación
            </Button>
          )}
        </div>
      </div>
      <DataTable
        table={table}
        isPending={q.isPending}
        isError={q.isError}
        onRetry={() => void q.refetch()}
        errorMessage={q.isError ? getErrorMessage(q.error) : undefined}
        emptyMessage={texto ? "No hay reclamaciones que coincidan con la búsqueda." : "No has presentado reclamaciones."}
      />
      <Pagination
        pageIndex={pageIndex}
        pageCount={pageCount}
        canPrev={pageIndex > 0}
        canNext={pageIndex < pageCount - 1}
        onPageChange={paginacion.goToPage}
        totalCount={filas.length}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
      />
      {ver && <DialogoVerMiReclamacion r={ver} onCerrar={() => setVer(null)} />}
      {presentar && (
        <DialogoPresentarReclamacion
          elecciones={reclamables}
          onCerrar={() => setPresentar(false)}
          onHecho={(m) => { setPresentar(false); notify(m) }}
        />
      )}
    </section>
  )
}

/** Detalle de una reclamación propia: motivo y soportes, y, si está resuelta, decisión, respuesta y sus soportes. */
function DialogoVerMiReclamacion({ r, onCerrar }: { r: MiReclamacion; onCerrar: () => void }) {
  const estado = ESTADO_RECLAMACION[r.estado] ?? ESTADO_RECLAMACION.EN_TRAMITE
  const resuelta = r.estado !== "EN_TRAMITE"
  const soportes = r.soportes ?? []
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>Reclamación · {r.eleccionNombre}</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Dato etiqueta="Proceso">{r.procesoNombre}</Dato>
          <Dato etiqueta="Presentada">{fecha(r.creadoEn)}</Dato>
          <Dato etiqueta="Estado"><Badge variant="soft" color={estado.color}>{estado.label}</Badge></Dato>
          <Dato etiqueta="Decisión">{decisionLabel(r)}</Dato>
        </div>
        <Dato etiqueta="Motivo">{r.motivo}</Dato>
        <Dato etiqueta="Soportes de la reclamación"><ListaSoportes soportes={soportes.filter((s) => s.tipo === "RECLAMACION")} /></Dato>
        {resuelta && (
          <>
            <Dato etiqueta="Respuesta">{r.respuesta || "—"}</Dato>
            <div className="grid gap-3 sm:grid-cols-2">
              {r.efecto && <Dato etiqueta="Efecto sobre el resultado">{EFECTO_LABEL[r.efecto]}</Dato>}
              <Dato etiqueta="Resuelta">{fecha(r.resueltaEn)}{r.responsable ? ` · ${r.responsable}` : ""}</Dato>
            </div>
            <Dato etiqueta="Soportes de la decisión"><ListaSoportes soportes={soportes.filter((s) => s.tipo === "DECISION")} /></Dato>
          </>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" aria-hidden />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * M.4.REC.3 Presentar reclamación: elección, plazo y reclamante protegidos; motivo obligatorio (1–1000) y
 * hasta 5 soportes opcionales (10 MB cada uno; PDF, Word, JPG o PNG). Si varias elecciones admiten
 * reclamación, la elección se elige; con una sola queda protegida.
 */
export function DialogoPresentarReclamacion({ elecciones, inicial, onCerrar, onHecho }: {
  elecciones: MiProceso[]
  inicial?: number
  onCerrar: () => void
  onHecho: (mensaje: string) => void
}) {
  const m = usePresentarReclamacion()
  const usuario = useUser()
  const [eleccionId, setEleccionId] = useState(String(inicial ?? elecciones[0]?.eleccion ?? ""))
  const [motivo, setMotivo] = useState("")
  const [soportes, setSoportes] = useState<File[]>([])
  const [intentado, setIntentado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorSoporte, setErrorSoporte] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const eleccion = elecciones.find((e) => String(e.eleccion) === eleccionId)
  const motivoInvalido = intentado && !motivo.trim()
  const reclamante = [usuario.data?.name, eleccion?.curso].filter(Boolean).join(" · ") || "—"

  const agregar = (f: File | undefined) => {
    if (!f) return
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase()
    if (!EXTENSIONES.includes(ext)) { setErrorSoporte(invalidFileType(["PDF", "Word", "JPG", "PNG"])); return }
    if (f.size > MAX_BYTES) { setErrorSoporte(fileTooLarge(MAX_BYTES / (1024 * 1024), f.size)); return }
    setErrorSoporte(null)
    setSoportes((s) => [...s, f].slice(0, MAX_SOPORTES))
  }

  const enviar = () => {
    setIntentado(true)
    if (!eleccion || !motivo.trim()) return
    m.mutate(
      { eleccion: eleccion.eleccion, motivo: motivo.trim(), soportes },
      { onSuccess: () => onHecho("Reclamación presentada."), onError: (x) => setError(getErrorMessage(x)) },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>Presentar reclamación</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="grid gap-4 sm:grid-cols-2">
          {elecciones.length > 1 ? (
            <Field variant="outlined">
              <FieldLabel htmlFor="reclamar-eleccion">Elección <span className="text-red">*</span></FieldLabel>
              <SelectOpciones
                id="reclamar-eleccion"
                value={eleccionId}
                disabled={m.isPending}
                onValueChange={setEleccionId}
                opciones={elecciones.map((e) => ({ value: String(e.eleccion), label: `${e.nombre} · Provisionales` }))}
              />
            </Field>
          ) : (
            <SoloLectura id="reclamar-eleccion" label="Elección" value={eleccion ? `${eleccion.nombre} · Provisionales` : "—"} />
          )}
          <SoloLectura id="reclamar-plazo" label="Plazo hasta" value={fecha(eleccion?.reclamacionHasta)} />
          <div className="sm:col-span-2">
            <SoloLectura id="reclamar-reclamante" label="Reclamante" value={reclamante} />
          </div>
        </div>
        <Field variant="outlined" data-invalid={motivoInvalido || undefined}>
          <FieldLabel htmlFor="reclamar-motivo">Motivo <span className="text-red">*</span></FieldLabel>
          <Textarea placeholder="Agregar"
            id="reclamar-motivo"
            className={TEXTAREA_OUTLINED}
            maxLength={MAX_MOTIVO}
            value={motivo}
            disabled={m.isPending}
            aria-invalid={motivoInvalido || undefined}
            onChange={(x) => setMotivo(x.target.value)}
          />
          <CharacterCounter value={motivo} max={MAX_MOTIVO} />
          {motivoInvalido && <FieldError>El motivo es obligatorio.</FieldError>}
        </Field>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">
            <TituloConAyuda
              titulo="Soportes"
              ayuda="Opcionales. Son reservados: solo los ven quienes tramitan la reclamación y tú."
            />
          </span>
          {soportes.length > 0 && (
            <ul className="flex flex-col gap-1 text-sm">
              {soportes.map((a, i) => (
                <li key={`${a.name}-${i}`} className="flex items-center gap-2">
                  <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="truncate" title={a.name}>{a.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    color="neutral"
                    size="icon-sm"
                    aria-label={`Quitar ${a.name}`}
                    disabled={m.isPending}
                    onClick={() => setSoportes((s) => s.filter((_, j) => j !== i))}
                  >
                    <XIcon />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              color="neutral"
              disabled={m.isPending || soportes.length >= MAX_SOPORTES}
              onClick={() => archivo.current?.click()}
            >
              <PaperclipIcon data-icon="inline-start" /> Agregar soporte
            </Button>
            <span className="text-xs text-muted-foreground">
              Hasta {MAX_SOPORTES} archivos · 10 MB cada uno · .pdf .doc .docx .jpg .png
            </span>
          </div>
          <input
            ref={archivo}
            type="file"
            className="hidden"
            accept={ACCEPT_SOPORTE}
            onChange={(x) => {
              agregar(x.target.files?.[0])
              x.target.value = ""
            }}
          />
          {errorSoporte && <p className="text-sm text-red">{errorSoporte}</p>}
        </div>
        <Pie pendiente={m.isPending} onCerrar={onCerrar}>
          <Button disabled={m.isPending || !eleccion} onClick={enviar}>
            <CheckIcon data-icon="inline-start" aria-hidden />
            Presentar reclamación
          </Button>
        </Pie>
      </DialogContent>
    </Dialog>
  )
}
