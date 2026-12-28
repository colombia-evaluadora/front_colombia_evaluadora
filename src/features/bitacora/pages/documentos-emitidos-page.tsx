"use no memo"

import { useState } from "react"
import { format, subDays } from "date-fns"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { DatePicker } from "@/components/date-picker"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { ExportDialog } from "@/components/export-dialog"
import { Pagination } from "@/components/pagination"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Button } from "@/components/ui/button"
import { FunnelXIcon } from "@/components/ui/icons"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { formatDateValue, parseDateValue } from "@/lib/date-value"
import { AuditViewTabs } from "@/features/administration/audits/components/audit-view-tabs"
import { useJornadasQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { useSedeJornadasActivasQuery } from "@/features/establishment/employees/api/query/use-sede-jornadas"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"

import { exportarDocumentos } from "@/features/bitacora/api/mutations/exportar-bitacora"
import { useBitacoraSedesQuery } from "@/features/bitacora/api/query/use-bitacora-sedes-query"
import { useDocumentosEmitidosQuery } from "@/features/bitacora/api/query/use-documentos-emitidos-query"
import {
  ESTADOS_DOCUMENTO,
  TIPOS_DOCUMENTO,
  type DocumentoEmitido,
  type EstadoDocumento,
  type DocumentosFiltros,
} from "@/features/bitacora/api/types/documentos"
import { createDocumentosColumns } from "@/features/bitacora/components/columns-documentos"
import { DetalleDocumento } from "@/features/bitacora/components/detalle-documento"
import { Combo } from "@/features/bitacora/components/search-bitacora"

/** Por defecto, los documentos de los últimos 30 días (Administración del Sistema, 12.4). */
const filtrosIniciales = (): DocumentosFiltros => ({
  q: "",
  sede: "",
  jornada: "",
  tipo: "",
  estado: "",
  desde: formatDateValue(subDays(new Date(), 30)),
  hasta: formatDateValue(new Date()),
})
const TIPO_OPTIONS = TIPOS_DOCUMENTO.map((t) => ({ value: t, label: t }))
const ESTADO_OPTIONS = Object.entries(ESTADOS_DOCUMENTO).map(([value, label]) => ({ value, label }))
const RANGO_INVALIDO = "La fecha Hasta no puede ser anterior a la fecha Desde."

const fechaCorta = (v: string) => {
  const d = parseDateValue(v)
  return d ? format(d, "dd/MM/yyyy") : ""
}

/**
 * Registro de actividad · Documentos emitidos (B.8.LIS.1): cada documento con código QR (informes, constancias,
 * certificados, menciones), su estado y cuántas veces se consultó en la página de verificación. La paginación
 * es local: la vista no tiene filtros en la URL. El `NoticeProvider` lo pone el layout de Registro de actividad.
 */
export function DocumentosEmitidosPage() {
  return (
    <TablePaginationProvider>
      <DocumentosContent />
    </TablePaginationProvider>
  )
}

function DocumentosContent() {
  const { data: user } = useUser()
  const esSuperAdmin = Boolean(user?.isSuperAdmin)
  const { data: establecimientos = [] } = useEstablishmentsOptionsQuery(esSuperAdmin)
  const [establecimientoElegido, setEstablecimiento] = useState("")
  const establecimiento = establecimientoElegido || (esSuperAdmin ? String(establecimientos[0]?.id ?? "") : "")

  const [filters, setFilters] = useState(filtrosIniciales)
  const [busqueda, setBusqueda] = useState("")
  const [draft, setDraft] = useState(filtrosIniciales)
  const [abierto, setAbierto] = useState(false)
  const [expandido, setExpandido] = useState<string | null>(null)
  const paginacion = useTablePagination()

  const aplicar = (f: DocumentosFiltros) => {
    setFilters(f)
    paginacion.goToPage(0)
  }
  const rangoInvalido = Boolean(draft.desde && draft.hasta && draft.hasta < draft.desde)
  const activos = [filters.sede, filters.jornada, filters.tipo, filters.estado].filter(Boolean).length

  const { data: sedes = [] } = useBitacoraSedesQuery(establecimiento)
  const { data: jornadas = [] } = useJornadasQuery()
  const { data: jornadasSede = [] } = useSedeJornadasActivasQuery(draft.sede ? Number(draft.sede) : null)
  const jornadaOptions = jornadasSede.length
    ? jornadasSede.map((j) => ({ value: String(j.id), label: j.nombre }))
    : jornadas.map((j) => ({ value: String(j.id), label: j.name }))

  const { data, isPending, isError, error, refetch } = useDocumentosEmitidosQuery(
    { filters, establecimiento, pageIndex: paginacion.pageIndex, pageSize: paginacion.pageSize },
    !esSuperAdmin || Boolean(establecimiento),
  )
  const columns = createDocumentosColumns({
    expandido,
    onToggle: (d) => setExpandido((c) => (c === d.codigo ? null : d.codigo)),
  })
  const { table } = useDataTable({
    columns,
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? 0,
    getRowId: (row) => row.codigo,
    ...paginacion,
    columnVisibilityStorageKey: "bitacora-documentos-column-visibility",
  })

  // Estado vacío: quita los filtros no obligatorios; el Establecimiento, las fechas y la búsqueda se mantienen (12.4).
  const limpiarFiltrosOpcionales = () => {
    const next = { ...filters, sede: "", jornada: "", tipo: "", estado: "" }
    setDraft(next)
    aplicar(next)
  }

  const nombreEstablecimiento = establecimientos.find((e) => String(e.id) === establecimiento)?.name
  const sede = sedes.find((s) => String(s.id) === filters.sede)?.nombre
  const jornada = jornadas.find((j) => String(j.id) === filters.jornada)?.name
  // B.8.LIS.1: «Establecimiento: IE Central · Generados desde 01/04/2027 · hasta 10/09/2027».
  const alcance = [
    nombreEstablecimiento && `Establecimiento: ${nombreEstablecimiento}`,
    sede && `Sede: ${sede}`,
    jornada && `Jornada: ${jornada}`,
    filters.tipo && `Tipo de documento: ${filters.tipo}`,
    filters.estado && `Estado: ${ESTADOS_DOCUMENTO[filters.estado as EstadoDocumento]}`,
    `Generados desde ${fechaCorta(filters.desde)}`,
    `hasta ${fechaCorta(filters.hasta)}`,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle description={alcance}>Registro de actividad</TableScreenTitle>
        <AuditViewTabs />
        <TableScreenToolbar>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <SearchQueryBar
              id="documentos-search"
              placeholder="Buscar por estudiante (nombre o documento) o por código"
              value={busqueda}
              onValueChange={(v) => {
                setBusqueda(v)
                aplicar({ ...filters, q: v })
              }}
              onClearAll={() => {
                setBusqueda("")
                setDraft(filtrosIniciales())
                aplicar(filtrosIniciales())
                setAbierto(false)
              }}
              onClearFilters={() => {
                const next = { ...filtrosIniciales(), q: busqueda }
                setDraft(next)
                aplicar(next)
              }}
              activeFilterCount={activos + (busqueda ? 1 : 0)}
              badgeCount={activos}
              open={abierto}
              onOpenChange={(o) => {
                if (o) setDraft(filters)
                setAbierto(o)
              }}
              onApply={() => {
                if (rangoInvalido) return
                aplicar({ ...draft, q: busqueda })
                setAbierto(false)
              }}
              applyDisabled={rangoInvalido}
              size="sm"
            >
              <div className="flex flex-col gap-3 px-4">
                {esSuperAdmin && (
                  <Combo
                    id="documentos-establecimiento"
                    label="Establecimiento *"
                    options={establecimientos.map((e) => ({ value: String(e.id), label: e.name }))}
                    value={establecimiento}
                    onChange={(v) => {
                      if (!v) return
                      setEstablecimiento(v)
                      setDraft({ ...draft, sede: "", jornada: "" })
                      aplicar({ ...filters, sede: "", jornada: "" })
                    }}
                    obligatorio
                  />
                )}
                <Combo
                  id="documentos-sede"
                  label="Sede"
                  options={sedes.map((s) => ({ value: String(s.id), label: s.nombre }))}
                  value={draft.sede}
                  onChange={(v) => setDraft({ ...draft, sede: v, jornada: "" })}
                />
                <Combo
                  id="documentos-jornada"
                  label="Jornada"
                  options={jornadaOptions}
                  value={draft.jornada}
                  onChange={(v) => setDraft({ ...draft, jornada: v })}
                />
                <Combo
                  id="documentos-tipo"
                  label="Tipo de documento"
                  options={TIPO_OPTIONS}
                  value={draft.tipo}
                  onChange={(tipo) => setDraft({ ...draft, tipo })}
                />
                <Combo
                  id="documentos-estado"
                  label="Estado"
                  options={ESTADO_OPTIONS}
                  value={draft.estado}
                  onChange={(estado) => setDraft({ ...draft, estado })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field orientation="vertical" variant="outlined" className="gap-2">
                    <FieldLabel htmlFor="documentos-desde">Generados desde *</FieldLabel>
                    <DatePicker
                      id="documentos-desde"
                      size="sm"
                      value={parseDateValue(draft.desde)}
                      maxDate={new Date()}
                      onChange={(d) => d && setDraft({ ...draft, desde: formatDateValue(d) })}
                    />
                  </Field>
                  <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={rangoInvalido || undefined}>
                    <FieldLabel htmlFor="documentos-hasta">Hasta *</FieldLabel>
                    <DatePicker
                      id="documentos-hasta"
                      size="sm"
                      value={parseDateValue(draft.hasta)}
                      minDate={parseDateValue(draft.desde)}
                      maxDate={new Date()}
                      aria-invalid={rangoInvalido}
                      onChange={(d) => d && setDraft({ ...draft, hasta: formatDateValue(d) })}
                    />
                  </Field>
                </div>
                {rangoInvalido && <FieldError>{RANGO_INVALIDO}</FieldError>}
              </div>
            </SearchQueryBar>
          </div>
          <TableScreenActions>
            <ExportDialog
              label="Exportar documentos emitidos"
              description="Exporta los documentos emitidos que coinciden con la búsqueda y los filtros."
              texto="Exportar"
              disabled={!data?.rows.length}
              onExport={(formato) => exportarDocumentos(formato, { filters, establecimiento }, alcance)}
            />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          renderSubRow={(row) =>
            expandido === row.original.codigo ? (
              <DetalleDocumento
                documento={row.original as DocumentoEmitido}
                onVerCodigo={(codigo) => {
                  // Muestra el documento citado (p. ej. el que reemplaza a este) ya desplegado.
                  setBusqueda(codigo)
                  aplicar({ ...filters, q: codigo })
                  setExpandido(codigo)
                }}
              />
            ) : null
          }
          emptyMessage={
            <span className="flex flex-col items-center gap-3">
              No hay documentos emitidos que coincidan con la búsqueda y los filtros aplicados.
              <Button size="sm" variant="outline" color="neutral" onClick={limpiarFiltrosOpcionales}>
                <FunnelXIcon data-icon="inline-start" />
                Limpiar filtros
              </Button>
            </span>
          }
        />
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={paginacion.pageIndex}
          pageCount={data?.pageCount ?? 0}
          canPrev={paginacion.pageIndex > 0}
          canNext={paginacion.pageIndex < (data?.pageCount ?? 0) - 1}
          onPageChange={paginacion.goToPage}
          totalCount={data?.totalCount ?? 0}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
      </TableScreenBody>
    </TableScreen>
  )
}
