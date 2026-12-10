"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { SelectOpciones } from "@/components/select-opciones"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { ClipboardCheckIcon, FileDownloadOutlinedIcon, FunnelXIcon, ListChecksIcon, PencilIcon, XIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import {
  ESTADO_POSTULACION_LABEL,
  useMisProcesosQuery,
  usePostulacionesQuery,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, EstadoPostulacion, Postulacion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"
import { DialogoListaDefinitiva } from "@/features/comunicaciones/procesos/components/postulaciones/dialogo-lista-definitiva"
import { DialogoRevisarPostulacion } from "@/features/comunicaciones/procesos/components/postulaciones/dialogo-revisar-postulacion"
import { DialogoSubsanacion } from "@/features/comunicaciones/procesos/components/postulaciones/dialogo-subsanacion"
import {
  ESTADO_POSTULACION_COLOR,
  iniciales,
  textoPresentada,
} from "@/features/comunicaciones/procesos/components/postulaciones/postulaciones-labels"

type FiltroEstado = "" | EstadoPostulacion
const ESTADOS = Object.keys(ESTADO_POSTULACION_LABEL) as EstadoPostulacion[]

/** «20/05 18:00» en hora de Bogotá. */
const fechaHoraCorta = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Bogota" }).replace(",", "")

/**
 * Descarga de la lista publicada (M.4.POS.7b): CSV solo con datos públicos (candidato, tipo, presentada). No lleva
 * soportes reservados ni propuesta (Regla 13).
 */
