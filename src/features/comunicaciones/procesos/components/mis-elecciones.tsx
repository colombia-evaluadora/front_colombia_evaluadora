"use no memo"

import { useState } from "react"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, EyeIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useEleccionQuery } from "@/features/comunicaciones/chat/api/query/use-eleccion-query"
import { useMisProcesosQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"

const ZONA = "America/Bogota"

type EstadoVotacion = "ABIERTA" | "SUSPENDIDA" | "CERRADA"

const ESTADO: Record<EstadoVotacion, { label: string; color: "success" | "warning" | "neutral" }> = {
  ABIERTA: { label: "Abierta", color: "success" },
  SUSPENDIDA: { label: "Suspendida", color: "warning" },
  CERRADA: { label: "Cerrada", color: "neutral" },
}

function estadoDe(m: MiProceso): EstadoVotacion {
  if (m.condicion === "SUSPENDIDA") return "SUSPENDIDA"
  return m.etapa === "DECISION" && m.condicion === "NORMAL" && !m.cerradaEn ? "ABIERTA" : "CERRADA"
}

/** Todas las votaciones de procesos son secretas; las de comité (VALORACION_COMITE) son nominales. */
const modalidad = (m: MiProceso) => (m.metodo === "VALORACION_COMITE" ? "Votación nominal" : "Votación secreta")

const hora = (d: Date) => d.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: ZONA })
const diaMes = (d: Date) => d.toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", timeZone: ZONA })
const diaMesAnio = (d: Date) => d.toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: ZONA })

function cierre(m: MiProceso) {
  if (estadoDe(m) === "SUSPENDIDA") return "Por definir"
  const iso = m.cerradaEn ?? m.votacionCierre
  if (!iso) return "—"
  const d = new Date(iso)
  return `${diaMes(d)} ${hora(d)}`
}

function participacion(m: MiProceso) {
  if (m.yaVoto) return "Voto recibido"
  return estadoDe(m) === "CERRADA" ? "No participó" : "Aún no ha votado"
}

function Votar({ m, disabled }: { m: MiProceso; disabled?: boolean }) {
  if (disabled || !m.canal) return <Button size="sm" disabled>Votar</Button>
  return (
    <Button size="sm" nativeButton={false} render={<Link to={paths.app.comunicacionesChat.getHref()} search={{ canal: m.canal } as never} />}>
      Votar
    </Button>
  )
}

function crearColumnas(onVer: (m: MiProceso) => void): ColumnDef<MiProceso>[] {
  return [
    {
      id: "eleccion",
      accessorKey: "nombre",
      meta: { label: "Elección" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Elección" />,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-semibold">{row.original.nombre}</span>
          <Badge variant="soft" color="info">{modalidad(row.original)}</Badge>
        </div>
      ),
    },
    {
      id: "estado",
      accessorFn: (m) => ESTADO[estadoDe(m)].label,
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => {
        const e = ESTADO[estadoDe(row.original)]
        return <Badge variant="soft" color={e.color}>{e.label}</Badge>
      },
    },
    {
      id: "cierre",
      accessorFn: cierre,
      meta: { label: "Cierre" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Cierre" />,
    },
    {
      id: "participacion",
      accessorFn: participacion,
      meta: { label: "Mi participación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Mi participación" />,
    },
    {
      id: "accion",
      enableHiding: false,
      enableSorting: false,
      header: () => null,
      cell: ({ row }) => {
        const m = row.original
        const estado = estadoDe(m)
        if (estado === "ABIERTA" && !m.yaVoto) return <Votar m={m} />
        return (
          <Button size="sm" variant="outline" color="neutral" onClick={() => onVer(m)}>
            {estado === "SUSPENDIDA" ? "Ver estado" : "Ver"}
          </Button>
        )
      },
    },
    {
      id: "actions",
      size: 48,
      enableHiding: false,
      enableSorting: false,
      header: () => null,
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger render={<Button size="icon-sm" variant="ghost" color="neutral" aria-label="Ver elección" onClick={() => onVer(row.original)} />}>
            <EyeIcon />
          </TooltipTrigger>
          <TooltipContent>Ver elección</TooltipContent>
        </Tooltip>
      ),
    },
  ]
}

/**
 * M.4.VOT.3 Mis elecciones habilitadas: las elecciones en cuyo padrón está quien consulta y cuya urna ya se
 * abrió. Muestra si su voto fue recibido, nunca la opción elegida.
 */
export function MisElecciones() {
  const [ver, setVer] = useState<number | null>(null)
  const q = useMisProcesosQuery()
  const filas = (q.data ?? []).filter((m) => m.enPadron && m.canal)
  const seleccionada = filas.find((m) => m.eleccion === ver)
  if (seleccionada) return <DetalleEleccion m={seleccionada} onVolver={() => setVer(null)} />
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Tabla filas={filas} isPending={q.isPending} isError={q.isError} error={q.error} onRetry={() => void q.refetch()} onVer={(m) => setVer(m.eleccion)} />
    </TablePaginationProvider>
  )
}

