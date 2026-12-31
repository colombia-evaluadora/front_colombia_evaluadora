"use no memo"

import { lazy, Suspense, useState } from "react"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { TableScreen, TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, ControlPointIcon, PersonAddIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { conOrdenServidor, ordenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { columnasGestionables } from "@/features/gestion-estudiantil/inclusion/utils/columnas-gestionables"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

import { useGradosFiltroQuery, usePiarListaQuery, usePrefetchPiar, useSinPiarQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import { FILTROS_VACIOS, type PiarFiltros, type PiarRow } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { usePiarAccess } from "@/features/gestion-estudiantil/inclusion/piar/api/use-piar-access"
import { BusquedaPiar } from "@/features/gestion-estudiantil/inclusion/piar/components/busqueda-piar"
import { buildColumnasPiar, ORDEN_PIAR } from "@/features/gestion-estudiantil/inclusion/piar/components/columnas-piar"
import { DialogProfesionalCargo, type DialogoProfesional } from "@/features/gestion-estudiantil/inclusion/piar/components/dialogos/dialog-profesional-cargo"
import { AvisoSedeSinResponsable, AvisoSinProfesional } from "@/features/gestion-estudiantil/inclusion/piar/components/avisos-sede"
import type { AvisoSedeRow } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { AvisoPiar } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"

type Pestana = "piar" | "orientacion" | "informe" | "historia"

const TabHistoria = lazy(() =>
  import("@/features/gestion-estudiantil/inclusion/historia/components/tab-historia").then((m) => ({ default: m.TabHistoria })),
)

const TabOrientacion = lazy(() =>
  import("@/features/gestion-estudiantil/inclusion/orientacion/components/tab-orientacion").then((m) => ({ default: m.TabOrientacion })),
)
const TabInforme = lazy(() =>
  import("@/features/gestion-estudiantil/inclusion/informe/components/tab-informe").then((m) => ({ default: m.TabInforme })),
)

function AvisoSinPiar({ enabled }: { enabled: boolean }) {
  const { data } = useSinPiarQuery("", "", enabled)
  const filas = data ?? []
  if (!filas.length) return null
  return (
    <AvisoPiar>
      {filas.length} estudiante{filas.length === 1 ? " con condición especial aún no tiene" : "s con condición especial aún no tienen"} PIAR Vigente:{" "}
      {filas.map((f, i) => (
        <span key={f.fk_tmatricula}>
          {i > 0 && " · "}
          {/* Con Borrador se continúa ese PIAR: no cabe un segundo por estudiante y Período. */}
          {f.fk_tpiar_borrador ? (
            <Link className="text-primary hover:underline" to={paths.app.piarFicha.getHref(f.fk_tpiar_borrador)}>
              {f.estudiante_nombre} ({f.grado_grupo})
            </Link>
          ) : (
            <Link className="text-primary hover:underline" to={paths.app.piarNuevo.getHref()} search={{ matricula: f.fk_tmatricula }}>
              {f.estudiante_nombre} ({f.grado_grupo})
            </Link>
          )}
        </span>
      ))}
      .
    </AvisoPiar>
  )
}

/** Primario de alta («Nuevo PIAR», «Nueva atención»): apagado sin permiso, con el motivo en el tooltip (el botón
 *  deshabilitado no recibe el mouse, así que el tooltip va en un `span` enfocable que lo envuelve). */
function BotonCrear({ texto, motivo, puede, onClick }: { texto: string; motivo: string; puede: boolean; onClick: () => void }) {
  const boton = (
    <Button size="sm" disabled={!puede} onClick={onClick}>
      <ControlPointIcon data-icon="inline-start" />
      {texto}
    </Button>
  )
  if (puede) return boton
  return (
    <Tooltip>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />}>
        {boton}
      </TooltipTrigger>
      <TooltipContent>{motivo}</TooltipContent>
    </Tooltip>
  )
}

function PiarListaContent() {
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const navigate = useNavigate()
  const access = usePiarAccess()
  const prefetch = usePrefetchPiar()

  const { tab } = useSearch({ strict: false }) as { tab?: Pestana }
  const [elegida, setPestana] = useState<Pestana | null>(tab ?? null)
  // Sin pestaña elegida, la primera a la que el usuario tiene acceso (llega con `/inclusion/acceso`).
  const pestana: Pestana = elegida ?? (access.veListado ? "piar" : access.veInforme ? "informe" : access.veHistoria ? "historia" : "piar")
  const [search, setSearch] = useState("")
  const [filtros, setFiltros] = useState<PiarFiltros>(FILTROS_VACIOS)


  const { data, isPending, isError, error, refetch } = usePiarListaQuery({ search, filtros, pageIndex, pageSize, orden: ordenServidor(sorting, ORDEN_PIAR) }, access.veListado)

  const aplicar = (next: PiarFiltros) => {
    setFiltros(next)
    goToPage(0)
  }

  const grados = useGradosFiltroQuery()

  const irFicha = (row: PiarRow, accion?: "acta" | "cerrar") =>
    navigate({ to: paths.app.piarFicha.getHref(row.id), search: accion ? { accion } : {} })

  const [dialogoProfesional, setDialogoProfesional] = useState<DialogoProfesional | null>(null)
  const hayAsignables = (data?.rows ?? []).some((r) => r.puede_asignar_profesional)

  const columns = conOrdenServidor(
    columnasGestionables(
      buildColumnasPiar({
        access,
        prefetch,
        irFicha,
        hayAsignables,
        asignarProfesional: (fila) => setDialogoProfesional({ tipo: "asignar", filas: [fila] }),
        tomarACargo: (fila) => setDialogoProfesional({ tipo: "tomar", fila }),
      }),
    ),
    ORDEN_PIAR,
  )

  const { table, selectedRows, resetSelection } = useDataTable({
    columns,
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? 1,
    getRowId: (row) => String(row.id),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "piar-column-visibility",
  })

  // ASG.2: el aviso entrega filas mínimas; el modal solo usa nombre, grado, condición y matrícula.
  const [marcados, setMarcados] = useState<number[]>([])
  const comoPiarRow = (f: AvisoSedeRow) => ({ ...f, id: f.fk_tpiar ?? 0, fk_tfuncionario_cargo: null }) as unknown as PiarRow
  const seleccionadas = selectedRows.filter((r) => r.puede_asignar_profesional)

  const badgeCount =Object.values(filtros).filter(Boolean).length
  const hayFiltros = Boolean(search) || badgeCount > 0

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
        >
          Inclusión y orientación
        </TableScreenTitle>
        <NoticeOutlet className="px-(--screen-spacing) pt-3" />
        {access.error && (
          <div className="grid justify-items-start gap-2 px-(--screen-spacing) pt-3">
            <AvisoPiar tipo="error">{mensajePiar(access.error)}</AvisoPiar>
            <Button size="sm" variant="outline" color="neutral" onClick={access.reintentar}>
              <ArrowCounterClockwiseIcon data-icon="inline-start" />
              Reintentar
            </Button>
          </div>
        )}
        <Tabs value={pestana} onValueChange={(v) => setPestana(v as Pestana)}>
          <TabsList>
            {access.veListado && <TabsTrigger value="piar">PIAR</TabsTrigger>}
            {access.veOrientacion && <TabsTrigger value="orientacion">Orientación</TabsTrigger>}
            {access.veInforme && <TabsTrigger value="informe">Gestión de inclusión</TabsTrigger>}
            {access.veHistoria && <TabsTrigger value="historia">Historia escolar</TabsTrigger>}
          </TabsList>
        </Tabs>
        {pestana === "piar" && (
          <div className="px-(--screen-spacing) pt-4 empty:hidden">
            <AvisoSinPiar enabled={access.veAvisoSinPiar} />
            <div className="mt-3 grid gap-4 empty:hidden">
              <AvisoSedeSinResponsable enabled={access.veAvisoSinPiar} />
              <AvisoSinProfesional
                enabled={access.veAvisoSinPiar}
                seleccion={marcados}
                onSeleccion={setMarcados}
                onAsignar={(f) => setDialogoProfesional({ tipo: "asignar", filas: [comoPiarRow(f)] })}
                onAsignarVarios={(fs) => setDialogoProfesional({ tipo: "asignar", filas: fs.map(comoPiarRow) })}
                onTomar={(f) => setDialogoProfesional({ tipo: "tomar", fila: comoPiarRow(f) })}
              />
            </div>
          </div>
        )}
        {pestana === "piar" && <TableScreenToolbar>
          <BusquedaPiar search={search} filtros={filtros} onSearch={setSearch} onFiltros={aplicar} grados={grados.data ?? []} />
          <TableScreenActions>
            {hayAsignables && (
              <Button
                size="sm"
                variant="outline"
                color="neutral"
                disabled={seleccionadas.length === 0}
                onClick={() => setDialogoProfesional({ tipo: "asignar", filas: seleccionadas })}
              >
                <PersonAddIcon data-icon="inline-start" />
                Asignar a varios
              </Button>
            )}
            <BotonCrear
              texto="Nuevo PIAR"
              motivo="Su perfil no tiene permiso para crear PIAR."
              puede={access.puedeCrearPiar}
              onClick={() => navigate({ to: paths.app.piarNuevo.getHref() })}
            />
          </TableScreenActions>
        </TableScreenToolbar>}
      </TableScreenHeader>
      {pestana !== "piar" ? (
        <TableScreenBody>
          <Suspense fallback={<Skeleton className="h-48 w-full" />}>
            {pestana === "orientacion" ? (
              <TabOrientacion
                accion={
                  <BotonCrear
                    texto="Nueva atención"
                    motivo="Su perfil no tiene permiso para registrar atenciones."
                    puede={access.puedeCrearAtencion}
                    onClick={() => navigate({ to: paths.app.atencionNueva.getHref() })}
                  />
                }
              />
            ) : pestana === "historia" ? <TabHistoria /> : <TabInforme />}
          </Suspense>
        </TableScreenBody>
      ) : (
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          growColumnId="estudiante"
          emptyMessage={hayFiltros ? "No hay PIAR para los filtros aplicados." : "Aún no hay PIAR en este período."}
          errorMessage={error ? mensajePiar(error) : undefined}
        />
        <Pagination
          pageIndex={pageIndex}
          pageCount={data?.pageCount ?? 1}
          canPrev={pageIndex > 0}
          canNext={pageIndex < (data?.pageCount ?? 1) - 1}
          onPageChange={goToPage}
          totalCount={data?.totalCount ?? 0}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
      )}
      <DialogProfesionalCargo
        dialogo={dialogoProfesional}
        onClose={() => setDialogoProfesional(null)}
        onHecho={() => {
          resetSelection()
          setMarcados([])
        }}
      />
    </>
  )
}

/** G.4.PIA.LIS.1-3 y pestañas de G.4.ORI: orientación e informe cargan solo al abrirlas. */
export function PiarListaPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <TablePaginationProvider>
          <PiarListaContent />
        </TablePaginationProvider>
      </TableScreen>
    </NoticeProvider>
  )
}
