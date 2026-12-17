import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { CheckCircleIcon, WarningIcon } from "@/components/ui/icons"

import type { GraficaTarjeta, LecturaCifra, ValorNivel } from "@/features/inicio/api/types/inicio"
import { CLASE_NIVEL, colorSerie, colorValoracion, tonoNivel } from "@/features/inicio/lib/colores"

const TEXTO_NIVEL: Record<ValorNivel, string> = { BAJO: "Bajo", MEDIO: "Medio", ALTO: "Alto" }
import { formatCantidad, formatPorcentaje, formatPromedio } from "@/features/inicio/lib/formato"

/**
 * Barras horizontales, normales o apiladas (patrón 3). Cada fila va como nombre, barra y valor mientras la barra
 * conserve su ancho mínimo (120 px las normales, 200 las apiladas); si no, el nombre y el valor van arriba y la
 * barra ocupa todo el ancho debajo (Guía, Sección 23). Se dibujan todas las categorías: nunca hay fila «Otros».
 */
export function BarrasHorizontales({ grafica, lectura }: { grafica: GraficaTarjeta; lectura?: LecturaCifra | null }) {
  const apiladas = grafica.tipo === "BARRAS_APILADAS"
  const valoraciones = !apiladas && grafica.valoraciones ? grafica.valoraciones : null
  const esPorcentaje = grafica.porcentaje || (!apiladas && grafica.series[0]?.nombre.startsWith("%"))
  const formato = valoraciones ? formatPromedio : esPorcentaje ? formatPorcentaje : formatCantidad
  const valoracionDe = (i: number) => (valoraciones?.[i] ? ` · ${valoraciones[i].nombre}` : "")
  const colorBarra = (i: number) =>
    valoraciones ? colorValoracion(i, valoraciones, grafica.valores.map((v) => v[0])) : null
  // Nivel por barra: solo con una serie, con la lectura de la tarjeta (sin umbrales no hay nivel, Regla 47).
  const niveles = !apiladas && lectura && grafica.niveles ? grafica.niveles : null
  const tonoDe = (i: number) => {
    const n = niveles?.[i]
    return n ? tonoNivel(n, lectura!) : null
  }
  const totales = grafica.valores.map((fila) => fila.reduce<number>((acc, v) => acc + (v ?? 0), 0))
  const maximo = Math.max(1, ...totales)

  return (
    <div className="@container flex flex-col gap-2">
      {grafica.titulo && <p className="text-xs font-semibold text-muted-foreground">{grafica.titulo}</p>}
      {apiladas && grafica.series.length > 1 && <Leyenda grafica={grafica} />}
      <ul className="flex flex-col gap-1.5">
        {grafica.categorias.map((categoria, i) => {
          const fila = grafica.valores[i] ?? []
          const total = totales[i]
          return (
            <li
              key={categoria}
              className={cn(
                "grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-0.5 text-xs",
                apiladas
                  ? "@[26rem]:grid-cols-[minmax(0,10rem)_minmax(12.5rem,1fr)_auto]"
                  : "@[20rem]:grid-cols-[minmax(0,9rem)_minmax(7.5rem,1fr)_auto]",
              )}
            >
              {/* El nombre largo se corta: el tooltip lo muestra completo. */}
              <Tooltip>
                <TooltipTrigger render={<span className="col-start-1 row-start-1 min-w-0 truncate">{categoria}</span>} />
                <TooltipContent>{categoria}</TooltipContent>
              </Tooltip>
              <span
                className={cn(
                  // Riel azul muy claro y extremos redondeados: la barra se lee contra su total sin verse como un bloque.
                  "col-span-2 col-start-1 row-start-2 flex h-3 overflow-hidden rounded-full bg-primary-22",
                  apiladas
                    ? "@[26rem]:col-span-1 @[26rem]:col-start-2 @[26rem]:row-start-1"
                    : "@[20rem]:col-span-1 @[20rem]:col-start-2 @[20rem]:row-start-1",
                )}
                aria-hidden="true"
              >
                {/* 2 px de separación entre segmentos apilados, para que no parezcan un solo bloque. */}
                <span className="flex h-full gap-0.5 overflow-hidden rounded-full" style={{ width: `${(total / maximo) * 100}%` }}>
                  {grafica.series.map((serie, j) => {
                    const valor = fila[j] ?? 0
                    if (!valor) return null
                    const tono = tonoDe(i)
                    const texto = apiladas
                      ? `${serie.nombre}: ${formatCantidad(valor)} (${formatPorcentaje(Math.round((valor / total) * 1000) / 10)})`
                      : `${categoria}: ${formato(valor)}${valoracionDe(i)}${niveles?.[i] ? ` · Nivel ${TEXTO_NIVEL[niveles[i]!]}` : ""}`
                    return (
                      <Tooltip key={serie.id}>
                        <TooltipTrigger
                          render={
                            <span
                              className={cn("h-full", tono && CLASE_NIVEL[tono].relleno)}
                              style={{ width: `${(valor / total) * 100}%`, background: tono ? undefined : (colorBarra(i) ?? colorSerie(serie, grafica.series)) }}
                            />
                          }
                        />
                        <TooltipContent>{texto}</TooltipContent>
                      </Tooltip>
                    )
                  })}
                </span>
              </span>
              <span
                className={cn(
                  "col-start-2 row-start-1 text-right tabular-nums",
                  apiladas ? "@[26rem]:col-start-3" : "@[20rem]:col-start-3",
                )}
              >
                <span className="inline-flex items-center gap-1">
                  {niveles?.[i] && <IconoNivel tono={tonoDe(i)!} nivel={niveles[i]!} />}
                  {grafica.etiquetas?.[i] ?? formato(total)}
                  {valoracionDe(i)}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
      {/* Para lector de pantalla: la misma información en texto. */}
      <ul className="sr-only">
        {grafica.categorias.map((categoria, i) => (
          <li key={categoria}>
            {categoria}:{" "}
            {grafica.etiquetas?.[i] ?? grafica.series.map((s, j) => `${s.nombre} ${formato(grafica.valores[i]?.[j] ?? 0)}`).join(", ")}
            {valoracionDe(i)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Ícono del nivel de una barra (el color nunca va solo): verificado si es favorable, advertencia si no. */
function IconoNivel({ tono, nivel }: { tono: NonNullable<ReturnType<typeof tonoNivel>>; nivel: ValorNivel }) {
  const clase = cn("size-3.5", CLASE_NIVEL[tono].texto)
  return (
    <>
      {tono === "favorable" ? <CheckCircleIcon className={clase} aria-hidden="true" /> : tono === "neutro" ? null : <WarningIcon className={clase} aria-hidden="true" />}
      <span className="sr-only">Nivel {TEXTO_NIVEL[nivel]}:</span>
    </>
  )
}

export function Leyenda({ grafica }: { grafica: GraficaTarjeta }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-hidden="true">
      {grafica.series.map((s) => (
        <li key={s.id} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: colorSerie(s, grafica.series) }} />
          {s.nombre}
        </li>
      ))}
    </ul>
  )
}
