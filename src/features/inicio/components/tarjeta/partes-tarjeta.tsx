import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ChartBarIcon, ChartLineDownIcon, ChartLineUpIcon, CheckCircleIcon, MinusIcon, WarningIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import type { CifraTarjeta, ListaTarjeta, NivelTarjeta, VariacionTarjeta } from "@/features/inicio/api/types/inicio"
import { CLASE_NIVEL, tonoNivel, tonoVariacion } from "@/features/inicio/lib/colores"
import { formatCifra, formatPorcentaje } from "@/features/inicio/lib/formato"

const TEXTO_NIVEL = { BAJO: "Bajo", MEDIO: "Medio", ALTO: "Alto" } as const
const TRAMOS_NIVEL = { BAJO: 1, MEDIO: 2, ALTO: 3 } as const

/** Anillo de avance hacia el 100 % (patrón 1, estilo Anillo): sin texto dentro, a la izquierda de la cifra. */
function Anillo({ valor }: { valor: number }) {
  const r = 16
  const c = 2 * Math.PI * r
  const lleno = Math.max(0, Math.min(100, valor))
  return (
    <svg viewBox="0 0 40 40" className="size-12 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="6" className="stroke-primary-22" />
      <circle
        cx="20"
        cy="20"
        r={r}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${(lleno / 100) * c} ${c}`}
        className="stroke-primary"
      />
    </svg>
  )
}

/** La cifra grande sin texto al lado; debajo, su mensaje de 12 px (patrones 0 y 1). */
export function Cifra({ cifra, lineaGrupo }: { cifra: CifraTarjeta; lineaGrupo?: string | null }) {
  const texto = formatCifra(cifra)
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        {cifra.estilo === "ANILLO" && cifra.valor != null && <Anillo valor={cifra.valor} />}
        <span className="font-heading text-3xl font-semibold tabular-nums">{texto}</span>
      </div>
      {lineaGrupo && <span className="text-xs font-semibold text-muted-foreground">{lineaGrupo}</span>}
    </div>
  )
}

export function Mensaje({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>
}

/** Variación frente al período anterior: ícono y texto acompañan siempre al color. */
export function Variacion({ variacion }: { variacion: VariacionTarjeta }) {
  const valor = variacion.valor ?? variacion.porcentaje ?? 0
  const tono = tonoVariacion(valor, variacion.lectura)
  const Icono = valor > 0 ? ChartLineUpIcon : valor < 0 ? ChartLineDownIcon : MinusIcon
  const detalle =
    variacion.porcentaje != null ? `${valor > 0 ? "+" : ""}${formatPorcentaje(variacion.porcentaje)}` : `${valor > 0 ? "+" : ""}${valor}`
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <p
            tabIndex={0}
            className={cn(
              "flex w-fit items-center gap-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tono === "favorable" ? "text-green" : tono === "desfavorable" ? "text-red" : "text-muted-foreground",
            )}
          />
        }
      >
        <Icono className="size-4" aria-hidden="true" />
        {valor === 0 ? "igual al período anterior" : variacion.texto}
      </TooltipTrigger>
      <TooltipContent>{detalle}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Nivel: el rótulo y, debajo, el ícono, el medidor de tres tramos y el estado (Bajo, Medio, Alto). El color sigue la
 * lectura de la cifra; el texto emergente dice qué significa Alto y los umbrales.
 */
export function Nivel({ nivel }: { nivel: NivelTarjeta }) {
  const tono = tonoNivel(nivel.valor, nivel.lectura)
  const clase = CLASE_NIVEL[tono]
  const Icono = tono === "favorable" ? CheckCircleIcon : tono === "neutro" ? null : WarningIcon
  const tramos = TRAMOS_NIVEL[nivel.valor]
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{nivel.rotulo}</span>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              className="flex w-fit items-center gap-1.5 rounded-sm text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          }
        >
          {Icono && <Icono className={cn("size-4", clase.texto)} aria-hidden="true" />}
          <span className="flex gap-0.5" aria-hidden="true">
            {[1, 2, 3].map((t) => (
              <span
                key={t}
                className={cn("h-2.5 w-2 rounded-[2px] border", t <= tramos ? cn(clase.relleno, "border-transparent") : "border-border")}
              />
            ))}
          </span>
          <span>{TEXTO_NIVEL[nivel.valor]}</span>
        </TooltipTrigger>
        <TooltipContent>
          {nivel.textoLectura}. Medio desde {formatPorcentaje(nivel.umbralMedio)}; Alto desde {formatPorcentaje(nivel.umbralAlto)}.
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

/** Lista corta (patrón 4): los 5 más urgentes, con «Mostrando 5 de M» cuando hay más. */
export function ListaCorta({ lista }: { lista: ListaTarjeta }) {
  return (
    <div className="flex flex-col gap-1">
      <ul className="divide-y divide-border text-sm">
        {lista.items.map((item) => (
          // Con un detalle largo, pasa a la línea de abajo en vez de aplastar el nombre.
          <li key={`${item.texto}-${item.fecha}`} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5">
            <span className="min-w-0 flex-1 basis-32">{item.texto}</span>
            {item.detalle && <span className="ml-auto text-xs text-muted-foreground">{item.detalle}</span>}
          </li>
        ))}
      </ul>
      {lista.total > lista.items.length && (
        <span className="text-xs text-muted-foreground">
          Mostrando {lista.items.length} de {lista.total}
        </span>
      )}
    </div>
  )
}

/** Tarjeta sin valor que mostrar: una línea de 16 px semi-negrita gris con un ícono sobrio, no la cifra grande. */
export function SinValor({ texto }: { texto: string }) {
  return (
    <p className="flex items-center gap-2 text-base font-semibold text-muted-foreground">
      <ChartBarIcon className="size-5 shrink-0" aria-hidden="true" />
      {texto}
    </p>
  )
}