function descargarLista(eleccion: string, filas: Postulacion[]) {
  const celda = (v: string) => `"${v.replaceAll('"', '""')}"`
  const lineas = [["Candidato", "Tipo", "Estado", "Presentada"], ...filas.map((p) => [p.nombre, tipo(p), ESTADO_POSTULACION_LABEL[p.estado], textoPresentada(p)])]
  const csv = "\uFEFF" + lineas.map((l) => l.map(celda).join(";")).join("\r\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `lista-definitiva-${eleccion.toLocaleLowerCase("es").replace(/[^a-z0-9áéíóúñü]+/g, "-")}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

const tipo = (p: Postulacion) => (p.propuestoPor ? "Por tercero" : "Autopostulación")

function columnas(acciones: {
  onRevisar: (p: Postulacion) => void
  onSubsanar: ((p: Postulacion) => void) | null
}): ColumnDef<Postulacion>[] {
  return [
    {
      id: "candidato",
      accessorKey: "nombre",
      meta: { label: "Candidato" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Candidato" />,
      cell: ({ row }) => (
        <span className="flex items-center gap-2">
          <Avatar size="sm">
            {row.original.foto && <AvatarImage src={row.original.foto} alt="" />}
            <AvatarFallback>{iniciales(row.original.nombre)}</AvatarFallback>
          </Avatar>
          <span className="font-semibold">{row.original.nombre}</span>
        </span>
      ),
    },
    {
      id: "tipo",
      accessorFn: tipo,
      meta: { label: "Tipo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
    },
    {
      id: "estado",
      accessorFn: (p) => ESTADO_POSTULACION_LABEL[p.estado],
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <Badge variant="soft" color={ESTADO_POSTULACION_COLOR[row.original.estado]}>
          {ESTADO_POSTULACION_LABEL[row.original.estado]}
        </Badge>
      ),
    },
    {
      id: "presentada",
      accessorFn: (p) => p.presentadaEn ?? "",
      meta: { label: "Presentada" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Presentada" />,
      cell: ({ row }) => <span className="tabular-nums">{textoPresentada(row.original)}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: 2 * 48,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.nombre}`}
          acciones={[
            { id: "revisar", label: "Revisar", icon: <ClipboardCheckIcon />, onSelect: () => acciones.onRevisar(row.original) },
            ...(acciones.onSubsanar && row.original.estado === "PRESENTADA"
              ? [{ id: "subsanar", label: "Pedir subsanación", icon: <PencilIcon />, onSelect: () => acciones.onSubsanar!(row.original) }]
              : []),
          ]}
        />
      ),
    },
  ]
}

const valor = (p: Postulacion, columna: string) =>
  columna === "tipo" ? tipo(p) : columna === "estado" ? ESTADO_POSTULACION_LABEL[p.estado] : columna === "presentada" ? (p.presentadaEn ?? "") : p.nombre

/**
 * Revisión de postulaciones de una elección (M.4.POS.1, Informe 9.5, Reglas 7, 11, 13 y 41-43). Pestaña del
 * detalle del proceso: búsqueda, filtro, orden y paginación en estado local, como el padrón. Revisar y pedir
 * subsanación solo con la postulación Presentada; nadie revisa su propia candidatura (Regla 7: el servidor
 * también lo valida con `fn_proceso_validar_sin_conflicto`).
 */
export function PostulacionesPanel(props: { proceso: Proceso; e: EleccionProceso; revisor: boolean; admin: boolean }) {
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Contenido {...props} />
    </TablePaginationProvider>
  )
}

function Contenido({ proceso, e, revisor, admin }: { proceso: Proceso; e: EleccionProceso; revisor: boolean; admin: boolean }) {
  const q = usePostulacionesQuery(e.id, true)
  const mios = useMisProcesosQuery()
  const { notify } = useNotify()
  const paginacion = useTablePagination()
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<FiltroEstado>("")
  const [borrador, setBorrador] = useState<FiltroEstado>("")
  const [abierto, setAbierto] = useState(false)
  const [revisar, setRevisar] = useState<Postulacion | null>(null)
  const [subsanar, setSubsanar] = useState<Postulacion | null>(null)
  const [publicar, setPublicar] = useState(false)

  const todas = q.data ?? []
  // M.4.POS.7b: publicada la lista, la pantalla pasa a «Lista definitiva» y muestra solo las habilitadas.
  const publicada = Boolean(e.listaPublicadaEn)
  const postulaciones = publicada ? todas.filter((p) => p.estado === "HABILITADA") : todas
  // Regla 7: la postulación propia del revisor (la de «Mis procesos» en esta elección) queda bloqueada.
  const propia = mios.data?.find((m) => m.eleccion === e.id)?.postulacion ?? null
  const enRevision = revisor && e.etapa === "POSTULACIONES" && e.condicion === "NORMAL"

  const texto = busqueda.trim().toLocaleLowerCase("es")
  const filas = postulaciones.filter((p) => (!texto || p.nombre.toLocaleLowerCase("es").includes(texto)) && (!estado || p.estado === estado))
  const [orden] = paginacion.sorting
  const ordenadas = orden
    ? [...filas].sort((a, b) => {
        const r = valor(a, orden.id).localeCompare(valor(b, orden.id), "es", { numeric: true })
        return orden.desc ? -r : r
      })
    : filas
  const pageCount = Math.max(1, Math.ceil(ordenadas.length / paginacion.pageSize))
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const pagina = ordenadas.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize)

  const { table } = useDataTable({
    columns: columnas({ onRevisar: setRevisar, onSubsanar: enRevision ? setSubsanar : null }),
    data: pagina,
    pageCount,
    getRowId: (p) => String(p.id),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "procesos-postulaciones-column-visibility",
  })

  const cambiar = (v: { busqueda?: string; estado?: FiltroEstado }) => {
    if (v.busqueda !== undefined) setBusqueda(v.busqueda)
    if (v.estado !== undefined) setEstado(v.estado)
    paginacion.goToPage(0)
  }
  const limpiarFiltros = () => {
    setBorrador("")
    cambiar({ estado: "" })
  }
  const hecho = (m: string) => {
    setRevisar(null)
    setSubsanar(null)
    setPublicar(false)
    notify(m)
  }

  return (
    <section aria-label="Postulaciones" className="flex flex-col gap-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold">{publicada ? "Lista definitiva" : "Postulaciones"} · {e.nombre}</h3>
        {publicada && (
          <Badge variant="soft" color="success">
            Publicada {fechaHoraCorta(e.listaPublicadaEn!)} · versión {proceso.version}
          </Badge>
        )}
        {publicada && (
          <Button className="ml-auto" variant="outline" color="neutral" disabled={!postulaciones.length} onClick={() => descargarLista(e.nombre, postulaciones)}>
            <FileDownloadOutlinedIcon data-icon="inline-start" />Descargar
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-2">
          {!publicada && <SearchQueryBar
            id="postulaciones-q"
            label="Buscar por candidato"
            placeholder="Buscar"
            value={busqueda}
            onValueChange={(v) => cambiar({ busqueda: v })}
            onClearAll={() => { setBorrador(""); cambiar({ busqueda: "", estado: "" }); setAbierto(false) }}
            onClearFilters={limpiarFiltros}
            activeFilterCount={(estado ? 1 : 0) + (busqueda ? 1 : 0)}
            badgeCount={estado ? 1 : 0}
            open={abierto}
            onOpenChange={(o) => { if (o) setBorrador(estado); setAbierto(o) }}
            onApply={() => { cambiar({ estado: borrador }); setAbierto(false) }}
            size="sm"
          >
            <div className="flex flex-col gap-3 px-4">
              <Field variant="outlined">
                <FieldLabel htmlFor="postulaciones-estado">Estado</FieldLabel>
                <SelectOpciones
                  id="postulaciones-estado"
                  value={borrador}
                  onValueChange={(x) => setBorrador(x as FiltroEstado)}
                  opciones={[{ value: "", label: "Todos" }, ...ESTADOS.map((k) => ({ value: k, label: ESTADO_POSTULACION_LABEL[k] }))]}
                />
              </Field>
            </div>
          </SearchQueryBar>}
          {!publicada && estado && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5">
                Estado: {ESTADO_POSTULACION_LABEL[estado]}
                <button type="button" aria-label="Quitar filtro Estado" onClick={limpiarFiltros} className="grid size-4 place-items-center rounded-full text-muted-foreground hover:text-foreground">
                  <XIcon aria-hidden className="size-3.5" />
                </button>
              </span>
              <button type="button" onClick={limpiarFiltros} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                <FunnelXIcon aria-hidden className="size-3.5" />
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <DataTableViewOptions table={table} />
          {(admin || revisor) && e.etapa === "POSTULACIONES" && (
            <Button onClick={() => setPublicar(true)} disabled={q.isPending}>
              <ListChecksIcon data-icon="inline-start" />Publicar lista definitiva
            </Button>
          )}
        </div>
      </div>
      <DataTable
        table={table}
        isPending={q.isPending}
        isError={q.isError}
        onRetry={() => void q.refetch()}
        isRowMuted={(r) => ["RETIRADA", "NO_HABILITADA"].includes((r.original as Postulacion).estado)}
        emptyMessage={postulaciones.length ? "Ninguna postulación coincide con los filtros." : publicada ? "La lista no tiene candidaturas habilitadas." : "Aún no hay postulaciones."}
      />
      <p className="text-sm text-muted-foreground">{filas.length} {filas.length === 1 ? "postulación" : "postulaciones"}</p>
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
      {revisar && (
        <DialogoRevisarPostulacion
          proceso={proceso}
          e={e}
          p={revisar}
          editable={enRevision && revisar.estado === "PRESENTADA"}
          propia={revisar.id === propia}
          onCerrar={() => setRevisar(null)}
          onHecho={hecho}
        />
      )}
      {subsanar && subsanar.id === propia && (
        <DialogoRevisarPostulacion proceso={proceso} e={e} p={subsanar} editable={false} propia onCerrar={() => setSubsanar(null)} onHecho={hecho} />
      )}
      {subsanar && subsanar.id !== propia && (
        <DialogoSubsanacion
          proceso={proceso}
          e={e}
          p={subsanar}
          pendientes={e.requisitos}
          onCerrar={() => setSubsanar(null)}
          onHecho={hecho}
        />
      )}
      {publicar && <DialogoListaDefinitiva e={e} version={proceso.version} postulaciones={postulaciones} onCerrar={() => setPublicar(false)} onHecho={hecho} />}
    </section>
  )
}
