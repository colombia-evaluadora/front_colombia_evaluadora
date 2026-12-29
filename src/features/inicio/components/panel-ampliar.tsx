import { useState } from "react"
import { Link } from "@tanstack/react-router"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { ArrowDownIcon, ArrowSquareOutIcon, ArrowUpIcon, XIcon } from "@/components/ui/icons"
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"

import { useAmpliarTarjetaQuery } from "@/features/inicio/api/query/use-inicio-query"
import type { FiltrosInicio, OrdenAmpliar, TablaDatos, Tarjeta } from "@/features/inicio/api/types/inicio"
import { Columnas } from "@/features/inicio/components/graficas/columnas"
import { MapaCalor } from "@/features/inicio/components/graficas/mapa-calor"
import { Tendencia } from "@/features/inicio/components/graficas/tendencia"
import { Cifra, Mensaje, Nivel } from "@/features/inicio/components/tarjeta/partes-tarjeta"
import { Ficha } from "@/features/inicio/components/tarjeta/ficha"
import { colorSerie } from "@/features/inicio/lib/colores"
import { formatCelda, formatPromedio } from "@/features/inicio/lib/formato"
import { enColumnas } from "@/features/inicio/lib/graficas"
import { verDisponible } from "@/features/inicio/lib/rejilla"
import { searchDeVer } from "@/features/inicio/lib/ver"

