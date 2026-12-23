"use no memo"

import { useEffect, useState } from "react"
import { format } from "date-fns"
import { Link } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { DatePicker } from "@/components/date-picker"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTabs,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { optionTerm, textTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { SelectOpciones } from "@/components/select-opciones"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { formatDateValue, parseDateValue } from "@/lib/date-value"
import { cn } from "@/lib/utils"
import { comunicadosRoute } from "@/router"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useChatAccess } from "@/features/comunicaciones/chat/api/use-chat-access"
import type { EstadoComunicado } from "@/features/comunicaciones/chat/api/types"
import {
  AnularDialog,
  CancelarDialog,
  EstadoComunicadoBadge,
  type ComunicadoAccion,
} from "@/features/comunicaciones/chat/components/comunicado-panel"
import {
  useComunicadosGestionQuery,
  type ComunicadoGestion,
  type OrdenComunicados,
  type PestanaComunicados,
  type TipoFiltroComunicado,
} from "@/features/comunicaciones/comunicados/api/comunicados-gestion"
import {
  createBandejaColumns,
  createComunicadosColumns,
  MenuAccionesComunicado,
  type DialogoComunicado,
} from "@/features/comunicaciones/comunicados/components/table/columns-comunicados"
import { tiposAbreviados } from "@/features/comunicaciones/comunicados/lib/tipos-destinatario"

const ESTADOS: { valor: EstadoComunicado; etiqueta: string }[] = [
  { valor: "PUBLICADO", etiqueta: "Publicado" },
  { valor: "PROGRAMADO", etiqueta: "Programado" },
  { valor: "VENCIDO", etiqueta: "Vencido" },
  { valor: "CANCELADO", etiqueta: "Cancelado" },
  { valor: "ANULADO", etiqueta: "Anulado" },
]

const TIPOS_FILTRO: { valor: TipoFiltroComunicado; etiqueta: string }[] = [
  { valor: "ESTUDIANTES", etiqueta: "Estudiantes" },
  { valor: "ACUDIENTES", etiqueta: "Acudientes" },
  { valor: "FUNCIONARIOS", etiqueta: "Funcionarios" },
]

const fecha = (iso: string) => format(new Date(iso), "dd/MM")

/**
 * "Comunicados institucionales" (Guía M.1.LIS.1 y M.1.REC.1). Publicados es la gestión de quien
 * publica (con el permiso COMUNICADOS): búsqueda por título, estado, fecha desde y el menú ⁞ (Ver
 * detalle, Modificar solo el autor, Cancelar los programados y Anular los publicados). Recibidos y
 * Anteriores (los vencidos) son la bandeja de cualquier funcionario: el punto marca los no leídos y
 * abrir uno lo marca leído; nunca se ve la lista de destinatarios.
 */
export function ComunicadosPage() {
  return (
    <NoticeProvider>
      <ComunicadosContent />
    </NoticeProvider>
  )
}

function ComunicadosContent() {
  const search = comunicadosRoute.useSearch()
  const navigate = comunicadosRoute.useNavigate()
  const permiso = useMenuPermission("COMUNICADOS")
  const publica = permiso.puedeCrear
  // W.16.EST.1: el estudiante no ve a qué tipos de destinatario se envió.
  const { esEstudiante } = useChatAccess()
  const pestana: PestanaComunicados = search.pestana ?? (publica ? "PUBLICADOS" : "RECIBIDOS")
  const gestion = pestana === "PUBLICADOS"

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            publica && (
              <Button
                size="sm"
                render={<Link to={paths.app.comunicacionesComunicadoNuevo.getHref()} />}
                nativeButton={false}
              >
                <ControlPointIcon data-icon="inline-start" aria-hidden />
                Nuevo comunicado
              </Button>
            )
          }
        >
          Comunicados institucionales
        </TableScreenTitle>
        <TableScreenTabs className="pt-2">
          <Tabs
            value={pestana}
            onValueChange={(v) =>
              void navigate({
                search: { pestana: v as PestanaComunicados, page: 0, pageSize: search.pageSize },
              })
            }
          >
            <TabsList>
              {publica && <TabsTrigger value="PUBLICADOS">Publicados</TabsTrigger>}
              <TabsTrigger value="RECIBIDOS">Recibidos</TabsTrigger>
              <TabsTrigger value="ANTERIORES">Anteriores</TabsTrigger>
            </TabsList>
          </Tabs>
        </TableScreenTabs>
        <TableScreenToolbar>
          {/* Recibidos y Anteriores filtran igual, sin Estado: cada pestaña ya fija el suyo. */}
          <FiltrosComunicados conEstado={gestion} conTipo={!esEstudiante} />
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        {gestion ? <TablaPublicados /> : <Bandeja pestana={pestana} conTipos={!esEstudiante} />}
      </TableScreenBody>
    </TableScreen>
  )
}

