"use no memo"

import { useState } from "react"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, ChartBarIcon, EyeIcon, InfoIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useEleccionQuery } from "@/features/comunicaciones/chat/api/query/use-eleccion-query"
import { useMisProcesosQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import {
  cierreVotacion,
  diaMesAnioBogota,
  ESTADO_VOTACION,
  estadoVotacion,
  horaBogota,
  modalidadVotacion,
  participacionVotacion,
} from "@/features/comunicaciones/procesos/lib/mis-elecciones"

function Votar({ m, disabled, onVotar }: { m: MiProceso; disabled?: boolean; onVotar?: (m: MiProceso) => void }) {
  if (disabled || !m.canal) return <Button size="sm" disabled>Votar</Button>
  if (onVotar) return <Button size="sm" onClick={() => onVotar(m)}>Votar</Button>
  return (
    <Button size="sm" nativeButton={false} render={<Link to={paths.app.comunicacionesChat.getHref()} search={{ canal: m.canal } as never} />}>
      Votar
    </Button>
  )
}

function crearColumnas(onVer: (m: MiProceso) => void, onVotar?: (m: MiProceso) => void, conAnio = false): ColumnDef<MiProceso>[] {
  return [
    {
      id: "eleccion",
      accessorKey: "nombre",
      meta: { label: "Elección" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Elección" />,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-semibold">{row.original.nombre}</span>
          <Badge variant="soft" color="info">{modalidadVotacion(row.original)}</Badge>
        </div>
      ),
    },
    {
      id: "estado",
      accessorFn: (m) => ESTADO_VOTACION[estadoVotacion(m)].label,
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => {
        const e = ESTADO_VOTACION[estadoVotacion(row.original)]
        return <Badge variant="soft" color={e.color}>{e.label}</Badge>
      },
    },
    {
      id: "cierre",
      accessorFn: (m) => cierreVotacion(m, conAnio),
      meta: { label: "Cierre" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Cierre" />,
    },
    {
      id: "participacion",
      accessorFn: participacionVotacion,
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
        const estado = estadoVotacion(m)
        if (estado === "ABIERTA" && !m.yaVoto) return <Votar m={m} onVotar={onVotar} />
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
export function MisElecciones({ portal }: { portal?: OpcionesPortalElecciones } = {}) {
  const [verLocal, setVerLocal] = useState<number | null>(null)
  const ver = portal ? portal.eleccion : verLocal
  const setVer = portal ? portal.onEleccion : setVerLocal
  const q = useMisProcesosQuery()
  const filas = (q.data ?? []).filter((m) => m.enPadron && m.canal)
  const seleccionada = filas.find((m) => m.eleccion === ver)
  if (seleccionada) return <DetalleEleccion m={seleccionada} onVolver={() => setVer(null)} portal={portal} />
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Tabla filas={filas} isPending={q.isPending} isError={q.isError} error={q.error} onRetry={() => void q.refetch()} onVer={(m) => setVer(m.eleccion)} onVotar={portal?.onVotar} />
    </TablePaginationProvider>
  )
}

/** En el portal la elección abierta vive en la URL y votar abre el tarjetón; «Ver resultados» va a la página pública del proceso. */
export interface OpcionesPortalElecciones {
  eleccion: number | null
  onEleccion: (eleccion: number | null) => void
  onVotar: (m: MiProceso) => void
}

function Tabla({ filas, isPending, isError, error, onRetry, onVer, onVotar }: {
  filas: MiProceso[]
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  onVer: (m: MiProceso) => void
  onVotar?: (m: MiProceso) => void
}) {
  const paginacion = useTablePagination()
  const pageCount = Math.max(1, Math.ceil(filas.length / paginacion.pageSize))
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const { table } = useDataTable({
    columns: crearColumnas(onVer, onVotar, Boolean(onVotar)),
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
function DetalleEleccion({ m, onVolver, portal }: { m: MiProceso; onVolver: () => void; portal?: OpcionesPortalElecciones }) {
  const estado = estadoVotacion(m)
  const e = ESTADO_VOTACION[estado]
  const cerrada = m.cerradaEn ?? m.votacionCierre
  const hrefResultados = portal ? paths.publico.convocatoria.getHref(String(m.proceso)) : paths.app.comunicacionesProcesoDetalle.getHref(m.proceso)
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
      <dl className="flex flex-wrap gap-x-12 gap-y-2 text-sm">
        <Dato etiqueta="Modalidad" valor={modalidadVotacion(m)} />
        <Dato etiqueta="Cierre" valor={cierreVotacion(m, Boolean(portal))} />
        <Dato etiqueta="Mi participación" valor={participacionVotacion(m)} />
      </dl>
      {estado === "SUSPENDIDA" && (
        <div role="status" className="flex items-start gap-3 rounded-lg border border-yellow-stroke bg-yellow-22 p-4 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-yellow" />
          <div className="flex flex-col gap-1">
            <p className="font-medium">La votación está suspendida temporalmente por una incidencia.</p>
            <p>Los votos ya recibidos y el padrón se conservan. Le avisaremos cuando se reanude o se anule.</p>
          </div>
        </div>
      )}
      {estado === "CERRADA" && !m.yaVoto && cerrada && (
        <div role="status" className="flex items-start gap-3 rounded-lg border border-blue-stroke bg-blue-22 p-4 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-blue" />
          <div className="flex flex-col gap-2">
            <p className="text-base">La votación cerró el {diaMesAnioBogota(new Date(cerrada))} a las {horaBogota(new Date(cerrada))}</p>
            <p>Usted estaba habilitado y no emitió voto. Después del cierre no se aceptan votos.</p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {estado !== "CERRADA" && <Votar m={m} disabled={estado !== "ABIERTA" || Boolean(m.yaVoto)} onVotar={portal?.onVotar} />}
        {estado === "CERRADA" && (
          <Button variant="outline" color="neutral" nativeButton={false} render={<Link to={hrefResultados} />}>
            <ChartBarIcon data-icon="inline-start" />
            Ver resultados
          </Button>
        )}
        {m.canal && estado !== "CERRADA" && <MiParticipacion canal={m.canal} />}
      </div>
    </section>
  )
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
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
