"use no memo"

import { avisar } from "@/lib/avisar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { format } from "date-fns"

import { paths } from "@/config/paths"
import {
  AdmitirDialog,
  AnularInscripcionDialog,
  NoAdmitirDialog,
} from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-acciones-inscripcion"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { CheckCircleIcon, XCircleIcon, XIcon, ControlPointIcon } from "@/components/ui/icons"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaInscritosRoute } from "@/router"
import {
  AmpliarInscripcionDialog,
  ElegirOpcionDialog,
  type InscripcionObjetivo,
} from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-ampliar-elegir"

import {
  formatGrupoAdmision,
  useGrupoAdmisionQuery,
  useCuposGradoQuery,
  useInscripcionesQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import {
  ESTADOS_OPCION_POR_DEFECTO,
  type EstadoOpcion,
  type OpcionInscripcion,
} from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"
import { useListaFiltroQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import {
  DESEMPATE_LABEL,
} from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"
import { GenerarListaSorteoDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-generar-lista-sorteo"
import { CampoLectura } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import {
  admisible as decidible,
  createInscripcionesColumns,
} from "@/features/coverage/inscripcion-reservas/components/table/columns-inscripciones"
import { useOperaInscripcion } from "@/features/coverage/inscripcion-reservas/hooks/use-opera-inscripcion"

const TODAS = "__todas__"

function SelectSimple({
  id,
  label,
  required,
  value,
  options,
  onChange,
  disabled,
}: {
  id: string
  label: string
  required?: boolean
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const items = Object.fromEntries(options.map((o) => [o.value, o.label]))
  return (
    <Field variant="outlined" className="gap-1.5">
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span className="text-red">*</span>}
      </FieldLabel>
      <Select items={items} value={value} onValueChange={(v) => v != null && onChange(v)} disabled={disabled}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={disabled ? "—" : "Seleccionar"} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

const fechaCorta = (iso: string) => iso.split("-").reverse().join("/")

/** Pestaña "Inscripciones" (Cobertura Educativa, Sección 3.3). */
// Solo Pendientes y En lista de espera se deciden: sin ninguna, el lote no abre el diálogo.
const sinDecidibles = (accion: string) =>
  avisar(`Ninguna de las opciones seleccionadas se puede ${accion}: ya están decididas.`, { variant: "info" })

export function InscripcionesTable({ encabezado }: { encabezado: ReactNode }) {
  const search = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const pagination = useTablePagination()
  const { opera } = useOperaInscripcion()
  const { data: grupo, grupos, isPending: gruposPending } = useGrupoAdmisionQuery(search.inscGrupo)

  // El grado es obligatorio: sin uno en la URL se toma el primero del grupo.
  const grado = search.inscGrado ?? grupo?.grados[0] ?? ""
  const estados = search.inscEstados ?? ESTADOS_OPCION_POR_DEFECTO
  // Estado de la opción: lista ESTADO_OPCION_INSCRIPCION (el valor es el código que filtra el back).
  const { data: estadosOpcion = [] } = useListaFiltroQuery("ESTADO_OPCION_INSCRIPCION", "codigo")

  const { data, isPending, isError, error, refetch } = useInscripcionesQuery(grupo, {
    filters: { grado, jornada: search.inscJornada, q: search.inscQ, estados },
    pageIndex: pagination.pageIndex,
    pageSize: pagination.pageSize,
  })

  const { data: cuposGrado } = useCuposGradoQuery(grupo, grado, search.inscJornada)
  const cupos = cuposGrado ?? data?.cuposDisponibles ?? null

  const setSearch = (patch: Partial<typeof search>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch, page: 0 }), replace: true })

  // Búsqueda con debounce, igual que en Reservas de cupo.
  const [texto, setTexto] = useState(search.inscQ ?? "")
  useEffect(() => {
    if (texto === (search.inscQ ?? "")) return
    const t = setTimeout(() => setSearch({ inscQ: texto || undefined }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setSearch cambia en cada render
  }, [texto, search.inscQ])

  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const [estadosDraft, setEstadosDraft] = useState<EstadoOpcion[]>(estados)
  const estadosCambiados =
    estados.length !== ESTADOS_OPCION_POR_DEFECTO.length ||
    !ESTADOS_OPCION_POR_DEFECTO.every((e) => estados.includes(e))

  const sorteoEjecutado = grupo?.sorteoEjecutado ?? false
  const fechaSorteo = grupo ? fechaCorta(grupo.fechaCierre) : ""
  // Igual que el back (Regla 28): cierre cumplido y, si desempata por sorteo, sorteo hecho.
  const admisionAbierta =
    !!grupo?.fechaCierre &&
    grupo.fechaCierre <= format(new Date(), "yyyy-MM-dd") &&
    (grupo.desempate !== "SORTEO" || sorteoEjecutado)
  const sinOrden = grupo?.desempate === "SORTEO" && !sorteoEjecutado
  // Ampliar se cierra con la fecha de cierre aunque no haya sorteo (desempate por orden).
  const inscripcionCerrada =
    sorteoEjecutado || (!!grupo?.fechaCierre && grupo.fechaCierre <= format(new Date(), "yyyy-MM-dd"))

  // Un modal a la vez: por fila o desde la selección.
  const [porAdmitir, setPorAdmitir] = useState<OpcionInscripcion[]>([])
  const [porNoAdmitir, setPorNoAdmitir] = useState<OpcionInscripcion[]>([])
  const [porAnular, setPorAnular] = useState<{ id: string; numeroInscripcion: string } | null>(null)
  const [desdeSeleccion, setDesdeSeleccion] = useState(false)
  const [porAmpliar, setPorAmpliar] = useState<InscripcionObjetivo | null>(null)
  const [porElegir, setPorElegir] = useState<InscripcionObjetivo | null>(null)

  // Memo: sin él la tabla se rehace con cada tecla del buscador (setters y navigate son estables).
  const columns = useMemo(
    () =>
      createInscripcionesColumns({
        opera,
        inscripcionCerrada,
        admisionAbierta,
        sinOrden,
        fechaSorteo,
        onAction: (accion, o) => {
          setDesdeSeleccion(false)
          switch (accion) {
            case "VER_DETALLE":
              return navigate({ to: paths.app.coberturaInscripcionDetalle.getHref(o.inscripcionId) })
            case "EDITAR":
              return navigate({ to: paths.app.coberturaInscripcionEditar.getHref(o.inscripcionId) })
            case "ADMITIR":
              return setPorAdmitir([o])
            case "NO_ADMITIR":
              return setPorNoAdmitir([o])
            case "ANULAR":
              return setPorAnular({ id: o.inscripcionId, numeroInscripcion: o.numeroInscripcion })
            case "AMPLIAR":
              return setPorAmpliar({ inscripcionId: o.inscripcionId, aspirante: o.aspirante, grado })
            case "ELEGIR_OPCION":
              return setPorElegir({ inscripcionId: o.inscripcionId, aspirante: o.aspirante, grado })
          }
        },
      }),
    [opera, inscripcionCerrada, admisionAbierta, sinOrden, fechaSorteo, grado, navigate],
  )

  const { table, selectedIds, selectedRows, hasSelection, resetSelection } = useDataTable({
    columns,
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    getRowId: (row) => row.id,
    ...pagination,
    columnVisibilityStorageKey: "inscripciones-table-column-visibility",
  })

  const jornadaLabel = search.inscJornada ?? "todas las jornadas"
  // Sin grupo de admisión la lista nunca se pide: se avisa en vez de dejar el esqueleto.
  const emptyMessage = !grupo
    ? "Aún no hay grupos de admisión. Se crean solos al habilitar Inscripciones en un período académico."
    : `No hay opciones por admitir en ${grado} · ${jornadaLabel}. Cuando se liberen cupos, las opciones en lista de espera se pueden admitir aquí.`

  return (
    <TableScreen>
      <TableScreenHeader>
        {encabezado}

        <div className="grid gap-3 px-(--screen-spacing) pt-4">
          {grupo && (
            <Badge
              variant="soft"
              // Verde con cupo, rojo sin cupo; gris mientras carga.
              color={cupos == null ? "neutral" : cupos > 0 ? "success" : "destructive"}
              className="text-xs font-medium tracking-normal"
            >
              Cupos disponibles: {cupos ?? (data ? "—" : "…")}
            </Badge>
          )}
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
            {grupos.length > 1 ? (
              <SelectSimple
                id="grupo-admision"
                label="Grupo de admisión"
                value={grupo?.id ?? ""}
                options={grupos.map((g) => ({ value: g.id, label: formatGrupoAdmision(g) }))}
                onChange={(v) => {
                  resetSelection()
                  // Otro grupo trae otros grados: se vuelve al primero.
                  setSearch({ inscGrupo: v, inscGrado: undefined, inscJornada: undefined })
                }}
              />
            ) : (
              <CampoLectura
                id="grupo-admision"
                label="Grupo de admisión"
                value={grupo ? formatGrupoAdmision(grupo) : ""}
              />
            )}
            <SelectSimple
              id="insc-grado"
              label="Grado"
              required
              value={grado}
              disabled={!grupo}
              options={(grupo?.grados ?? []).map((g) => ({ value: g, label: g }))}
              onChange={(v) => {
                resetSelection()
                setSearch({ inscGrado: v })
              }}
            />
            <SelectSimple
              id="insc-jornada"
              label="Jornada"
              // Sin grupo no hay jornadas: vacío como Grado, no "Todas".
              value={grupo ? (search.inscJornada ?? TODAS) : ""}
              disabled={!grupo}
              options={[
                { value: TODAS, label: "Todas" },
                ...(grupo?.jornadas ?? []).map((j) => ({ value: j, label: j })),
              ]}
              onChange={(v) => {
                resetSelection()
                setSearch({ inscJornada: v === TODAS ? undefined : v })
              }}
            />
            {grupo?.desempate === "SORTEO" && (
              <GenerarListaSorteoDialog
                grupoId={grupo.id}
                grupoNombre={formatGrupoAdmision(grupo)}
                sorteoEjecutado={sorteoEjecutado}
                grado={grado}
                jornada={search.inscJornada}
                disabled={!sorteoEjecutado && grupo.fechaCierre > format(new Date(), "yyyy-MM-dd")}
                motivoDeshabilitado={`El sorteo se puede hacer desde el ${fechaSorteo}.`}
              />
            )}
          </div>
          {grupo && (
            <p className="text-sm text-muted-foreground">
              Orden de admisión: primero por prioridad y luego por{" "}
              {DESEMPATE_LABEL[grupo.desempate]}.
              {sinOrden && fechaSorteo
                ? ` El sorteo se ejecuta el ${fechaSorteo}; desde ese momento se habilita Admitir.`
                : null}
            </p>
          )}
        </div>

        <TableScreenToolbar>
          <SearchQueryBar
            id="inscripciones-search"
            placeholder="Buscar por número de inscripción, nombre o documento"
            value={texto}
            onValueChange={setTexto}
            onClearAll={() => {
              setTexto("")
              setSearch({ inscQ: undefined, inscEstados: undefined })
              setFiltrosAbiertos(false)
            }}
            onClearFilters={() => setEstadosDraft(ESTADOS_OPCION_POR_DEFECTO)}
            activeFilterCount={(search.inscQ ? 1 : 0) + (estadosCambiados ? 1 : 0)}
            badgeCount={estadosCambiados ? 1 : 0}
            open={filtrosAbiertos}
            onOpenChange={(open) => {
              if (open) setEstadosDraft(estados)
              setFiltrosAbiertos(open)
            }}
            onApply={() => {
              setSearch({ inscEstados: estadosDraft.length ? estadosDraft : undefined })
              setFiltrosAbiertos(false)
            }}
          >
            <MarcoOpciones
              id="inscripciones-filtro-estado"
              label="Estado de la opción"
              className="px-4"
              contentClassName="flex-col items-start gap-y-3"
            >
              {estadosOpcion.map(([valor, nombre]) => {
                const e = valor as EstadoOpcion
                return (
                <label key={e} className="flex items-center gap-2.5 text-sm">
                  <Checkbox
                    checked={estadosDraft.includes(e)}
                    onCheckedChange={(v) =>
                      setEstadosDraft(
                        v ? [...estadosDraft, e] : estadosDraft.filter((x) => x !== e),
                      )
                    }
                  />
                  {nombre}
                </label>
                )
              })}
            </MarcoOpciones>
          </SearchQueryBar>

          <TableScreenActions>
            {hasSelection ? (
              <>
                <span className="text-sm text-muted-foreground">
                  {selectedIds.length} seleccionadas
                </span>
                <Button variant="outline" color="neutral" onClick={resetSelection}>
                  <XIcon data-icon="inline-start" />
                  Quitar selección
                </Button>
                <Button
                  variant="outline"
                  color="destructive"
                  onClick={() => {
                    const filas = selectedRows.filter(decidible)
                    if (!filas.length) return sinDecidibles("no admitir")
                    setDesdeSeleccion(true)
                    setPorNoAdmitir(filas)
                  }}
                >
                  <XCircleIcon data-icon="inline-start" />
                  No admitir
                </Button>
                <Button
                  disabled={!admisionAbierta}
                  onClick={() => {
                    const filas = selectedRows.filter(decidible)
                    if (!filas.length) return sinDecidibles("admitir")
                    setDesdeSeleccion(true)
                    setPorAdmitir(filas)
                  }}
                >
                  <CheckCircleIcon data-icon="inline-start" />
                  Admitir seleccionadas
                </Button>
              </>
            ) : opera ? (
              <>
                {/* Sin grupo no hay grados que elegir: el formulario no se podría guardar. El span
                    recibe el hover porque un botón deshabilitado no dispara eventos. */}
                <Tooltip>
                  <TooltipTrigger render={<span className="inline-flex" />}>
                    <Button
                      disabled={!grupo}
                      onClick={() => navigate({ to: paths.app.coberturaInscripcionNueva.getHref() })}
                    >
                      <ControlPointIcon data-icon="inline-start" />
                      Nueva inscripción
                    </Button>
                  </TooltipTrigger>
                  {!grupo && (
                    <TooltipContent>
                      Aún no hay grupos de admisión. Se crean solos al habilitar Inscripciones en un período académico.
                    </TooltipContent>
                  )}
                </Tooltip>
              </>
            ) : null}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          isPending={gruposPending || (!!grupo && !!grado && isPending)}
          isError={isError}
          onRetry={refetch}
          emptyMessage={emptyMessage}
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        {data && (
          <Pagination
            viewOptions={<DataTableViewOptions table={table} />}
            pageIndex={pagination.pageIndex}
            pageCount={data.pageCount}
            canPrev={pagination.pageIndex > 0}
            canNext={pagination.pageIndex < data.pageCount - 1}
            onPageChange={pagination.goToPage}
            totalCount={data.totalCount}
            pageSize={pagination.pageSize}
            onPageSizeChange={pagination.setPageSize}
          />
        )}
      </TableScreenBody>

      <AdmitirDialog
        opciones={porAdmitir}
        cupos={cupos ?? 0}
        onOpenChange={(o) => !o && setPorAdmitir([])}
        onDone={desdeSeleccion ? resetSelection : undefined}
      />
      <NoAdmitirDialog
        opciones={porNoAdmitir}
        onOpenChange={(o) => !o && setPorNoAdmitir([])}
        onDone={desdeSeleccion ? resetSelection : undefined}
      />
      <AnularInscripcionDialog
        inscripcion={porAnular}
        onOpenChange={(o) => !o && setPorAnular(null)}
      />
      <AmpliarInscripcionDialog
        objetivo={porAmpliar}
        onOpenChange={(o) => !o && setPorAmpliar(null)}
      />
      <ElegirOpcionDialog objetivo={porElegir} onOpenChange={(o) => !o && setPorElegir(null)} />
    </TableScreen>
  )
}
