import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { ExportDialog } from "@/components/export-dialog"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { FunnelXIcon, LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { paths } from "@/config/paths"
import { useIsMobile } from "@/hooks/use-mobile"
import { getErrorMessage } from "@/lib/api-client"
import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { exportarDesglose, membreteDesglose } from "@/features/inicio/api/mutations/exportar-desglose"
import { useDesgloseQuery, useOpcionesDesgloseQuery } from "@/features/inicio/api/query/use-desglose-query"
import type { AgrupacionDesglose, MostrarDesglose, ParametrosDesglose } from "@/features/inicio/api/types/inicio"
import { BotonFiltros } from "@/features/inicio/components/boton-filtros"
import { FiltroMultiple } from "@/features/inicio/components/desglose/filtro-multiple"
import { TablaDesglose } from "@/features/inicio/components/desglose/tabla-desglose"
import { useBusquedaDiferida } from "@/features/inicio/hooks/use-busqueda-diferida"
import { desgloseRoute, estudiantesDesgloseRoute } from "@/router"

// El back puede mandar la fecha sola, con hora, «HOY» (medido a la fecha de hoy) o null.
const fechaCorte = (iso: string | null) => {
  if (iso === "HOY") return "A la fecha de hoy"
  const fecha = iso ? new Date(`${iso.slice(0, 10)}T00:00:00`) : null
  if (!fecha || Number.isNaN(fecha.getTime())) return ""
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" }).format(fecha)
}

/** Corte o Ciclo: solo lectura, con candado (CLAUDE.md §13). */
function CampoBloqueado({ id, etiqueta, valor, className }: { id: string; etiqueta: string; valor: string; className: string }) {
  return (
    <Field variant="outlined" data-disabled className={className}>
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} value={valor} title={valor} disabled readOnly className="pr-9" />
        <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
    </Field>
  )
}

/**
 * Desglose de un indicador del Inicio (H.1.IND.*; Guía, Sección 24). Vista aparte, no modal: título
 * «Inicio › Desglose: …» con el regreso en la miga, Exportar, los filtros de selección múltiple y Agrupar por (y
 * Mostrar en los indicadores con excluidos), el Corte de solo lectura y la tabla con su fila Total. Solo cifras
 * agregadas (Regla 1).
 */
export function DesglosePage() {
  return (
    <NoticeProvider>
      <DesgloseContent />
    </NoticeProvider>
  )
}

