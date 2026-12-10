"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { MarcoOpciones } from "@/components/marco-opciones"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ControlPointIcon, EyeIcon, PencilIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { useNavigate } from "@tanstack/react-router"
import { paths } from "@/config/paths"
import { useIncidenciasPuestoQuery, useMisPuestosQuery } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import type { TipoIncidencia } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import { fechaHoraLocal } from "@/features/comunicaciones/procesos/lib/puestos"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useCanalesEleccion, useEliminarPuesto, usePuestosQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, EstadoPuesto, PuestoVotacion } from "@/features/comunicaciones/procesos/api/procesos"
import { DialogoPuesto } from "@/features/comunicaciones/procesos/components/puestos/dialogo-puesto"
import { horarioPuesto, juradosAbreviados } from "@/features/comunicaciones/procesos/lib/puestos"

const ESTADO: Record<EstadoPuesto, { label: string; color: "success" | "neutral" | "info" }> = {
  ABIERTO: { label: "Abierto", color: "success" },
  BORRADOR: { label: "Borrador", color: "neutral" },
  CERRADO: { label: "Cerrado", color: "info" },
}

/** Antes de los resultados se editan; después el puesto queda como registro de la jornada. */
const ETAPAS_EDITABLES = ["PREPARACION", "POSTULACIONES", "DECISION"]

