import { useState } from "react"

import { optionTerm } from "@/components/search/query-syntax"
import { Button } from "@/components/ui/button"
import { CaretDownIcon, CaretRightIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { BarraBusquedaFiltros } from "@/features/gestion-estudiantil/commons/components/barra-busqueda-filtros"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useSearchFiltros } from "@/features/gestion-estudiantil/commons/hooks/use-search-filtros"

export interface Filtro {
  key: string
  label: string
  options: { value: string; label: string }[]
  value: string
  /** Etiqueta de la opción vacía; por defecto «Todos». */
  todos?: string
}

type Valores = Record<string, string>

const sinCascada = () => {}

/**
 * Buscador de las pestañas (§13, como el Observador): texto libre y el embudo «Filtros avanzados» con los filtros;
 * los aplicados se escriben en la barra como `campo:(valor)`. `filtros` recibe el borrador para encadenar
 * opciones (el período según el año, el grupo según el grado).
 */
export function BuscadorFiltros({
  id,
  placeholder,
  texto,
  filtros,
  dependientes = {},
  onBuscar,
  onAplicar,
}: {
  id: string
  placeholder: string
  texto: string
  filtros: (borrador: Valores | null) => Filtro[]
  /** Al cambiar un filtro se vacían los que dependen de él. */
  dependientes?: Record<string, string[]>
  onBuscar: (texto: string) => void
  onAplicar: (valores: Valores) => void
}) {
  const aplicados = filtros(null)
  const clave = JSON.stringify(aplicados.map((f) => [f.key, f.value]))
  // Estable mientras no cambie lo aplicado: el panel reinicia su borrador cuando cambia la referencia.
  const [estable, setEstable] = useState<{ clave: string; valores: Valores }>(() => ({ clave, valores: Object.fromEntries(JSON.parse(clave)) }))
  if (estable.clave !== clave) setEstable({ clave, valores: Object.fromEntries(JSON.parse(clave)) })
  const valores = estable.clave === clave ? estable.valores : Object.fromEntries(JSON.parse(clave))
  const vacios = Object.fromEntries(aplicados.map((f) => [f.key, ""]))
  const s = useSearchFiltros<Valores>({
    search: texto,
    onSearchChange: onBuscar,
    filters: valores,
    applyFilters: onAplicar,
    onClearAll: () => {
      onBuscar("")
      onAplicar(vacios)
    },
    onDraftChange: sinCascada,
    vacios,
    terms: aplicados.map((f) => optionTerm<Valores & { search: string }>(f.key, f.key, f.options)),
  })
  const elegir = (key: string, valor: string) => {
    const limpios = Object.fromEntries((dependientes[key] ?? []).map((k) => [k, ""]))
    s.setDraft({ ...s.draft, [key]: valor, ...limpios })
  }

  return (
    <BarraBusquedaFiltros id={id} placeholder={placeholder} estado={s}>
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 px-4 md:grid-cols-2">
        {filtros(s.draft).map((f) => (
          <ComboOpciones
            key={f.key}
            id={`${id}-${f.key}`}
            label={f.label}
            todos={f.todos ?? "Todos"}
            value={s.draft[f.key] ?? ""}
            options={f.options}
            onChange={(v) => elegir(f.key, v ?? "")}
          />
        ))}
      </div>
    </BarraBusquedaFiltros>
  )
}

/** Selector de la pantalla (el establecimiento): fuera del embudo, porque cambia todas las opciones. */
export function SelectorPantalla({ id, filtro, onChange }: { id: string; filtro: Filtro; onChange: (valor: string) => void }) {
  return (
    <div className="w-full sm:w-64">
      <ComboOpciones
        id={`${id}-${filtro.key}`}
        label={filtro.label}
        todos={filtro.todos ?? "Todos"}
        value={filtro.value}
        options={filtro.options}
        onChange={(v) => onChange(v ?? "")}
      />
    </div>
  )
}

/** Flecha de la fila expandible, con tooltip como en Bitácora. */
export function BotonExpandir({ abierto, nombre, onClick }: { abierto: boolean; nombre: string; onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            color="neutral"
            size="icon-xs"
            aria-expanded={abierto}
            aria-label={abierto ? `Ocultar el detalle de ${nombre}` : `Ver el detalle de ${nombre}`}
            onClick={onClick}
          />
        }
      >
        {abierto ? <CaretDownIcon /> : <CaretRightIcon />}
      </TooltipTrigger>
      <TooltipContent>{abierto ? "Ocultar detalle" : "Ver detalle"}</TooltipContent>
    </Tooltip>
  )
}