/** `desde:(06/08/2026)` en el buscador; en la URL va `2026-08-06`. */
const fechaVisible = (iso: string) => iso.split("-").reverse().join("/")
function fechaEscrita(texto: string): string | undefined {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim())
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : undefined
}

type FiltrosTexto = { q: string; estado: string; desde: string; emisor: string; tipo: string }

/**
 * Buscador de las tres pestañas (M.1.LIS.1): "Buscar por título" con el embudo que abre los filtros
 * avanzados (Estado solo en Publicados; Desde, Emisor y Tipo de destinatario en todas). Los aplicados
 * se escriben dentro del buscador (`estado:(Publicado) destinatario:(Acudientes)`). Todo vive en la URL.
 */
function FiltrosComunicados({ conEstado, conTipo }: { conEstado: boolean; conTipo: boolean }) {
  const search = comunicadosRoute.useSearch()
  const navigate = comunicadosRoute.useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [estado, setEstado] = useState<EstadoComunicado | "">(search.estado ?? "")
  const [desde, setDesde] = useState(search.desde ?? "")
  const [emisor, setEmisor] = useState(search.emisor ?? "")
  const [tipo, setTipo] = useState<TipoFiltroComunicado | "">(search.tipo ?? "")

  // Al abrir, el panel arranca con los filtros vigentes.
  useEffect(() => {
    if (!abierto) return
    setEstado(search.estado ?? "")
    setDesde(search.desde ?? "")
    setEmisor(search.emisor ?? "")
    setTipo(search.tipo ?? "")
  }, [abierto, search.estado, search.desde, search.emisor, search.tipo])

  const cambiar = (cambios: Partial<typeof search>) =>
    void navigate({ search: (prev) => ({ ...prev, ...cambios, page: 0 }), replace: true })

  const aplicar = (f: Omit<FiltrosTexto, "q">) =>
    cambiar({
      estado: conEstado ? (f.estado as EstadoComunicado) || undefined : undefined,
      desde: f.desde || undefined,
      emisor: f.emisor.trim() || undefined,
      tipo: conTipo ? (f.tipo as TipoFiltroComunicado) || undefined : undefined,
    })

  const syntax: QuerySyntax<FiltrosTexto> = {
    empty: { q: "", estado: "", desde: "", emisor: "", tipo: "" },
    freeText: { key: "texto", field: "q" },
    terms: [
      ...(conEstado ? [optionTerm<FiltrosTexto>("estado", "estado", ESTADOS.map((x) => ({ value: x.valor, label: x.etiqueta })))] : []),
      textTerm("desde", "desde", { format: fechaVisible, parse: fechaEscrita }),
      textTerm("emisor", "emisor"),
      ...(conTipo ? [optionTerm<FiltrosTexto>("destinatario", "tipo", TIPOS_FILTRO.map((x) => ({ value: x.valor, label: x.etiqueta })))] : []),
    ],
  }
  const aplicados = {
    estado: conEstado ? (search.estado ?? "") : "",
    desde: search.desde ?? "",
    emisor: search.emisor ?? "",
    tipo: conTipo ? (search.tipo ?? "") : "",
  }
  const { search: texto, setSearch: setTexto } = useQuerySearch({
    syntax,
    filters: { q: search.q ?? "", ...aplicados },
    applyFilters: ({ q, ...resto }) => {
      cambiar({ q: q || undefined })
      aplicar(resto)
    },
  })
  const activos = Object.values(aplicados).filter(Boolean).length

  const limpiar = () =>
    cambiar({
      q: undefined,
      estado: undefined,
      desde: undefined,
      emisor: undefined,
      tipo: undefined,
    })

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <SearchQueryBar
        id="comunicados-q"
        label="Buscar por título"
        placeholder="Buscar por título"
        value={texto}
        onValueChange={setTexto}
        onClearAll={() => {
          setTexto("")
          limpiar()
          setAbierto(false)
        }}
        onClearFilters={() => {
          setEstado("")
          setDesde("")
          setEmisor("")
          setTipo("")
          aplicar({ estado: "", desde: "", emisor: "", tipo: "" })
        }}
        activeFilterCount={activos + (search.q ? 1 : 0)}
        badgeCount={activos}
        open={abierto}
        onOpenChange={setAbierto}
        onApply={() => {
          aplicar({ estado, desde, emisor, tipo })
          setAbierto(false)
        }}
        size="sm"
      >
        <div className="flex flex-col gap-3 px-4">
          {conEstado && (
            <Field variant="outlined">
              <FieldLabel htmlFor="comunicados-estado">Estado</FieldLabel>
              <SelectOpciones
                id="comunicados-estado"
                value={estado}
                onValueChange={(x) => setEstado(x as EstadoComunicado | "")}
                opciones={[
                  { value: "", label: "Todos" },
                  ...ESTADOS.map((x) => ({ value: x.valor, label: x.etiqueta })),
                ]}
              />
            </Field>
          )}
          <Field variant="outlined">
            <FieldLabel htmlFor="comunicados-desde">Desde</FieldLabel>
            <DatePicker
              id="comunicados-desde"
              value={parseDateValue(desde)}
              onChange={(d) => setDesde(formatDateValue(d))}
            />
          </Field>
          <Field variant="outlined">
            <FieldLabel htmlFor="comunicados-emisor">Emisor</FieldLabel>
            <Input
              id="comunicados-emisor"
              maxLength={100}
              placeholder="Nombre de quien publicó"
              value={emisor}
              onChange={(e) => setEmisor(e.target.value)}
            />
          </Field>
          {conTipo && (
          <Field variant="outlined">
            <FieldLabel htmlFor="comunicados-tipo">Tipo de destinatario</FieldLabel>
            <SelectOpciones
              id="comunicados-tipo"
              value={tipo}
              onValueChange={(x) => setTipo(x as TipoFiltroComunicado | "")}
              opciones={[
                { value: "", label: "Todos" },
                ...TIPOS_FILTRO.map((x) => ({ value: x.valor, label: x.etiqueta })),
              ]}
            />
          </Field>
          )}
        </div>
      </SearchQueryBar>
    </div>
  )
}