/** Tabla de valores del panel: cabecera y fila Total fijas, desplazamiento interno, mini barra por serie. */
function TablaAmpliar({ tabla, tarjeta }: { tabla: TablaDatos; tarjeta: Tarjeta }) {
  const series = tarjeta.grafica?.series ?? []
  const serieDe = (id?: string | null) => series.find((s) => s.id === id)
  // Escala propia por columna para las mini barras.
  const maximos = Object.fromEntries(
    tabla.columnas.map((c) => [c.id, Math.max(1, ...tabla.filas.map((f) => Number(f[c.id] ?? 0)))]),
  )
  const celda = (valor: string | number | null, tipo: string) =>
    typeof valor !== "number" ? (valor ?? "—") : tipo === "PROMEDIO" ? formatPromedio(valor) : formatCelda(valor, tipo === "PORCENTAJE")

  return (
    // Mide lo que su contenido (sin espacio en blanco debajo); si no cabe en el panel, se desplaza por dentro.
    <div className="min-h-0 overflow-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-popover">
          <tr className="border-b border-border">
            {tabla.columnas.map((c, i) => (
              <th
                key={c.id}
                scope="col"
                title={c.ayuda ?? undefined}
                className={cn("px-3 py-2 font-bold", i === 0 || c.tipo === "TEXTO" ? "text-left" : "text-center")}
              >
                <span className="inline-flex items-center gap-1.5">
                  {serieDe(c.serie) && (
                    <span className="size-2.5 rounded-sm" style={{ background: colorSerie(serieDe(c.serie)!, series) }} aria-hidden="true" />
                  )}
                  {c.rotulo}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabla.filas.map((f, i) => (
            <tr key={i} className="border-b border-border last:border-0">
              {tabla.columnas.map((c, j) => {
                const v = f[c.id]
                const serie = serieDe(c.serie)
                return (
                  // El nombre de la fila en una sola línea (si la tabla no cabe, se desplaza por dentro); las demás
                  // columnas de texto, a la izquierda y con un renglón por línea (p. ej. una causa por línea en «Qué falta»).
                  <td
                    key={c.id}
                    className={cn(
                      "px-3 py-1.5",
                      j === 0 ? "text-left whitespace-nowrap" : c.tipo === "TEXTO" ? "text-left whitespace-pre-line" : "text-center tabular-nums",
                    )}
                  >
                    {/* La barra y el número en la misma línea; el número siempre escrito (el color nunca va solo). */}
                    {serie && typeof v === "number" ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="block h-1.5 w-10 shrink-0 rounded-full bg-primary-22" aria-hidden="true">
                          <span
                            className="block h-full rounded-full"
                            style={{ width: `${(v / maximos[c.id]) * 100}%`, background: colorSerie(serie, series) }}
                          />
                        </span>
                        <span className="min-w-8 text-right">{celda(v, c.tipo)}</span>
                      </span>
                    ) : c.enlace === "ESTABLECIMIENTO" && f.id != null ? (
                      // El informe pide el nombre como enlace a la ficha del establecimiento (en consulta).
                      <Link to={paths.app.establishments.detail.getHref(f.id)} className="text-primary underline-offset-4 hover:underline">
                        {celda(v, c.tipo)}
                      </Link>
                    ) : (
                      celda(v, c.tipo)
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
        {tabla.total && (
          <tfoot className="sticky bottom-0 bg-popover">
            <tr className="border-t-2 border-border font-semibold">
              {tabla.columnas.map((c, j) => (
                <td key={c.id} className={cn("px-3 py-2", j === 0 ? "text-left" : "text-center tabular-nums")}>
                  {/* En las columnas con barra, el total va bajo los números (con el hueco de la barra). */}
                  {serieDe(c.serie) ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-10 shrink-0" aria-hidden="true" />
                      <span className="min-w-8 text-right">{celda(tabla.total![c.id] ?? null, c.tipo)}</span>
                    </span>
                  ) : (
                    celda(tabla.total![c.id] ?? null, c.tipo)
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * «Ordenar por»: Valor o Nombre (Urgencia o Nombre en las listas), como control segmentado (`ToggleGroup` outline,
 * igual que en Prevención). Con Valor elegido, volver a pulsarlo invierte el sentido.
 */
function OrdenarPor({
  lista,
  orden,
  desc,
  onChange,
}: {
  lista: boolean
  orden: OrdenAmpliar
  desc: boolean
  onChange: (orden: OrdenAmpliar, desc: boolean) => void
}) {
  const opciones: [OrdenAmpliar, string][] = lista ? [["URGENCIA", "Urgencia"], ["NOMBRE", "Nombre"]] : [["VALOR", "Valor"], ["NOMBRE", "Nombre"]]
  return (
    <div className="flex items-center gap-2 text-sm max-sm:flex-col max-sm:items-start max-sm:gap-1">
      <span id="ampliar-ordenar" className="text-muted-foreground">
        Ordenar por
      </span>
      <ToggleGroup
        value={[orden]}
        onValueChange={(v) => {
          const elegido = v[0] as OrdenAmpliar | undefined
          // Pulsar el ya elegido: con Valor, invierte el sentido; con los demás, no cambia nada.
          if (!elegido) onChange(orden, orden === "VALOR" ? !desc : desc)
          else onChange(elegido, false)
        }}
        multiple={false}
        spacing={0}
        variant="outline"
        aria-labelledby="ampliar-ordenar"
      >
        {opciones.map(([valor, texto]) => (
          <ToggleGroupItem key={valor} value={valor} size="sm">
            {texto}
            {valor === "VALOR" && orden === "VALOR" && (desc ? <ArrowUpIcon data-icon="inline-end" /> : <ArrowDownIcon data-icon="inline-end" />)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

function Contenido({ codigo, filtros, inicial }: { codigo: string; filtros: FiltrosInicio; inicial: Tarjeta }) {
  const lista = inicial.lista != null
  // Una tendencia se lee en el orden del tiempo (por nombre del punto); lo demás, de mayor a menor valor.
  const tendencia = inicial.grafica?.tipo === "LINEA" || inicial.grafica?.tipo === "AREA"
  const [orden, setOrden] = useState<OrdenAmpliar>(lista ? "URGENCIA" : tendencia ? "NOMBRE" : "VALOR")
  const [desc, setDesc] = useState(false)
  const q = useAmpliarTarjetaQuery(codigo, filtros, orden, desc)
  const t = q.data?.tarjeta ?? inicial
  const g = t.grafica
  const cifra = t.cifras[0]

  // Mismo margen que la cabecera del Sheet (p-8): el título y el contenido arrancan en la misma línea.
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 sm:px-8 sm:pb-8">
      <OrdenarPor
        lista={lista}
        orden={orden}
        desc={desc}
        onChange={(o, d) => {
          setOrden(o)
          setDesc(d)
        }}
      />
      {/* La cifra y su mensaje en la misma línea (el mensaje baja si no cabe). */}
      {cifra && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Cifra cifra={cifra} lineaGrupo={t.lineaGrupo} />
          {cifra.mensaje && <Mensaje>{cifra.mensaje}</Mensaje>}
        </div>
      )}
      {/* Patrón 2: la tendencia (línea, área o columnas) a todo el ancho; el 3 no repite las barras; el 5 repite el mapa. */}
      {g && (g.tipo === "LINEA" || g.tipo === "AREA") && <Tendencia grafica={g} alto="h-56" />}
      {g && enColumnas(t) && <Columnas grafica={g} alto="h-56" />}
      {g?.tipo === "MAPA_CALOR" && <MapaCalor grafica={g} />}
      {t.nivel && <Nivel nivel={t.nivel} />}
      {q.isError ? (
        <ErrorNoticeBanner error={q.error} action={{ label: "Reintentar", onClick: () => void q.refetch() }} />
      ) : q.data ? (
        // Recalculando: un aviso arriba en vez de atenuar la tabla (la opacidad baja el contraste del texto).
        <div className="flex min-h-0 flex-col gap-2" aria-busy={q.isFetching}>
          {q.isFetching && (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> Actualizando la tabla…
            </p>
          )}
          <TablaAmpliar tabla={q.data.tabla} tarjeta={t} />
        </div>
      ) : (
        <Skeleton className="h-48" />
      )}
    </div>
  )
}

/**
 * Panel Ampliar (Regla 48; prototipos H.1.ATE.1a, 1g a 1n y H.1.ADM.1d): de solo consulta, con el mismo alcance y
 * filtros de la tarjeta. La ficha ⓘ y Ver ↗ van en la cabecera, a la izquierda de Cerrar; Ampliar no se repite.
 */
export function PanelAmpliar({
  tarjeta,
  filtros,
  onCerrar,
}: {
  tarjeta: Tarjeta | null
  filtros: FiltrosInicio
  onCerrar: () => void
}) {
  return (
    <Sheet open={tarjeta != null} onOpenChange={(abierto) => !abierto && onCerrar()}>
      {/* La X va con los demás controles de la cabecera, en su misma fila (no la de la esquina del Sheet). */}
      <SheetContent side="right" showCloseButton={false} className="w-full gap-0 data-[side=right]:max-sm:w-[90%] data-[side=right]:sm:max-w-3xl">
        {tarjeta && (
          <>
            {/* En celular los íconos van en su propia fila, arriba a la derecha, y el título usa todo el ancho debajo. */}
            <SheetHeader className="flex-row items-center gap-2 max-sm:flex-col-reverse max-sm:items-stretch max-sm:gap-1 max-sm:px-4 max-sm:pt-3 max-sm:pb-4">
              <SheetTitle className="min-w-0 flex-1">{tarjeta.titulo}</SheetTitle>
              <div className={cn("flex items-center max-sm:self-end", ACTIONS_BUTTON_HOVER_CLASS)}>
              <Ficha tarjeta={tarjeta} />
              {verDisponible(tarjeta) && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        color="neutral"
                        size="icon-sm"
                        aria-label={`Ver ${tarjeta.ver!.destino}`}
                        nativeButton={false}
                        render={<Link to={tarjeta.ver!.ruta} search={searchDeVer(tarjeta.ver!, filtros, tarjeta.codigo) as never} />}
                      />
                    }
                  >
                    <ArrowSquareOutIcon />
                  </TooltipTrigger>
                  <TooltipContent>Ver {tarjeta.ver!.destino}</TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <SheetClose render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label="Cerrar" />} />
                  }
                >
                  <XIcon />
                </TooltipTrigger>
                <TooltipContent>Cerrar</TooltipContent>
              </Tooltip>
              </div>
            </SheetHeader>
            <Contenido key={tarjeta.codigo} codigo={tarjeta.codigo} filtros={filtros} inicial={tarjeta} />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
