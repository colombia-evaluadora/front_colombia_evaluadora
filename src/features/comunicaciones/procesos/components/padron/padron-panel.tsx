"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { SelectOpciones } from "@/components/select-opciones"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { CheckCircleIcon, ControlPointIcon, EyeIcon, FunnelXIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { fechaCorta, useAccionProceso, usePadronQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, PersonaPadron } from "@/features/comunicaciones/procesos/api/procesos"
import { DialogoDetallePadron } from "@/features/comunicaciones/procesos/components/padron/dialogo-detalle-padron"
import { DialogoExcepcionPadron } from "@/features/comunicaciones/procesos/components/padron/dialogo-excepcion-padron"
import { coincidePersona, nombreConCurso, reglaPadron, vinculoPadron } from "@/features/comunicaciones/procesos/components/padron/padron-labels"

type FiltroCondicion = "" | "HABILITADA" | "EXCLUIDA"
const CONDICION_LABEL: Record<FiltroCondicion, string> = { "": "Todas", HABILITADA: "Habilitada", EXCLUIDA: "Excluida" }

const habilitada = (p: PersonaPadron) => p.condicion === "HABILITADA"

function columnas(acciones: { onVer: (p: PersonaPadron) => void; onExcluir: ((p: PersonaPadron) => void) | null }): ColumnDef<PersonaPadron>[] {
  return [
    {
      id: "persona",
      accessorKey: "nombre",
      meta: { label: "Persona" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Persona" />,
      cell: ({ row }) => <div className="flex flex-col">
          <span className="font-semibold">{nombreConCurso(row.original)}</span>
          {row.original.documento && <span className="text-xs text-muted-foreground">{row.original.documento}</span>}
        </div>,
    },
    {
      id: "vinculo",
      accessorFn: (p) => vinculoPadron(p.vinculo),
      meta: { label: "Vínculo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Vínculo" />,
    },
    {
      id: "regla",
      accessorFn: (p) => reglaPadron(p),
      meta: { label: "Regla aplicada" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Regla aplicada" />,
      cell: ({ row }) => <span className="whitespace-normal">{reglaPadron(row.original)}</span>,
    },
    {
      id: "condicion",
      accessorKey: "condicion",
      meta: { label: "Condición" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Condición" />,
      cell: ({ row }) =>
        habilitada(row.original) ? <Badge variant="soft" color="success">Habilitada</Badge> : <Badge variant="soft" color="destructive">Excluida</Badge>,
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
            { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => acciones.onVer(row.original) },
            ...(acciones.onExcluir && habilitada(row.original)
              ? [{ id: "excluir", label: "Excluir del padrón", icon: <TrashIcon />, destructiva: true, onSelect: () => acciones.onExcluir!(row.original) }]
              : []),
          ]}
        />
      ),
    },
  ]
}

const valor = (p: PersonaPadron, columna: string) =>
  columna === "vinculo" ? vinculoPadron(p.vinculo) : columna === "regla" ? reglaPadron(p) : columna === "condicion" ? p.condicion : nombreConCurso(p)

/**
 * Padrón electoral de una elección por votación (M.4.PAD.1, Informe 9.3, Reglas 1, 9 y 44): una fila por
 * persona. Preliminar mientras no se apruebe: se puede regenerar, incluir o excluir con motivo y soporte; al
 * aprobar queda la versión definitiva y ya no se recalcula. Vive como pestaña del detalle de la elección
 * (no como ruta propia): búsqueda, filtro, orden y paginación en estado local.
 */
export function PadronPanel({ e, admin }: { e: EleccionProceso; admin: boolean }) {
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Contenido e={e} admin={admin} />
    </TablePaginationProvider>
  )
}

