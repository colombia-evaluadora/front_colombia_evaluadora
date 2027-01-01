import { useEffect, useState } from "react"

import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"

export interface FiltroBuscador {
  /** Campo del filtro y clave de la sintaxis (`estado:(Abierto)`). */
  clave: string
  /** Lo que se escribe en el campo, si la clave no sirve como texto (`módulo`). */
  termino?: string
  label: string
  opciones: { value: string; label: string }[]
}

type Valores = Record<string, string>

/**
 * Buscador de los listados del módulo (CLAUDE.md §13, patrón del Observador): texto libre más filtros de una opción
 * que se escriben en el mismo campo con `clave:(valor)`; el embudo abre «Filtros avanzados» con Limpiar y Aplicar.
 * Los valores viajan como texto (vacío = sin filtro); la página los traduce a su búsqueda en la URL.
 */
export function BuscadorFiltros({
  id,
  label,
  buscar,
  filtros,
  valores,
  onCambiar,
  className = "max-w-xl sm:w-full",
}: {
  /** Ancho del buscador (más angosto si la barra lleva varios botones). */
  className?: string
  id: string
  label: string
  buscar: string
  filtros: FiltroBuscador[]
  valores: Valores
  /** Recibe el texto y todos los filtros (vacíos = quitados). */
  onCambiar: (cambio: { buscar: string; valores: Valores }) => void
}) {
  const [open, setOpen] = useState(false)
  const [borrador, setBorrador] = useState<Valores>(valores)
  const firma = JSON.stringify(valores)
  useEffect(() => {
    if (open) setBorrador(JSON.parse(firma) as Valores)
  }, [open, firma])

  const vacios = Object.fromEntries(filtros.map((f) => [f.clave, ""]))
  const syntax: QuerySyntax<Valores> = {
    empty: { ...vacios, search: "" },
    freeText: { key: "texto", field: "search" },
    terms: filtros.map((f) => optionTerm<Valores>(f.termino ?? f.clave, f.clave, f.opciones)),
  }
  const { search: texto, setSearch: setTexto } = useQuerySearch({
    syntax,
    filters: { ...vacios, ...valores, search: buscar },
    applyFilters: (next) => {
      const { search, ...resto } = next
      onCambiar({ buscar: search ?? "", valores: { ...vacios, ...resto } })
    },
  })
  const cuenta = filtros.filter((f) => valores[f.clave]).length

  return (
    <SearchQueryBar
      id={id}
      label={label}
      placeholder="Buscar"
      value={texto}
      onValueChange={setTexto}
      onClearAll={() => {
        onCambiar({ buscar: "", valores: vacios })
        setOpen(false)
      }}
      onClearFilters={() => {
        setBorrador(vacios)
        onCambiar({ buscar, valores: vacios })
      }}
      activeFilterCount={cuenta + (buscar ? 1 : 0)}
      badgeCount={cuenta}
      open={open}
      onOpenChange={setOpen}
      onApply={() => {
        onCambiar({ buscar, valores: { ...vacios, ...borrador } })
        setOpen(false)
      }}
      size="lg"
      className={className}
    >
      <div className="flex flex-col gap-4 px-4">
        {filtros.map((f) => (
          <ComboOpciones
            key={f.clave}
            id={`${id}-${f.clave}`}
            label={f.label}
            value={borrador[f.clave] ?? ""}
            options={f.opciones}
            onChange={(v) => setBorrador((b) => ({ ...b, [f.clave]: v }))}
          />
        ))}
      </div>
    </SearchQueryBar>
  )
}
