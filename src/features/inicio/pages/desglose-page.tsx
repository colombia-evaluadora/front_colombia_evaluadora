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
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { exportarDesglose, membreteDesglose } from "@/features/inicio/api/mutations/exportar-desglose"
import { useDesgloseQuery, useOpcionesDesgloseQuery } from "@/features/inicio/api/query/use-desglose-query"
import type { AgrupacionDesglose, MostrarDesglose, ParametrosDesglose } from "@/features/inicio/api/types/inicio"
import { FiltroMultiple } from "@/features/inicio/components/desglose/filtro-multiple"
import { TablaDesglose } from "@/features/inicio/components/desglose/tabla-desglose"
import { desgloseRoute, estudiantesDesgloseRoute } from "@/router"

// El back puede mandar la fecha sola, con hora o null.
const fechaCorte = (iso: string | null) => {
  const fecha = iso ? new Date(`${iso.slice(0, 10)}T00:00:00`) : null
  if (!fecha || Number.isNaN(fecha.getTime())) return ""
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" }).format(fecha)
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
    page: search.page,
    pageSize: search.pageSize,
  }
  const desglose = useDesgloseQuery(codigo, params, { enabled: o != null })
  const hayFiltros = Object.values(params.filtros).some((v) => v.length > 0)

  const actualizar = (cambio: Partial<{ agrupar: AgrupacionDesglose; mostrar: MostrarDesglose; filtros: Record<string, number[]> }>) =>
    navigate({ search: (prev) => ({ ...prev, ...cambio, page: 0 }), replace: true })
  const setFiltro = (id: string, valor: number[]) => {
    const filtros = { ...params.filtros, [id]: valor }
    if (valor.length === 0) delete filtros[id]
    actualizar({ filtros })
  }
  const nombreAgrupacion = (v: string) => agrupaciones.find((a) => a.codigo === v)?.label ?? v
  const titulo = o ? `Desglose: ${o.titulo}${params.mostrar === "EXCLUIDOS" ? " › Excluidos" : ""}` : "Desglose"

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
          {/* Dos filas fijas, cada control con su etiqueta encima: los filtros y Limpiar filtros; después Agrupar
              por, Mostrar y el Corte (solo lectura). Exportar baja la agrupación y los filtros elegidos. */}
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {o && o.filtros.length > 0 && (
              <div className="flex flex-wrap items-end gap-4">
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
                <Button variant="link" className="h-10 shrink-0 px-0 whitespace-nowrap" disabled={!hayFiltros} onClick={() => actualizar({ filtros: {} })}>
                  Limpiar filtros
                </Button>
              </div>
            )}
            <div className="flex flex-wrap items-end gap-4">
              {o && o.agruparPor.length > 0 && (
                <Field variant="outlined" className="w-[calc(50%-0.5rem)] sm:w-52">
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
                <Field variant="outlined" className="w-[calc(50%-0.5rem)] sm:w-56">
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
              {/* Corte: solo lectura, con candado (CLAUDE.md §13). */}
              {o?.corte && (
                <Field variant="outlined" data-disabled className="w-[calc(50%-0.5rem)] sm:w-40">
                  <FieldLabel htmlFor="desglose-corte">Corte</FieldLabel>
                  <div className="relative">
                    <Input placeholder="Agregar" id="desglose-corte" value={fechaCorte(o.corte)} disabled readOnly className="pr-9" />
                    <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </Field>
              )}
            </div>
          </div>
          <TableScreenActions>
            <ExportDialog
              texto="Exportar"
              label="Exportar el desglose"
              description="La tabla con la agrupación y los filtros elegidos."
              disabled={!desglose.data || desglose.data.filas.length === 0}
              onExport={(format) =>
                exportarDesglose(format, codigo, params, desglose.data?.columnas ?? [], o && membreteDesglose(o, params, nombreAgrupacion))
              }
            />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        {opciones.isError ? (
          <ErrorNoticeBanner error={opciones.error} action={{ label: "Reintentar", onClick: () => void opciones.refetch() }} />
        ) : (
          <TablaDesglose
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
