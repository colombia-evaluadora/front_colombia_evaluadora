"use no memo"

import { useState } from "react"
import { Navigate } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { FunnelXIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { formatDateValue } from "@/lib/date-value"
import { AuditViewTabs } from "@/features/administration/audits/components/audit-view-tabs"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"

import { exportarBitacora, exportarResumen } from "@/features/bitacora/api/mutations/exportar-bitacora"
import { ExportDialog } from "@/components/export-dialog"
import { useBitacoraEstadoQuery } from "@/features/bitacora/api/query/use-bitacora-estado-query"
import { useBitacoraSedesQuery } from "@/features/bitacora/api/query/use-bitacora-sedes-query"
import { useBitacoraEstablecimientosQuery } from "@/features/bitacora/api/query/use-bitacora-establecimientos-query"
import { useJornadasQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { useBitacoraQuery } from "@/features/bitacora/api/query/use-bitacora-query"
import {
  BITACORA_ACCIONES,
  BITACORA_MODULOS,
  BITACORA_MODULO_SLUG,
  esVistaAccesos,
  moduloConSedeJornada,
  type BitacoraAccion,
  type BitacoraEstado,
  type BitacoraEvento,
  type BitacoraModulo,
  type EventoOriginal,
} from "@/features/bitacora/api/types/bitacora"
import { createAccesoColumns } from "@/features/bitacora/components/columns-accesos"
import { createBitacoraColumns } from "@/features/bitacora/components/columns-bitacora"
import { DetalleEvento } from "@/features/bitacora/components/detalle-evento"
import { DialogRestaurarEvento } from "@/features/bitacora/components/dialog-restaurar-evento"
import { ResumenPorModulo } from "@/features/bitacora/components/resumen-por-modulo"
import { Combo, SearchBitacora } from "@/features/bitacora/components/search-bitacora"
import { accionPorDefecto, useBitacoraFilters } from "@/features/bitacora/hooks/use-bitacora-filters"
import { useModulosBitacora } from "@/features/bitacora/hooks/use-modulos-bitacora"
import { fechaDia } from "@/features/bitacora/lib/textos"

/** El `NoticeProvider` lo pone el layout de Registro de actividad. */
export function BitacoraPage() {
  const { filters } = useBitacoraFilters()
  const { modulos, isLoading } = useModulosBitacora()

  if (!isLoading && !modulos.includes(filters.modulo)) {
    return modulos.length > 0 ? (
      <Navigate
        to={paths.app.bitacoraModulo.getHref(BITACORA_MODULO_SLUG[modulos[0]])}
        search={(prev: object) => prev}
        replace
      />
    ) : (
      <Navigate to={paths.app.auditoriaSesiones.getHref()} replace />
    )
  }
  return <BitacoraPageContent modulos={modulos} />
}

/** Lo que ClickHouse no tiene (persona, evento original, datos del acceso) llega con el estado. */
const conEstado = (e: BitacoraEvento, estado: BitacoraEstado | undefined): BitacoraEvento => ({
  ...e,
  registro: estado?.registro ?? e.registro,
  eventoOriginal: estado?.eventoOriginal ?? e.eventoOriginal,
  acceso: estado?.acceso ?? e.acceso,
})

function BitacoraPageContent({ modulos }: { modulos: BitacoraModulo[] }) {
  const { notify } = useNotify()
  const { data: user } = useUser()
  const esSuperAdmin = Boolean(user?.isSuperAdmin)
  const { filters: filtrosUrl, vista, setVista, applyFilters, clearAllFilters, activeFilterCount } = useBitacoraFilters()
  const paginacion = useTablePagination()
  const [expandidoId, setExpandidoId] = useState<string | null>(null)
  const [restaurando, setRestaurando] = useState<BitacoraEvento | null>(null)

  const accesos = esVistaAccesos(filtrosUrl.modulo, filtrosUrl.accion)
  const vistaActual = accesos ? "registros" : vista
  const enResumen = vistaActual === "resumen"

  // El Superadministrador consulta un establecimiento (obligatorio también en el resumen): sin elegido, el primero.
  const { data: establecimientos = [] } = useEstablishmentsOptionsQuery(esSuperAdmin)
  const filters = {
    ...filtrosUrl,
    establecimiento:
      filtrosUrl.establecimiento || (esSuperAdmin ? String(establecimientos[0]?.id ?? "") : ""),
  }
  const { modulo } = filters
  const { data: sedes = [] } = useBitacoraSedesQuery(filters.establecimiento)
  const { data: jornadas = [] } = useJornadasQuery()
  const esperaEstablecimiento = esSuperAdmin && !enResumen && modulo !== "ADMINISTRACION" && !filters.establecimiento

  const params = {
    filters,
    sorting: paginacion.sorting,
    pageIndex: paginacion.pageIndex,
    pageSize: paginacion.pageSize,
    verSistema: esSuperAdmin,
  }
  const { data, isPending, isError, error, refetch } = useBitacoraQuery(params, !esperaEstablecimiento && !enResumen)
  const filas = data?.rows ?? []
  const pageCount = data?.pageCount ?? 0
  const { data: estados } = useBitacoraEstadoQuery(
    filas.map((e) => e.id),
    modulo === "ADMINISTRACION" ? "" : filters.establecimiento,
  )
  const eventos = filas.map((e) => conEstado(e, estados?.get(e.id)))

  const columns = accesos
    ? createAccesoColumns()
    : createBitacoraColumns({
        conSedeJornada: moduloConSedeJornada(modulo),
        expandidoId,
        estados,
        onToggle: (e) => setExpandidoId((id) => (id === e.id ? null : e.id)),
      })
  const { table } = useDataTable({
    columns,
    data: eventos,
    pageCount,
    getRowId: (row) => row.id,
    ...paginacion,
    columnVisibilityStorageKey: accesos ? "bitacora-accesos-column-visibility" : "bitacora-column-visibility",
  })

  const establecimiento = establecimientos.find((e) => String(e.id) === filters.establecimiento)?.name
  // Quien no es Superadministrador ve su establecimiento fijo: el nombre (o los nombres) que da el back.
  const { data: establecimientosPropios = [] } = useBitacoraEstablecimientosQuery(!esSuperAdmin)
  const nombreEstablecimiento = esSuperAdmin
    ? (establecimiento ?? "Todos")
    : establecimientosPropios.map((e) => e.nombre).join(" · ")
  // Dónde está parado el usuario, como en B.1.LIS.1: «Establecimiento: IE Central · Desde … · Hasta …».
  const sede = sedes.find((s) => String(s.id) === filters.sede)?.nombre
  const jornada = jornadas.find((j) => String(j.id) === filters.jornada)?.name

  // Estado vacío: quita los filtros no obligatorios; el Establecimiento y las fechas se mantienen (12.2).
  const limpiarFiltrosOpcionales = () =>
    applyFilters({ ...filtrosUrl, sede: "", jornada: "", entidad: "", accion: accionPorDefecto(modulo) })

  // Cada módulo tiene sus entidades y sus acciones; sede y jornada, solo algunos.
  const cambiarModulo = (nuevo: BitacoraModulo) =>
    applyFilters({
      ...filtrosUrl,
      modulo: nuevo,
      entidad: "",
      accion: accionPorDefecto(nuevo),
      ...(moduloConSedeJornada(nuevo) ? {} : { sede: "", jornada: "" }),
    })

  // Desde una Restauración: si el original ya está en la lista se expande; si no, se busca su día.
  const verEventoOriginal = (original: EventoOriginal) => {
    const fecha = new Date(original.fecha).getTime()
    const enLista = eventos.find(
      (e) => e.fecha.getTime() === fecha && e.usuario.nombre === original.usuario && e.accion === original.accion,
    )
    if (enLista) {
      setExpandidoId(enLista.id)
      return
    }
    const dia = formatDateValue(new Date(original.fecha))
    applyFilters({ ...filtrosUrl, desde: dia, hasta: dia })
  }

  const global = modulo === "ADMINISTRACION" && !enResumen
  const alcance = [
    !global && nombreEstablecimiento && `Establecimiento: ${nombreEstablecimiento}`,
    `Desde ${fechaDia(`${filters.desde}T00:00:00`)}`,
    `Hasta ${fechaDia(`${filters.hasta}T00:00:00`)}`,
    !global && sede && `Sede: ${sede}`,
    !global && jornada && `Jornada: ${jornada}`,
    filters.accion.length > 0 && `Acción: ${filters.accion.map((a) => BITACORA_ACCIONES[a as BitacoraAccion] ?? a).join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle description={alcance}>Registro de actividad</TableScreenTitle>
        <AuditViewTabs />
        {/* B.1.LIS.1 / B.1.LIS.1a: las pestañas van arriba, antes del buscador (como en el prototipo). */}
        {!accesos && (
          <Tabs className="px-(--screen-spacing)" value={vista} onValueChange={(v) => setVista(v as "registros" | "resumen")}>
            <TabsList>
              <TabsTrigger value="registros">Registros</TabsTrigger>
              <TabsTrigger value="resumen">Resumen por módulo</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <TableScreenToolbar>
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
            {/* El resumen cuenta todos los módulos. */}
            {!enResumen && (
              <div className="w-full sm:w-60">
                <Combo
                  id="bitacora-modulo"
                  label="Módulo"
                  options={modulos.map((m) => ({ value: m, label: BITACORA_MODULOS[m] }))}
                  value={modulo}
                  onChange={(v) => v && cambiarModulo(v as BitacoraModulo)}
                  obligatorio
                />
              </div>
            )}
            <SearchBitacora
              filters={filters}
              applyFilters={applyFilters}
              clearAllFilters={clearAllFilters}
              activeFilterCount={activeFilterCount}
              esSuperAdmin={esSuperAdmin}
              resumen={enResumen}
            />
          </div>
          {/* Exportar en la línea del buscador, a la derecha: el menú Excel / PDF común (CLAUDE.md §13), antes dos
              botones (B.1.LIS.1). Respeta la búsqueda y los filtros activos; en el Resumen, la tabla del resumen. */}
          <TableScreenActions>
            {/* B.7.LIS.1: en los accesos, el botón de columnas va junto a la búsqueda. */}
            {accesos && <DataTableViewOptions table={table} />}
            <ExportDialog
              label={enResumen ? "Exportar resumen" : "Exportar registros"}
              description={
                enResumen
                  ? "Exporta el resumen por módulo con los filtros aplicados."
                  : "Exporta los registros de la bitácora que coinciden con la búsqueda y los filtros."
              }
              texto="Exportar"
              disabled={!enResumen && eventos.length === 0}
              onExport={(formato) =>
                enResumen ? exportarResumen(formato, filters, alcance) : exportarBitacora(formato, params, alcance)
              }
            />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        {enResumen ? (
          <ResumenPorModulo filters={filters} />
        ) : (
        <>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          renderSubRow={(row) =>
            !accesos && expandidoId === row.original.id ? (
              <DetalleEvento
                evento={row.original as BitacoraEvento}
                modulo={modulo}
                estado={estados?.get(row.original.id)}
                onRestaurar={setRestaurando}
                onVerEventoOriginal={verEventoOriginal}
              />
            ) : null
          }
          emptyMessage={
            <span className="flex flex-col items-center gap-3">
              No hay registros de la bitácora que coincidan con la búsqueda y los filtros aplicados.
              <Button size="sm" variant="outline" color="neutral" onClick={limpiarFiltrosOpcionales}>
                <FunnelXIcon data-icon="inline-start" />
                Limpiar filtros
              </Button>
            </span>
          }
        />
        <Pagination
          viewOptions={accesos ? undefined : <DataTableViewOptions table={table} />}
          pageIndex={paginacion.pageIndex}
          pageCount={pageCount}
          canPrev={paginacion.pageIndex > 0}
          canNext={paginacion.pageIndex < pageCount - 1}
          onPageChange={paginacion.goToPage}
          totalCount={data?.totalCount ?? 0}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
        </>
        )}
      </TableScreenBody>

      <DialogRestaurarEvento
        modulo={modulo}
        establecimiento={filters.establecimiento}
        evento={restaurando}
        estado={restaurando ? estados?.get(restaurando.id) : undefined}
        onClose={() => setRestaurando(null)}
        onRestaurado={() => {
          setRestaurando(null)
          notify("Información restaurada. Se creó el evento Restauración.")
        }}
      />
    </TableScreen>
  )
}