function columnas(acciones: {
  onEditar: ((p: PuestoVotacion) => void) | null
  onEliminar: ((p: PuestoVotacion) => void) | null
  /** Puestos donde quien consulta es jurado: abre su vista de la jornada (M.4.PUE.3). */
  onAtender: ((p: PuestoVotacion) => void) | null
}): ColumnDef<PuestoVotacion>[] {
  return [
    {
      id: "puesto",
      accessorKey: "nombre",
      meta: { label: "Puesto" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Puesto" />,
      cell: ({ row }) => <span className="font-semibold">{row.original.nombre}</span>,
    },
    { id: "lugar", accessorKey: "lugar", meta: { label: "Lugar" }, header: ({ column }) => <DataTableColumnHeader column={column} title="Lugar" /> },
    {
      id: "horario",
      accessorFn: (p) => `${p.fecha} ${p.abre}`,
      meta: { label: "Horario" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Horario" />,
      cell: ({ row }) => horarioPuesto(row.original),
    },
    {
      id: "jurado",
      accessorFn: (p) => juradosAbreviados(p.jurados),
      meta: { label: "Jurado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Jurado" />,
      cell: ({ row }) => <span title={row.original.jurados.map((j) => j.nombre).join(", ")}>{juradosAbreviados(row.original.jurados)}</span>,
    },
    {
      id: "equipos",
      accessorKey: "equipos",
      meta: { label: "Equipos" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Equipos" className="justify-center text-center" />,
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.equipos}</div>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => {
        const e = ESTADO[row.original.estado]
        return <Badge variant="soft" color={e.color}>{e.label}</Badge>
      },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: 3 * 48,
      cell: ({ row }) => {
        const p = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de ${p.nombre}`}
            acciones={[
              ...(acciones.onAtender && p.estado !== "CERRADO"
                ? [{ id: "atender", label: "Atender puesto", icon: <EyeIcon />, onSelect: () => acciones.onAtender!(p) }]
                : []),
              ...(acciones.onEditar && p.estado !== "CERRADO"
                ? [{ id: "editar", label: "Editar", icon: <PencilIcon />, onSelect: () => acciones.onEditar!(p) }]
                : []),
              ...(acciones.onEliminar && p.estado === "BORRADOR"
                ? [{ id: "eliminar", label: "Eliminar", icon: <TrashIcon />, destructiva: true, onSelect: () => acciones.onEliminar!(p) }]
                : []),
            ]}
          />
        )
      },
    },
  ]
}

const valor = (p: PuestoVotacion, columna: string) =>
  columna === "horario" ? `${p.fecha} ${p.abre}`
    : columna === "jurado" ? juradosAbreviados(p.jurados)
      : columna === "equipos" ? String(p.equipos)
        : columna === "lugar" ? p.lugar
          : columna === "estado" ? ESTADO[p.estado].label
            : p.nombre

/**
 * M.4.PUE.1 «{Elección} › Puestos de votación» (Informe 9.6): canales de la elección y puestos de votación
 * presencial con su horario, jurados y equipos. Solo el Administrador del proceso crea, edita o elimina
 * (en Borrador); Escrutinio la consulta. Vive como pestaña del detalle de la elección, con orden y
 * paginación en estado local (como el padrón).
 */
export function PuestosPanel({ e }: { e: EleccionProceso }) {
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Contenido e={e} />
    </TablePaginationProvider>
  )
}

function Contenido({ e }: { e: EleccionProceso }) {
  const q = usePuestosQuery(e.id)
  const canales = useCanalesEleccion()
  const eliminar = useEliminarPuesto()
  const { notify } = useNotify()
  const paginacion = useTablePagination()
  const [dialogo, setDialogo] = useState<PuestoVotacion | "nuevo" | null>(null)
  const [borrar, setBorrar] = useState<PuestoVotacion | null>(null)

  const datos = q.data?.[0]
  const puestos = datos?.puestos ?? []
  const gestiona = Boolean(datos?.puedeGestionar) && ETAPAS_EDITABLES.includes(e.etapa) && e.condicion !== "ANULADA"
  const [orden] = paginacion.sorting
  const ordenados = orden
    ? [...puestos].sort((a, b) => {
        const r = valor(a, orden.id).localeCompare(valor(b, orden.id), "es", { numeric: true })
        return orden.desc ? -r : r
      })
    : puestos
  const pageCount = Math.max(1, Math.ceil(ordenados.length / paginacion.pageSize))
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const pagina = ordenados.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize)

  const misPuestos = useMisPuestosQuery()
  const navigate = useNavigate()
  const soyJurado = new Set((misPuestos.data ?? []).map((m) => m.id))
  const { table } = useDataTable({
    columns: columnas({
      onEditar: gestiona ? setDialogo : null,
      onEliminar: gestiona ? setBorrar : null,
      onAtender: soyJurado.size
        ? (p) => {
            if (soyJurado.has(p.id)) void navigate({ to: paths.app.comunicacionesPuestoJornada.getHref(p.id) })
            else notify("Solo los jurados del puesto atienden la jornada de votación.", { variant: "error" })
          }
        : null,
    }),
    data: pagina,
    pageCount,
    getRowId: (p) => String(p.id),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "procesos-puestos-column-visibility",
  })

  const cambiarCanal = (canal: "enLinea" | "enPuesto", marcado: boolean) => {
    if (!datos) return
    const siguiente = { enLinea: datos.canalEnLinea, enPuesto: datos.canalEnPuesto, [canal]: marcado }
    if (!siguiente.enLinea && !siguiente.enPuesto) {
      notify("Elija al menos un canal de votación.", { variant: "error" })
      return
    }
    canales.mutate(
      { eleccion: e.id, ...siguiente },
      {
        onSuccess: () => notify("Canales de votación actualizados."),
        onError: (x) => notify(getErrorMessage(x), { variant: "error" }),
      },
    )
  }

  const confirmarEliminar = (p: PuestoVotacion) =>
    eliminar.mutate(p.id, {
      onSuccess: () => {
        setBorrar(null)
        notify("Puesto de votación eliminado.")
      },
      onError: (x) => {
        setBorrar(null)
        notify(getErrorMessage(x), { variant: "error" })
      },
    })

  const canalesBloqueados = !datos?.canalesEditables || canales.isPending
  return (
    <section aria-label="Puestos de votación" className="flex flex-col gap-3 py-2">
      <h3 className="text-lg font-semibold">{e.nombre} › Puestos de votación</h3>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <MarcoOpciones
          id="puestos-canales"
          label="Canales de votación"
          required
          descripcion={datos && !datos.canalesEditables ? "Solo se cambian mientras la elección está en preparación." : undefined}
          contentClassName="flex flex-wrap gap-6"
        >
          <label className="flex items-center gap-2">
            <Checkbox checked={Boolean(datos?.canalEnLinea)} disabled={canalesBloqueados} onCheckedChange={(c) => cambiarCanal("enLinea", c === true)} />
            En línea
          </label>
          <label className="flex items-center gap-2">
            <Checkbox checked={Boolean(datos?.canalEnPuesto)} disabled={canalesBloqueados} onCheckedChange={(c) => cambiarCanal("enPuesto", c === true)} />
            En puesto de votación
          </label>
        </MarcoOpciones>
        {gestiona && datos?.canalEnPuesto && (
          <Button onClick={() => setDialogo("nuevo")}>
            <ControlPointIcon data-icon="inline-start" />Puesto
          </Button>
        )}
      </div>
      <DataTable
        table={table}
        isPending={q.isPending}
        isError={q.isError}
        onRetry={() => void q.refetch()}
        isRowMuted={(r) => (r.original as PuestoVotacion).estado === "CERRADO"}
        emptyMessage="Aún no hay puestos de votación."
      />
      <Pagination
        pageIndex={pageIndex}
        pageCount={pageCount}
        canPrev={pageIndex > 0}
        canNext={pageIndex < pageCount - 1}
        onPageChange={paginacion.goToPage}
        totalCount={puestos.length}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
      />
      {q.isError && <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
      {datos?.puedeGestionar &&
        puestos.filter((p) => p.estado !== "BORRADOR").map((p) => <IncidenciasPuesto key={p.id} puesto={p} />)}
      {dialogo && (
        <DialogoPuesto
          eleccion={e.id}
          puesto={dialogo === "nuevo" ? undefined : dialogo}
          onCerrar={() => setDialogo(null)}
          onHecho={(m) => {
            setDialogo(null)
            notify(m)
          }}
        />
      )}
      {borrar && (
        <Dialog open onOpenChange={(o) => !o && !eliminar.isPending && setBorrar(null)}>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Eliminar puesto de votación</DialogTitle>
              <DialogDescription>
                Se elimina <strong>{borrar.nombre}</strong> con sus jurados. Solo los puestos en borrador se pueden eliminar.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" color="neutral" disabled={eliminar.isPending} onClick={() => setBorrar(null)}>
                <XIcon data-icon="inline-start" />Cancelar
              </Button>
              <Button color="destructive" disabled={eliminar.isPending} onClick={() => confirmarEliminar(borrar)}>
                <TrashIcon data-icon="inline-start" />Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}

const TIPO_INCIDENCIA: Record<TipoIncidencia, string> = {
  NO_EN_PADRON: "No está en el padrón",
  SIN_DOCUMENTO: "Sin documento o identidad dudosa",
}

/** Incidencias que registró el jurado del puesto; las tramita el Administrador del proceso. */
function IncidenciasPuesto({ puesto }: { puesto: PuestoVotacion }) {
  const q = useIncidenciasPuestoQuery(puesto.id, true)
  const lista = q.data ?? []
  if (!lista.length) return null
  return (
    <section aria-label={`Incidencias de ${puesto.nombre}`} className="flex flex-col gap-2 rounded-lg border p-4">
      <h4 className="font-semibold">Incidencias · {puesto.nombre}</h4>
      <ul className="flex flex-col gap-2 text-sm">
        {lista.map((i) => {
          const { fecha, hora } = fechaHoraLocal(i.creadaEn)
          return (
            <li key={i.id} className="flex flex-col gap-0.5 border-t pt-2 first:border-t-0 first:pt-0">
              <span className="flex flex-wrap items-center gap-2">
                <Badge variant="soft" color="warning">{TIPO_INCIDENCIA[i.tipo]}</Badge>
                {i.documento && <span className="tabular-nums">Documento {i.documento}</span>}
              </span>
              <span>{i.texto}</span>
              <span className="text-xs text-muted-foreground">{i.jurado} · {fecha} {hora}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