function useLista(pestana: PestanaComunicados) {
  const search = comunicadosRoute.useSearch()
  return useComunicadosGestionQuery({
    pestana,
    q: search.q,
    estado: pestana === "PUBLICADOS" ? search.estado : undefined,
    desde: search.desde,
    emisor: search.emisor,
    tipo: search.tipo,
    sortBy: search.sortBy as OrdenComunicados | undefined,
    sortDir: search.sortDir,
    page: search.page,
    pageSize: search.pageSize,
  })
}

/** Cargando, error o vacío; null cuando hay filas que mostrar. */
function estadoLista({ lista, vacio }: { lista: ReturnType<typeof useLista>; vacio: string }) {
  if (lista.isPending) return <Spinner className="m-6" />
  if (lista.isError) {
    return (
      <p className="text-sm text-muted-foreground">
        {getErrorMessage(lista.error)}{" "}
        <button
          type="button"
          onClick={() => void lista.refetch()}
          className="font-medium text-primary underline"
        >
          Reintentar
        </button>
      </p>
    )
  }
  if ((lista.data?.items.length ?? 0) === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{vacio}</p>
  }
  return null
}

const accion = (c: ComunicadoGestion): ComunicadoAccion => ({
  conversacionId: c.id,
  titulo: c.titulo,
  publicarEn: c.publicarEn,
})

/**
 * Publicados: la gestión del emisor (M.1.LIS.1), con el menú ⁞ de M.1.LIS.2 y M.1.LIS.3. Orden y
 * paginación en la URL (`sortBy`/`sortDir`/`page`/`pageSize`), resueltos por comms-service.
 */