function DesgloseContent() {
  const { codigo } = desgloseRoute.useParams()
  const search = desgloseRoute.useSearch()
  const navigate = desgloseRoute.useNavigate()
  const irA = useNavigate()
  const opciones = useOpcionesDesgloseQuery(codigo)
  const agrupaciones = useCatalogo("AGRUPACION_DESGLOSE")
  const mostrarOpciones = useCatalogo("MOSTRAR_DESGLOSE")

  const o = opciones.data
  const params: ParametrosDesglose = {
    filtros: search.filtros ?? {},
    agruparPor: search.agrupar ?? o?.agruparInicial ?? null,
    mostrar: search.mostrar ?? "RESULTADO",
    texto: o?.buscar ? (search.q ?? "") : undefined,
    ciclo: o?.ciclos ? (search.ciclo ?? o.ciclos[0].id) : undefined,
    page: search.page,
    pageSize: search.pageSize,
  }
  const desglose = useDesgloseQuery(codigo, params, { enabled: o != null })
  const { texto, buscar } = useBusquedaDiferida(search.q ?? "", (q) =>
    navigate({ search: (prev) => ({ ...prev, q: q || undefined, page: 0 }), replace: true }),
  )
  const hayFiltros = Object.values(params.filtros).some((v) => v.length > 0)
  const filtrosAplicados = Object.values(params.filtros).filter((v) => v.length > 0).length
  // En celular los filtros van plegados tras «Filtros (n)»; Agrupar por, Corte y Exportar quedan a la vista.
  const movil = useIsMobile()
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const conFiltros = Boolean(o && o.filtros.length > 0)

  const actualizar = (
    cambio: Partial<{ agrupar: AgrupacionDesglose; mostrar: MostrarDesglose; filtros: Record<string, number[]>; ciclo: number }>,
  ) =>
    navigate({ search: (prev) => ({ ...prev, ...cambio, page: 0 }), replace: true })
  const setFiltro = (id: string, valor: number[]) => {
    const filtros = { ...params.filtros, [id]: valor }
    if (valor.length === 0) delete filtros[id]
    actualizar({ filtros })
  }
  const nombreAgrupacion = (v: string) => agrupaciones.find((a) => a.codigo === v)?.label ?? v
  const titulo = o ? `Desglose: ${o.titulo}${params.mostrar === "EXCLUIDOS" ? " › Excluidos" : ""}` : "Desglose"

  const botonLimpiar = hayFiltros && (
    <Button variant="outline" color="neutral" className="shrink-0 whitespace-nowrap" onClick={() => actualizar({ filtros: {} })}>
      <FunnelXIcon data-icon="inline-start" />
      Limpiar filtros
    </Button>
  )
  const botonExportar = (
    <ExportDialog
      texto="Exportar"
      label="Exportar"
      description="La tabla con la agrupación y los filtros elegidos."
      disabled={!desglose.data || desglose.data.filas.length === 0}
      onExport={(format) =>
        exportarDesglose(format, codigo, params, desglose.data?.columnas ?? [], o && membreteDesglose(o, params, nombreAgrupacion))
      }
    />
  )
  // En escritorio, filtros y controles en columnas iguales: la fila de abajo se alinea con la de arriba.
  const columnas = Math.max(o?.filtros.length ?? 0, 4)
  // Si filtros, controles y Exportar caben en una línea (p. ej. H.1.IND.14), van juntos, como el prototipo.
  const controles =
    Number(Boolean(o?.agruparPor.length)) + Number(Boolean(o?.mostrar)) + Number(Boolean(o?.corte)) + Number(Boolean(o?.ciclo || o?.ciclos))
  const unaLinea = (o?.filtros.length ?? 0) + controles + 1 <= columnas
  const anchoControl = movil ? "w-[calc(50%-0.5rem)]" : "w-full"
  // H.1.IND.31 elige el ciclo; H.1.IND.30 y 32 lo muestran fijo, con candado.
  const campoCiclo = o?.ciclos ? (
    <Field variant="outlined" className={anchoControl}>
      <FieldLabel htmlFor="desglose-ciclo">Ciclo</FieldLabel>
      <Select
        items={Object.fromEntries(o.ciclos.map((c) => [String(c.id), c.nombre]))}
        value={String(params.ciclo)}
        onValueChange={(v) => v && actualizar({ ciclo: Number(v) })}
      >
        <SelectTrigger id="desglose-ciclo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {o.ciclos.map((c) => (
            <SelectItem key={c.id} value={String(c.id)}>
              {c.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  ) : o?.ciclo ? (
    <CampoBloqueado id="desglose-ciclo" etiqueta="Ciclo" valor={o.ciclo} className={anchoControl} />
  ) : null

  const filtrosFila = conFiltros && o ? (
    <div id="desglose-filtros" className={movil ? "flex flex-wrap items-end gap-4 max-md:order-last max-md:basis-full" : "contents"}>
      {o.filtros.map((f) => (
        <FiltroMultiple
          key={f.id}
          id={`desglose-${f.id}`}
          rotulo={f.rotulo}
          opciones={f.opciones}
          valor={params.filtros[f.id] ?? []}
          onChange={(v) => setFiltro(f.id, v)}
        />
      ))}
      {movil && botonLimpiar}
    </div>
  ) : null

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Inicio"
          onVolver={() => navigate({ to: paths.app.inicio.getHref() })}
          description={o?.descripcion ?? undefined}
        >
          {titulo}
        </TableScreenTitle>
        <TableScreenToolbar>
          {/* Listas de estudiantes (H.1.IND.4): el buscador en lugar de filtros y agrupación, y Exportar a la derecha. */}
          {o?.buscar ? (
            <>
              <SearchQueryBar
                id="desglose-buscar"
                label="Buscar por nombre o documento"
                placeholder="Buscar"
                value={texto}
                onValueChange={buscar}
                onClearAll={() => buscar("")}
                activeFilterCount={0}
              />
              <TableScreenActions>{botonExportar}</TableScreenActions>
            </>
          ) : (
          <>
          {/* Dos filas: los filtros; después Agrupar por, Mostrar, el Corte (solo lectura), Limpiar filtros y Exportar. */}
          <div
            className={movil ? "flex min-w-0 flex-1 flex-col gap-4" : "grid min-w-0 flex-1 items-end gap-4"}
            style={movil ? undefined : { gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
          >
            {/* El Ciclo va primero, antes de los filtros (H.1.IND.30). */}
            {!movil && campoCiclo}
            {!movil && filtrosFila}
            <div className={movil ? "flex flex-wrap items-end gap-4" : unaLinea ? "contents" : "col-span-full grid grid-cols-subgrid items-end"}>
              {o && o.agruparPor.length > 0 && (
                <Field variant="outlined" className={anchoControl}>
                  <FieldLabel htmlFor="desglose-agrupar">Agrupar por</FieldLabel>
                  <Select
                    items={Object.fromEntries(o.agruparPor.map((a) => [a, nombreAgrupacion(a)]))}
                    value={params.agruparPor}
                    onValueChange={(v) => v && actualizar({ agrupar: v as AgrupacionDesglose })}
                  >
                    <SelectTrigger id="desglose-agrupar">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {o.agruparPor.map((a) => (
                        <SelectItem key={a} value={a}>
                          {nombreAgrupacion(a)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
              {o?.mostrar && (
                <Field variant="outlined" className={anchoControl}>
                  <FieldLabel htmlFor="desglose-mostrar">Mostrar</FieldLabel>
                  <Select
                    items={Object.fromEntries(mostrarOpciones.map((m) => [m.codigo, m.label]))}
                    value={params.mostrar}
                    onValueChange={(v) => v && actualizar({ mostrar: v as MostrarDesglose })}
                  >
                    <SelectTrigger id="desglose-mostrar">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mostrarOpciones.map((m) => (
                        <SelectItem key={m.codigo} value={m.codigo}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
              {movil && campoCiclo}
              {o?.corte && <CampoBloqueado id="desglose-corte" etiqueta="Corte" valor={fechaCorte(o.corte)} className={anchoControl} />}
              {!movil && (
                <div className="flex items-end justify-end gap-2 [grid-column-end:-1]">
                  {botonLimpiar}
                  {botonExportar}
                </div>
              )}
            </div>
          </div>
          {movil && (
          <TableScreenActions>
            {conFiltros && (
              <BotonFiltros
                abierto={filtrosAbiertos}
                aplicados={filtrosAplicados}
                controla="desglose-filtros"
                onAlternar={() => setFiltrosAbiertos((abierto) => !abierto)}
              />
            )}
            {botonExportar}
          </TableScreenActions>
          )}
          {movil && filtrosAbiertos && filtrosFila}
          </>
          )}
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        {opciones.isError ? (
          <ErrorNoticeBanner error={opciones.error} action={{ label: "Reintentar", onClick: () => void opciones.refetch() }} />
        ) : (
          <TablaDesglose
            lista={o?.buscar}
            desglose={desglose.data}
            isPending={!desglose.data}
            isError={desglose.isError}
            onRetry={() => void desglose.refetch()}
            errorMessage={desglose.error ? getErrorMessage(desglose.error) : undefined}
            pageIndex={params.page}
            pageSize={params.pageSize}
            onPageChange={(page) => navigate({ search: (prev) => ({ ...prev, page }), replace: true })}
            onPageSizeChange={(pageSize) => navigate({ search: (prev) => ({ ...prev, pageSize, page: 0 }), replace: true })}
            onVerEstudiantes={(fila) =>
              irA({
                to: estudiantesDesgloseRoute.fullPath,
                params: { codigo },
                search: { clave: Number(fila.clave), desglose: search, page: 0, pageSize: 50 },
              })
            }
          />
        )}
      </TableScreenBody>
    </TableScreen>
  )
}
