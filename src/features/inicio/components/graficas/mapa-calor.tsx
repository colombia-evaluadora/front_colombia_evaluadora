import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import type { GraficaTarjeta } from "@/features/inicio/api/types/inicio"
import { formatCantidad } from "@/features/inicio/lib/formato"

/**
 * Cinco tonos de azul, de menos a más intenso, cada uno con el color de texto que alcanza 4,5:1 (Guía, Sección
 * 23: no se usan los tonos intermedios donde ni el texto claro ni el oscuro llegan a ese contraste).
 */
const TONOS = [
  "bg-blue-22 text-foreground",
  "bg-blue/35 text-foreground",
  "bg-blue/60 text-white",
  "bg-blue/80 text-white",
  "bg-blue text-white",
] as const

/**
 * Escala desfavorable (ausentismo: más es peor), en naranja. Texto oscuro en todos los tonos: el blanco sobre el
 * naranja del tema no llega a 4,5:1.
 */
const TONOS_DESFAVORABLE = [
  "bg-orange-22 text-foreground",
  "bg-orange/25 text-foreground",
  "bg-orange/45 text-foreground",
  "bg-orange/70 text-foreground",
  "bg-orange text-foreground",
] as const

/** Escala de asistencia: 100 %, 90 a 99, 75 a 89, 51 a 74 y 50 o menos, de más a menos intenso. */
function tonoAsistencia(pct: number) {
  if (pct >= 100) return 4
  if (pct >= 90) return 3
  if (pct >= 75) return 2
  if (pct > 50) return 1
  return 0
}

/** Mapa de calor del patrón 5: el número siempre escrito; el tono nunca va solo. */
export function MapaCalor({ grafica }: { grafica: GraficaTarjeta }) {
  const columnas = grafica.columnas ?? []
  const todos = grafica.valores.flat().filter((v): v is number => v != null)
  const min = Math.min(...todos)
  const max = Math.max(...todos)
  const tono = (v: number) =>
    grafica.escalaMapa === "ASISTENCIA"
      ? tonoAsistencia(v)
      : max === min
        ? 2
        : Math.min(4, Math.floor(((v - min) / (max - min)) * 5))

  return (
    <table className="w-full table-fixed border-separate border-spacing-0.5 text-xs">
      <thead>
        <tr>
          <th scope="col" className="w-28">
            <span className="sr-only">Fila</span>
          </th>
          {columnas.map((c) => (
            <th key={c} scope="col" className="truncate px-1 text-center font-normal text-muted-foreground">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {grafica.categorias.map((fila, i) => (
          <tr key={fila}>
            <th scope="row" className="truncate pr-1 text-left font-normal" title={fila}>
              {fila}
            </th>
            {columnas.map((c, j) => {
              const v = grafica.valores[i]?.[j] ?? null
              return (
                <td key={c} className="p-0">
                  {v == null ? (
                    <span className="block rounded-sm bg-muted py-1.5 text-center text-muted-foreground">—</span>
                  ) : (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span
                            tabIndex={0}
                            className={cn("block rounded-sm py-1.5 text-center tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring", (grafica.escalaMapa === "DESFAVORABLE" ? TONOS_DESFAVORABLE : TONOS)[tono(v)])}
                          />
                        }
                      >
                        {formatCantidad(v)}
                      </TooltipTrigger>
                      <TooltipContent>
                        {fila} · {c}: {formatCantidad(v)}
                      </TooltipContent>
                    </Tooltip>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
