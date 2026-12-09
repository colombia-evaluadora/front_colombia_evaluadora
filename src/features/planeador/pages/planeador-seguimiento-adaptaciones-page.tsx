"use no memo"

import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { NotFoundPage } from "@/components/layout/not-found-page"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage, isNotFoundError } from "@/lib/api-client"
import { planeadorSeguimientoAdaptacionesRoute } from "@/router"

import { useDocenteGruposQuery } from "@/features/planeador/api/query/use-docente-grupos-query"
import { useActividadDetalleQuery } from "@/features/planeador/api/query/use-actividad-detalle-query"
import { useSeguimientoAdaptacionesQuery } from "@/features/planeador/api/query/use-seguimiento-adaptaciones-query"
import { ORDEN_SEGUIMIENTO } from "@/features/planeador/api/schema"
import type { SeguimientoAdaptacion } from "@/features/planeador/api/types/seguimiento-adaptaciones"
import { createSeguimientoColumns } from "@/features/planeador/components/seguimiento-adaptaciones/columns-seguimiento-adaptaciones"
import {
  DialogCorregirAplicacion,
  type ModoCorreccion,
} from "@/features/planeador/components/seguimiento-adaptaciones/dialog-corregir-aplicacion"
import { DialogRegistrarAplicacion } from "@/features/planeador/components/seguimiento-adaptaciones/dialog-registrar-aplicacion"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"

/** Seguimiento de aplicación de las adaptaciones de una actividad (A.2.ADA.1). */
export function PlaneadorSeguimientoAdaptacionesPage() {
  const { actividadId } = useParams({ strict: false }) as { actividadId?: string }
  const id = actividadId ? Number(actividadId) : undefined
  const { data: actividad, error } = useActividadDetalleQuery(id)
  const { data: grupos } = useDocenteGruposQuery()

  if (id === undefined || Number.isNaN(id) || isNotFoundError(error)) return <NotFoundPage />

  const titulo = actividad
    ? `${actividad.nombre}${actividad.gradoGrupo ? ` · ${actividad.gradoGrupo}` : ""}`
    : ""
  // Mismo chip que el formulario de la actividad.
  const nivel = grupos?.find((g) => g.grupoId === actividad?.grupoId)?.nivelEnsenanzaNombre
  const chip = actividad && nivel ? `Nivel: ${nivel} · Enfoque: ${actividad.esFormativa ? "Formativo" : "Evaluativo"}` : ""
  return (
    <NoticeProvider>
      <SeguimientoContent actividadId={id} titulo={titulo} chip={chip} />
    </NoticeProvider>
  )
}

function SeguimientoContent({ actividadId, titulo, chip }: { actividadId: number; titulo: string; chip: string }) {
  const navigate = useNavigate()
  const search = planeadorSeguimientoAdaptacionesRoute.useSearch()
  const { soloLectura } = usePlaneadorSoloLectura()
  const buscar = search.buscar ?? ""
  const pageSize = search.pageSize
  const pageIndex = search.page

  const [registrando, setRegistrando] = useState<SeguimientoAdaptacion | null>(null)
  const [corrigiendo, setCorrigiendo] = useState<{ fila: SeguimientoAdaptacion; modo: ModoCorreccion } | null>(null)

  const { data, isPending, isError, error, refetch } = useSeguimientoAdaptacionesQuery({
    actividadId,
    buscar,
    size: pageSize,
    offset: pageIndex * pageSize,
    ordenPor: search.sortBy,
    ordenAsc: search.sortDir !== "desc",
  })
  const rows = data?.rows ?? []
  const totalCount = data?.totalCount ?? 0
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize))

  const columns = useMemo(
    () =>
      createSeguimientoColumns({
        soloLectura,
        onRegistrar: setRegistrando,
        onCorregir: (fila) => setCorrigiendo({ fila, modo: "corregir" }),
        onHistorial: (fila) => setCorrigiendo({ fila, modo: "historial" }),
      }),
    [soloLectura],
  )

  const irA = (patch: Partial<typeof search>) =>
    void navigate({
      to: paths.app.planeadorSeguimientoAdaptaciones.getHref(String(actividadId)),
      search: (prev: Record<string, unknown>) => ({ ...prev, ...patch }),
      replace: true,
    })

  const { table } = useDataTable({
    pageIndex,
    pageSize,
    goToPage: (page) => irA({ page }),
    setPageSize: (size) => irA({ pageSize: size, page: 0 }),
    sorting: search.sortBy ? [{ id: search.sortBy, desc: search.sortDir === "desc" }] : [],
    setSorting: ([orden]) =>
      irA({
        sortBy: ORDEN_SEGUIMIENTO.find((columna) => columna === orden?.id),
        sortDir: orden && (orden.desc ? "desc" : "asc"),
        page: 0,
      }),
    columns,
    data: rows,
    pageCount,
    getRowId: (f) => String(f.id),
    columnVisibilityStorageKey: "planeador-seguimiento-adaptaciones-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <Button
              variant="outline"
              color="neutral"
              size="sm"
              nativeButton={false}
              render={
                <Link
                  to={paths.app.planeadorActividades.getHref()}
                  search={{ actividad: String(actividadId), modo: "grades" }}
                />
              }
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Volver
            </Button>
          }
        >
          Seguimiento de adaptaciones{titulo ? ` › ${titulo}` : ""}
        </TableScreenTitle>
        {chip && (
          <div className="px-(--screen-spacing) pt-4">
            <Badge variant="soft" color="info" className="text-xs normal-case tracking-normal">
              <span>{chip}</span>
            </Badge>
          </div>
        )}
        <TableScreenToolbar>
          <SearchQueryBar
            id="seguimiento-adaptaciones-search"
            label="Buscar por estudiante o adaptación"
            placeholder="Buscar"
            value={buscar}
            onValueChange={(valor) => irA({ buscar: valor || undefined, page: 0 })}
            onClearAll={() => irA({ buscar: undefined, page: 0 })}
            activeFilterCount={buscar ? 1 : 0}
          />
        </TableScreenToolbar>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        {data && (
          <p className="text-muted-foreground mb-3 text-sm">
            {totalCount} {totalCount === 1 ? "adaptación" : "adaptaciones"}
          </p>
        )}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={buscar ? `Sin registros que coincidan con "${buscar}".` : "No hay adaptaciones para hacer seguimiento."}
          growColumnId="resultado"
        />
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex + 1 < pageCount}
          onPageChange={(page) => irA({ page })}
          totalCount={totalCount}
          pageSize={pageSize}
          onPageSizeChange={(size) => irA({ pageSize: size, page: 0 })}
        />
      </TableScreenBody>

      <DialogRegistrarAplicacion actividadId={actividadId} fila={registrando} onClose={() => setRegistrando(null)} />
      <DialogCorregirAplicacion
        actividadId={actividadId}
        fila={corrigiendo?.fila ?? null}
        modo={corrigiendo?.modo ?? "corregir"}
        onClose={() => setCorrigiendo(null)}
      />
    </TableScreen>
  )
}