function TablaPublicados() {
  const lista = useLista("PUBLICADOS")
  const paginacion = useTablePagination()
  const [dialogo, setDialogo] = useState<DialogoComunicado | null>(null)
  const filas = lista.data?.items ?? []
  const pageCount = lista.data?.pageCount ?? 0
  const totalCount = lista.data?.totalCount ?? 0

  const { table } = useDataTable({
    columns: createComunicadosColumns({ onDialogo: setDialogo }),
    data: filas,
    pageCount,
    getRowId: (c) => String(c.id),
    ...paginacion,
    columnVisibilityStorageKey: "comunicados-publicados-column-visibility",
  })

  return (
    <>
      {/* Móvil: tarjetas, para no desbordar con todas las columnas. */}
      <div className="md:hidden">
        {estadoLista({ lista, vacio: "No hay comunicados para mostrar." }) ?? (
          <ul className="flex flex-col gap-2">
            {filas.map((c) => (
              <li key={c.id} className="rounded-lg border p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 font-medium break-words">{c.titulo}</span>
                  <MenuAccionesComunicado c={c} onDialogo={setDialogo} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {fecha(c.publicarEn)} · {c.publicadoPor}
                    {c.establecimiento ? ` · ${c.establecimiento}` : ""} · {tiposAbreviados(c.tipos)} ·{" "}
                  {c.destinatarios ?? 0} destinatarios
                </p>
                <div className="mt-1">
                  <EstadoComunicadoBadge estado={c.estado} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="hidden md:block">
        <DataTable
          table={table}
          isPending={lista.isPending}
          isError={lista.isError}
          onRetry={() => void lista.refetch()}
          errorMessage={lista.error ? getErrorMessage(lista.error) : undefined}
          emptyMessage="No hay comunicados para mostrar."
          growColumnId="titulo"
        />
      </div>
      <Pagination
        viewOptions={<DataTableViewOptions table={table} />}
        pageIndex={paginacion.pageIndex}
        pageCount={Math.max(pageCount, 1)}
        canPrev={paginacion.pageIndex > 0}
        canNext={paginacion.pageIndex + 1 < pageCount}
        onPageChange={paginacion.goToPage}
        totalCount={totalCount}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
      />

      {dialogo?.tipo === "anular" && (
        <AnularDialog comunicado={accion(dialogo.c)} onClose={() => setDialogo(null)} />
      )}
      {dialogo?.tipo === "cancelar" && (
        <CancelarDialog comunicado={accion(dialogo.c)} onClose={() => setDialogo(null)} />
      )}
    </>
  )
}

/**
 * Recibidos y Anteriores (M.1.REC.1): misma tabla que Publicados (orden, columnas visibles y
 * paginación en la URL) con el punto de no leído junto al título; "Ver detalle" abre el comunicado y
 * lo marca leído. En móvil, tarjetas como Publicados.
 */
function Bandeja({ pestana, conTipos }: { pestana: PestanaComunicados; conTipos: boolean }) {
  const lista = useLista(pestana)
  const paginacion = useTablePagination()
  const filas = lista.data?.items ?? []
  const pageCount = lista.data?.pageCount ?? 0
  const totalCount = lista.data?.totalCount ?? 0
  const vacio =
    pestana === "RECIBIDOS" ? "No tienes comunicados recibidos." : "No hay comunicados anteriores."

  const { table } = useDataTable({
    columns: createBandejaColumns({ conTipos }),
    data: filas,
    pageCount,
    getRowId: (c) => String(c.id),
    ...paginacion,
    columnVisibilityStorageKey: "comunicados-bandeja-column-visibility",
  })

  return (
    <>
      <div className="md:hidden">
        {estadoLista({ lista, vacio }) ?? (
          <ul className="flex flex-col gap-2" aria-label="Comunicados">
            {filas.map((c) => (
              <li key={c.id}>
                <Link
                  to={paths.app.comunicacionesComunicadoDetalle.getHref(c.id)}
                  className="block rounded-lg border p-3 text-sm hover:bg-muted"
                >
                  <span className="flex items-start gap-2">
                    <span
                      aria-label={c.leido ? undefined : "No leído"}
                      role={c.leido ? undefined : "img"}
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        !c.leido && "bg-primary",
                      )}
                    />
                    <span className={cn("min-w-0 break-words", !c.leido && "font-semibold")}>
                      {c.titulo}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {fecha(c.publicarEn)} · {c.publicadoPor}
                    {conTipos && ` · ${tiposAbreviados(c.tipos)}`}
                  </span>
                  <span className="mt-1 block">
                    <EstadoComunicadoBadge estado={c.estado} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="hidden md:block">
        <DataTable
          table={table}
          isPending={lista.isPending}
          isError={lista.isError}
          onRetry={() => void lista.refetch()}
          errorMessage={lista.error ? getErrorMessage(lista.error) : undefined}
          emptyMessage={vacio}
          growColumnId="titulo"
        />
      </div>
      <Pagination
        viewOptions={<DataTableViewOptions table={table} />}
        pageIndex={paginacion.pageIndex}
        pageCount={Math.max(pageCount, 1)}
        canPrev={paginacion.pageIndex > 0}
        canNext={paginacion.pageIndex + 1 < pageCount}
        onPageChange={paginacion.goToPage}
        totalCount={totalCount}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
      />
    </>
  )
}
