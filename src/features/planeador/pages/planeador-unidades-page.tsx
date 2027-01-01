"use no memo"

import { recordarNivel } from "@/features/planeador/lib/nivel-recordado"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useEffect, useCallback, useMemo, useState } from "react"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { PlanillasAuxiliaresButton } from "@/features/planeador/components/dialogs/dialog-planillas-auxiliares"
import { Badge } from "@/components/ui/badge"
import { AccionesSecundarias } from "@/components/layout/acciones-secundarias"
import { Button } from "@/components/ui/button"
import { NoticeProvider } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { ControlPointIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"

import { useUnidadesQuery } from "@/features/planeador/api/query/use-unidades-query"
import { useUnidadOpcionesCrearQuery } from "@/features/planeador/api/query/use-unidad-opciones-query"
import { filtraPorGradoYArea, opcionesDeSecuencias } from "@/features/planeador/lib/filtros-secuencia"
import { useUnidadesTabsQuery } from "@/features/planeador/api/query/use-unidades-tabs-query"
import { useActividadesTabsQuery } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { ROTULO_ACTIVIDAD_FALLBACK } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { DialogEliminarUnidad } from "@/features/planeador/components/dialogs/dialog-eliminar-unidad"
import { DialogExportUnidades } from "@/features/planeador/components/dialogs/dialog-export-unidades"
import { SearchPlaneador } from "@/features/planeador/components/search/search-planeador"
import { PlaneadorPestanas } from "@/features/planeador/components/planeador-pestanas"
import { PlaneadorSelectorNivel } from "@/features/planeador/components/planeador-selector-nivel"
import { rotuloCompuesto } from "@/features/planeador/lib/rotulos-compuestos"
import { usePlaneadorNiveles } from "@/features/planeador/hooks/use-planeador-niveles"
import { ROTULO_UNIDAD_FALLBACK } from "@/features/planeador/lib/unidad-instrumento-label"
import { armarPestanas, searchDeActividades, searchDeSecuencias, type PestanaPlaneador } from "@/features/planeador/lib/planeador-pestana"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"
import { PendingCreations } from "@/features/planeador/components/pending-creations"
import { createUnidadColumns } from "@/features/planeador/components/unidades/columns-unidades"
import { useUnidadesFilters } from "@/features/planeador/hooks/use-planeador-filters"
import { useInstrumentoFiltroOptions } from "@/features/planeador/api/query/use-instrumento-evaluacion-catalog"
import { pluralizarRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"

import { planeadorUnidadesRoute } from "@/router"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { alcanceSearchDe, usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import { useNotificarErrores } from "@/features/planeador/hooks/use-notificar-errores"
import { PlaneadorLecturaBanner } from "@/features/planeador/components/planeador-docente-selector"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { getErrorMessage } from "@/lib/api-client"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"

/** Listado de unidades temáticas / proyectos pedagógicos (A.2.UNI.LIS.1-5). NoticeProvider debe ser ancestro de useNotify. */
export function PlaneadorUnidadesPage() {
  return (
    <NoticeProvider>
      {/* Paginación en estado local: el listado llega completo (hasta 500) y se corta aquí. */}
      <TablePaginationProvider>
        <PlaneadorUnidadesPageContent />
      </TablePaginationProvider>
    </NoticeProvider>
  )
}

function PlaneadorUnidadesPageContent() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const search = useSearch({ from: planeadorUnidadesRoute.id })
  const { puedeCrear: conPermisoCrear, soloLectura, planea } = usePlaneadorSoloLectura()
  // §13: sin carga donde crear, «+ Agregar» no sale.
  const { data: opcionesCrear } = useUnidadOpcionesCrearQuery(conPermisoCrear)
  const puedeCrear = conPermisoCrear && (opcionesCrear == null || opcionesCrear.length > 0)
  // Con outbox, crear/editar unidades funciona sin red.
  const soloEnLinea = useOfflineWritable()
  // Los hooks de consulta leen el alcance (sede/año/jornada/docente) de la URL.
  const scope = usePlaneadorDocenteScope()
  const paginacion = useTablePagination()

  const buscar = search.buscar ?? ""
  const { filters, applyFilters, clearAllFilters, activeFilterCount } = useUnidadesFilters()

  const { data: instrumentoOptions = [] } = useInstrumentoFiltroOptions()
  // Sede y Jornada del docente filtran en el backend; Grado y Área, sobre el listado.
  const { data: unidadesResult, isPending, isError, error, refetch } = useUnidadesQuery({
    sede: search.sedeDocente,
    jornada: search.jornadaDocente,
  })
  const unidades = unidadesResult?.rows

  // El nivel elegido acota a los grados de su referente; un `?instrumento=` viejo resuelve a su nivel.
  const { data: unidadTabs = [], error: errorTabs } = useUnidadesTabsQuery()
  useNotificarErrores([errorTabs])
  const nivelUrl =
    search.nivelEnsenanza ??
    (search.referente == null
      ? unidadTabs.find((t) => t.instrumento === search.instrumento)?.referenteId
      : undefined) ??
    undefined
  const niveles = usePlaneadorNiveles({ nivel: nivelUrl })
  const referenteElegido = niveles.nivelId ?? search.referente
  const tabActiva =
    referenteElegido != null ? unidadTabs.find((t) => t.referenteId === referenteElegido) : undefined

  // Sin pestaña elegida, la de la carga del usuario: la que se ve marcada, no la primera del alcance.
  const tabResuelta =
    tabActiva ?? unidadTabs.find((t) => t.referenteId === niveles.tabActiva?.referenteId) ?? unidadTabs[0]
  // El rótulo varía por referente ("Unidad temática"/"Proyecto pedagógico").
  const rotuloUnidad = tabResuelta?.instrumento ?? ROTULO_UNIDAD_FALLBACK
  const tabLabel = rotuloUnidad.toLowerCase()
  const tabLabelPlural = pluralizarRotulo(tabLabel)
  const exportarLabel = `Exportar ${tabLabelPlural} filtrad${terminacionRotulo(rotuloUnidad)}s`
  // Viaja al crear para acotar Grado/Asignatura desde el primer render.
  const instrumentoActivo = tabResuelta?.instrumento

  const filtered = useMemo(() => {
    const todas = unidades ?? []
    const porInstrumento =
      tabActiva && tabActiva.gradoIds.length > 0
        ? todas.filter((u) => u.gradoId != null && tabActiva.gradoIds.includes(u.gradoId))
        : todas
    // Estado/Instrumento no los recibe el backend; el listado llega completo (hasta 500).
    const porFiltros = porInstrumento.filter(
      (u) =>
        (!filters.estado || u.status === filters.estado) &&
        (!filters.filtro || String(u.instrumentoId ?? "") === filters.filtro),
    )
    const porContexto = filtraPorGradoYArea(porFiltros, { grado: search.grado, asignatura: search.asignatura })
    const term = buscar.trim().toLowerCase()
    if (!term) return porContexto
    return porContexto.filter((u) =>
      [u.nombre, u.area, u.asignatura, u.grado].join(" ").toLowerCase().includes(term),
    )
  }, [unidades, tabActiva, filters.estado, filters.filtro, buscar, search.grado, search.asignatura])

  // La lista se filtra en front, así que el export viaja como `IDS`.
  const exportFilters = {
    FUNCIONARIO: scope.funcionario,
    SEDE: scope.sedeId,
    PERIODO: scope.periodoId,
    IDS: filtered.map((u) => u.id),
  }
  const { data: actividadTabs = [] } = useActividadesTabsQuery()
  const referenteActivo = tabResuelta?.referenteId ?? null
  const rotuloActividad =
    actividadTabs.find((t) => referenteActivo != null && t.referenteId === referenteActivo)?.rotulo ??
    (actividadTabs.length === 1 ? actividadTabs[0].rotulo : ROTULO_ACTIVIDAD_FALLBACK)
  // Con varios referentes en el archivo («Todos los niveles»), rótulos compuestos.
  const rotulosExport = {
    unidad: (tabActiva ? undefined : rotuloCompuesto([niveles.rotuloUnidad])) ?? rotuloUnidad,
    actividades: tabActiva
      ? pluralizarRotulo(rotuloActividad)
      : (rotuloCompuesto(niveles.tabsVisibles.map((t) => pluralizarRotulo(t.rotulo))) ?? pluralizarRotulo(rotuloActividad)),
    area: rotuloCompuesto(filtered.map((u) => u.rotuloArea)),
  }

  // Rótulos de columna: los del backend (Dimensión/Experiencias en Preescolar).
  const rotuloArea = filtered.find((u) => u.rotuloArea)?.rotuloArea ?? "Asignatura"
  const rotuloEjecucionPlural = pluralizarRotulo(
    filtered.find((u) => u.rotuloEjecucion)?.rotuloEjecucion ?? rotuloActividad,
  )
  // Sin forma de cálculo (Preescolar) la columna no se ofrece.
  const conCalculo = filtered.some((u) => u.calculoDefinitiva && u.enfoquePedagogico !== "Formativo")

  const alcance = alcanceSearchDe(scope)
  const irAActividades = (pestana: PestanaPlaneador, referenteId?: number) =>
    void navigate({
      to: paths.app.planeadorActividades.getHref(),
      search: searchDeActividades(alcance, niveles.nivelId, pestana, referenteId),
    })
  const pestanas = armarPestanas({
    referentes: niveles.referentes,
    nivelId: niveles.nivelId,
    conCalendario: planea,
    etiquetas: {
      ejecuciones: primeraMayuscula(niveles.rotulosPlural || "actividades"),
      secuencias: primeraMayuscula(niveles.rotulosUnidadPlural || "unidades temáticas"),
    },
  })
  const elegirNivel = (siguiente: number | undefined) => {
    recordarNivel(user?.id, siguiente)
    void navigate({
      to: planeadorUnidadesRoute.id,
      search: (prev) => ({
        ...prev,
        nivelEnsenanza: siguiente,
        referente: undefined,
        instrumento: unidadTabs.find((t) => siguiente != null && t.referenteId === siguiente)?.instrumento,
        unidad: undefined,
      }),
      replace: true,
    })
  }

  // La miga sale de `?instrumento=`: sin él diría «Unidad temática» aunque el rótulo sea otro.
  const faltaInstrumento = !search.instrumento && tabResuelta != null
  // En «Todos los niveles» se fija el referente de la pestaña marcada, como al pulsarla: sin él, el rótulo
  // acotaría la pantalla a ese nivel.
  const referenteMarcado =
    niveles.hayVariosNiveles && niveles.nivelId == null ? (tabResuelta?.referenteId ?? undefined) : search.referente
  useEffect(() => {
    if (!faltaInstrumento) return
    void navigate({
      to: planeadorUnidadesRoute.id,
      search: { ...search, instrumento: rotuloUnidad, referente: referenteMarcado },
      replace: true,
    })
  }, [faltaInstrumento, rotuloUnidad, referenteMarcado, search, navigate])

  const [eliminando, setEliminando] = useState<UnidadTematica | null>(null)

  const handleVer = useCallback(
    (unidad: UnidadTematica) =>
      void navigate({
        to: paths.app.planeadorUnidadDetalle.getHref(String(unidad.id)),
        search: { instrumento: rotuloUnidad },
      }),
    [navigate, rotuloUnidad],
  )
  const handleModificar = useCallback(
    (unidad: UnidadTematica) =>
      void navigate({
        to: paths.app.planeadorUnidadEditar.getHref(String(unidad.id)),
        // Para la miga de pan de la edición, que no tiene otra fuente del rótulo.
        search: { instrumento: rotuloUnidad },
      }),
    [navigate, rotuloUnidad],
  )
  const handleEliminar = useCallback((unidad: UnidadTematica) => setEliminando(unidad), [])
  const handleEliminarOpenChange = useCallback((open: boolean) => {
    if (!open) setEliminando(null)
  }, [])

  const columns = useMemo(
    () =>
      createUnidadColumns({
        rotuloArea,
        rotuloEjecucionPlural,
        onVer: handleVer,
        onModificar: handleModificar,
        onEliminar: handleEliminar,
        soloLectura,
      }).filter((c) => c.id !== "calculo" || conCalculo),
    [rotuloArea, rotuloEjecucionPlural, handleVer, handleModificar, handleEliminar, soloLectura, conCalculo],
  )

  const totalCount = filtered.length
  const pageCount = Math.max(1, Math.ceil(totalCount / paginacion.pageSize))
  // Un filtro puede dejar la página actual fuera de rango.
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const pagina = useMemo(
    () => filtered.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize),
    [filtered, pageIndex, paginacion.pageSize],
  )

  const { table } = useDataTable({
    ...paginacion,
    pageIndex,
    columns,
    data: pagina,
    pageCount,
    getRowId: (u) => String(u.id),
    columnVisibilityStorageKey: "planeador-unidades-column-visibility",
  })

  return (
    // Alto completo desde `md`: ver el comentario en `planeador-page.tsx`.
    <TableScreen className="md:h-[calc(100dvh-4.5rem)] md:min-h-[40rem] md:flex-none">
      <TableScreenHeader>
        {/* Planillas auxiliares va en la barra de acciones, no en el título (CLAUDE.md §13); la etiqueta de estado sí
            acompaña al título. */}
        <TableScreenTitle>
          <span className="flex items-center gap-2">
            Planeador
            {soloLectura && (
              <Badge variant="soft" color="neutral">
                Solo lectura
              </Badge>
            )}
          </span>
        </TableScreenTitle>

        <PlaneadorPestanas
          pestanas={pestanas}
          pestana="secuencias"
          referenteId={search.referente}
          onPestana={irAActividades}
          secuenciasSearch={(referenteId) => searchDeSecuencias(alcance, niveles.nivelId, unidadTabs, referenteId)}
        />

        <TableScreenToolbar>
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-4">
            {niveles.hayVariosNiveles && (
              <PlaneadorSelectorNivel niveles={niveles.niveles} nivelId={niveles.nivelId} onNivel={elegirNivel} />
            )}
            <SearchPlaneador
              activeFilterCount={activeFilterCount}
              filters={filters}
              applyFilters={applyFilters}
              clearAllFilters={clearAllFilters}
              instrumentoOptions={instrumentoOptions}
              rotuloUnidad={rotuloUnidad}
              secuencia={{
                inicial: {
                  grado: search.grado,
                  asignatura: search.asignatura,
                  sedeDocente: search.sedeDocente,
                  jornadaDocente: search.jornadaDocente,
                },
                opciones: { ...opcionesDeSecuencias(unidades ?? []), rotuloArea, conSedeJornada: true },
              }}
            />
          </div>
          <TableScreenActions>
            {/* Secundarias primero (en celular, en el ⋮ «Más acciones») y el primario al final. */}
            <AccionesSecundarias>
              <PlanillasAuxiliaresButton />
              <DialogExportUnidades
                label={exportarLabel}
                rotuloPlural={tabLabelPlural}
                filters={exportFilters}
                rotulos={rotulosExport}
                disabled={filtered.length === 0}
              />
            </AccionesSecundarias>
            {/* Rótulo de hasta 400 caracteres: sin `min-w-0` + tope estiraba la barra fuera de pantalla. */}
            {puedeCrear && (
              <Button
                color="primary"
                size="sm"
                variant="fill"
                className="min-w-0 max-w-[18rem] shrink"
                aria-label={`Agregar ${tabLabel}`}
                title={soloEnLinea.tooltip ?? `Agregar ${tabLabel}`}
                disabled={soloEnLinea.disabled}
                nativeButton={soloEnLinea.disabled}
                render={
                  soloEnLinea.disabled ? undefined : (
                    <Link
                      to={paths.app.planeadorUnidadCrear.getHref()}
                      search={instrumentoActivo ? { instrumento: instrumentoActivo } : undefined}
                    />
                  )
                }
              >
                <ControlPointIcon data-icon="inline-start" />
                <span className="truncate">Agregar {tabLabel}</span>
              </Button>
            )}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <PendingCreations tipo="unidad" />
      <TableScreenBody>
        <PlaneadorLecturaBanner className="mb-4" />
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={
            buscar
              ? `Sin registros que coincidan con "${buscar}".`
              : `Aún no hay ${tabLabelPlural}. Use + Agregar ${tabLabel} para crear ${terminacionRotulo(rotuloUnidad) === "a" ? "la primera" : "el primero"}.`
          }
          growColumnId="nombre"
        />
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex + 1 < pageCount}
          onPageChange={paginacion.goToPage}
          totalCount={totalCount}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
      </TableScreenBody>

      {eliminando && (
        <DialogEliminarUnidad
          unidad={eliminando}
          rotuloUnidad={rotuloUnidad}
          open
          onOpenChange={handleEliminarOpenChange}
        />
      )}
    </TableScreen>
  )
}