function Tabla({ filas, isPending, isError, error, onRetry, onVer }: {
  filas: MiProceso[]
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  onVer: (m: MiProceso) => void
}) {
  const paginacion = useTablePagination()
  const pageCount = Math.max(1, Math.ceil(filas.length / paginacion.pageSize))
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const { table } = useDataTable({
    columns: crearColumnas(onVer),
    data: filas.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize),
    pageCount,
    getRowId: (m) => String(m.eleccion),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "procesos-mis-elecciones-column-visibility",
  })
  return (
    <section aria-label="Mis elecciones habilitadas" className="flex flex-col gap-3 pt-2">
      <div className="flex justify-end"><DataTableViewOptions table={table} /></div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={onRetry}
        errorMessage={isError ? getErrorMessage(error) : undefined}
        emptyMessage="No estás habilitado en ninguna votación abierta o reciente."
      />
    </section>
  )
}

/** M.4.VOT.4 (suspendida) y M.4.VOT.4a (cerrada sin voto): estado de una elección para el votante. */
function DetalleEleccion({ m, onVolver }: { m: MiProceso; onVolver: () => void }) {
  const estado = estadoDe(m)
  const e = ESTADO[estado]
  const cerrada = m.cerradaEn ?? m.votacionCierre
  return (
    <section aria-label={m.nombre} className="flex flex-col gap-4 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          {m.nombre} <Badge variant="soft" color={e.color}>{e.label}</Badge>
        </h2>
        <Button variant="outline" color="neutral" onClick={onVolver}>
          <ArrowLeftIcon data-icon="inline-start" /> Mis elecciones
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {modalidad(m)} · Cierre: {cierre(m)} · Participación: {participacion(m)}
      </p>
      {estado === "SUSPENDIDA" && (
        <div role="status" className="rounded-lg border border-yellow-stroke bg-yellow-22 p-3 text-sm">
          La votación está suspendida temporalmente por una incidencia. Los votos ya recibidos y el padrón se conservan.
          Le avisaremos por la campana y por correo cuando se reanude.
        </div>
      )}
      {estado === "CERRADA" && !m.yaVoto && cerrada && (
        <div role="status" className="rounded-lg border border-blue-stroke bg-blue-22 p-3 text-sm">
          La votación cerró el {diaMesAnio(new Date(cerrada))} a las {hora(new Date(cerrada))}. Usted estaba habilitado y no emitió voto.
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {estado !== "CERRADA" && <Votar m={m} disabled={estado !== "ABIERTA" || Boolean(m.yaVoto)} />}
        {estado === "CERRADA" && (
          <Button size="sm" nativeButton={false} render={<Link to={paths.app.comunicacionesProcesoDetalle.getHref(m.proceso)} />}>
            Ver resultados
          </Button>
        )}
        {m.canal && estado !== "CERRADA" && <MiParticipacion canal={m.canal} />}
      </div>
    </section>
  )
}

/**
 * M.4.VOT.1 "Consultar mi participación": si se pierde la conexión al votar, indica si el voto llegó.
 * La urna es la elección del chat (`canal`), que ya expone `yaVoto`; nunca revela la opción elegida.
 */
export function MiParticipacion({ canal }: { canal: number }) {
  const [consultar, setConsultar] = useState(false)
  const q = useEleccionQuery(consultar ? canal : undefined)
  if (!consultar) {
    return <Button size="sm" variant="link" className="self-start px-0" onClick={() => setConsultar(true)}>Consultar mi participación</Button>
  }
  if (q.isPending || q.isFetching) return <Spinner />
  if (q.isError) return <p className="text-sm text-red">{getErrorMessage(q.error)}</p>
  return (
    <div className="flex items-center gap-2 text-sm">
      <span>{q.data?.yaVoto ? "Su voto fue recibido. Es secreto y no se puede modificar." : "Aún no hay un voto suyo registrado en esta elección."}</span>
      <Button size="sm" variant="link" onClick={() => q.refetch()}>Volver a consultar</Button>
    </div>
  )
}