function Contenido({ e, admin }: { e: EleccionProceso; admin: boolean }) {
  const q = usePadronQuery(e.id, true)
  const accion = useAccionProceso()
  const { notify } = useNotify()
  const paginacion = useTablePagination()
  const [busqueda, setBusqueda] = useState("")
  const [condicion, setCondicion] = useState<FiltroCondicion>("")
  const [borrador, setBorrador] = useState<FiltroCondicion>("")
  const [abierto, setAbierto] = useState(false)
  const [detalle, setDetalle] = useState<PersonaPadron | null>(null)
  const [excepcion, setExcepcion] = useState<{ accion: "INCLUIR" | "EXCLUIR"; persona?: PersonaPadron } | null>(null)
  const [aprobar, setAprobar] = useState(false)

  const padron = q.data?.[0]
  const personas = padron?.personas ?? []
  // Antes de abrir la votación y sin aprobar: después ya no se recalcula (9.3).
  const editable = admin && !!padron && !padron.aprobadoEn && ["POSTULACIONES", "DECISION"].includes(e.etapa) && !e.canal
  const puedeGenerar = admin && !padron?.aprobadoEn && ["POSTULACIONES", "DECISION"].includes(e.etapa) && !e.canal

  const texto = busqueda.trim().toLocaleLowerCase("es")
  const filas = personas.filter(
    (p) => coincidePersona(p, texto) && (!condicion || (condicion === "HABILITADA") === habilitada(p)),
  )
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
    columns: columnas({ onVer: setDetalle, onExcluir: editable ? (p) => setExcepcion({ accion: "EXCLUIR", persona: p }) : null }),
    data: pagina,
    pageCount,
    getRowId: (p) => String(p.usuario),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "procesos-padron-column-visibility",
  })

  const cambiar = (v: { busqueda?: string; condicion?: FiltroCondicion }) => {
    if (v.busqueda !== undefined) setBusqueda(v.busqueda)
    if (v.condicion !== undefined) setCondicion(v.condicion)
    paginacion.goToPage(0)
  }
  const limpiarFiltros = () => {
    setBorrador("")
    cambiar({ condicion: "" })
  }
  const ejecutar = (ruta: string, mensaje: string, despues?: () => void) =>
    accion.mutate(
      { ruta },
      {
        onSuccess: () => { despues?.(); notify(mensaje) },
        onError: (x) => notify(getErrorMessage(x), { variant: "error" }),
      },
    )

  return (
    <section aria-label="Padrón" className="flex flex-col gap-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold">Padrón · {e.nombre}</h3>
        {padron &&
          (padron.aprobadoEn ? (
            // M.4.PAD.5: la votación abre el canal del chat en la etapa de decisión.
            <Badge variant="soft" color="success">
              {e.canal && e.etapa === "DECISION" ? "Versión definitiva · votación abierta" : `Versión definitiva · aprobada ${fechaCorta(padron.aprobadoEn)}`}
            </Badge>
          ) : (
            <Badge variant="soft" color="warning">Versión preliminar · corte {fechaCorta(padron.corte)}</Badge>
          ))}
      </div>
      {padron && <p className="text-sm text-muted-foreground">Regla: {padron.regla}</p>}
      {!q.isPending && !padron && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Aún no se ha generado el padrón.</p>
          {puedeGenerar && (
            <Button onClick={() => ejecutar(`/elecciones/${e.id}/padron/generar`, "Padrón generado.")} disabled={accion.isPending}>
              Generar padrón
            </Button>
          )}
        </div>
      )}
      {(q.isPending || padron) && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-2">
              <SearchQueryBar
                id="padron-q"
                label="Buscar por nombre o documento"
                placeholder="Buscar por nombre o documento"
                value={busqueda}
                onValueChange={(v) => cambiar({ busqueda: v })}
                onClearAll={() => { setBorrador(""); cambiar({ busqueda: "", condicion: "" }); setAbierto(false) }}
                onClearFilters={limpiarFiltros}
                activeFilterCount={(condicion ? 1 : 0) + (busqueda ? 1 : 0)}
                badgeCount={condicion ? 1 : 0}
                open={abierto}
                onOpenChange={(o) => { if (o) setBorrador(condicion); setAbierto(o) }}
                onApply={() => { cambiar({ condicion: borrador }); setAbierto(false) }}
                size="sm"
              >
                <div className="flex flex-col gap-3 px-4">
                  <Field variant="outlined">
                    <FieldLabel htmlFor="padron-condicion">Condición</FieldLabel>
                    <SelectOpciones
                      id="padron-condicion"
                      value={borrador}
                      onValueChange={(x) => setBorrador(x as FiltroCondicion)}
                      opciones={(Object.keys(CONDICION_LABEL) as FiltroCondicion[]).map((k) => ({ value: k, label: CONDICION_LABEL[k] }))}
                    />
                  </Field>
                </div>
              </SearchQueryBar>
              {condicion && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5">
                    Condición: {CONDICION_LABEL[condicion]}
                    <button type="button" aria-label="Quitar filtro Condición" onClick={limpiarFiltros} className="grid size-4 place-items-center rounded-full text-muted-foreground hover:text-foreground">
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
              {admin && (
                <>
                  {puedeGenerar && (
                    <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={() => ejecutar(`/elecciones/${e.id}/padron/generar`, "Padrón recalculado.")}>
                      Recalcular
                    </Button>
                  )}
                  <Button variant="outline" color="neutral" disabled={!editable} onClick={() => setExcepcion({ accion: "INCLUIR" })}>
                    <ControlPointIcon data-icon="inline-start" />Incluir
                  </Button>
                  <Button disabled={!editable} onClick={() => setAprobar(true)}>
                    <CheckCircleIcon data-icon="inline-start" />Aprobar padrón
                  </Button>
                </>
              )}
            </div>
          </div>
          <DataTable
            table={table}
            isPending={q.isPending}
            isError={q.isError}
            onRetry={() => void q.refetch()}
            isRowMuted={(r) => !habilitada(r.original as PersonaPadron)}
            emptyMessage="Ninguna persona coincide con los filtros."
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
        </>
      )}
      {q.isError && <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
      {detalle && <DialogoDetallePadron persona={detalle} onCerrar={() => setDetalle(null)} />}
      {excepcion && (
        <DialogoExcepcionPadron
          eleccion={e}
          accion={excepcion.accion}
          persona={excepcion.persona}
          enPadron={personas.filter(habilitada).map((p) => p.usuario)}
          onCerrar={() => setExcepcion(null)}
          onHecho={(m) => { setExcepcion(null); notify(m) }}
        />
      )}
      {aprobar && (
        <Dialog open onOpenChange={(o) => !o && !accion.isPending && setAprobar(false)}>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Aprobar padrón: {e.nombre}</DialogTitle>
              <DialogDescription>
                Queda como versión definitiva antes de abrir la votación: ya no se podrá incluir ni excluir personas ni
                recalcular. Habilitadas: <strong>{personas.filter(habilitada).length}</strong>.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={() => setAprobar(false)}>
                <XIcon data-icon="inline-start" />Cancelar
              </Button>
              <Button disabled={accion.isPending} onClick={() => ejecutar(`/elecciones/${e.id}/padron/aprobar`, "Padrón aprobado: versión definitiva.", () => setAprobar(false))}>
                <CheckCircleIcon data-icon="inline-start" />Aprobar padrón
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}
