import { useState } from "react"

import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"

import { useAniosGeQuery } from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"
import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"

export interface FiltrosInformeValores {
  sede: string
  anio: string
  grado: string
}

type FiltrosTexto = FiltrosInformeValores & { q: string }

interface FiltrosInformeProps {
  filtros: FiltrosInformeValores
  /** Rol de sede: la sede es obligatoria y no se limpia. */
  deSede: boolean
  sedeInicial: number | null
  sedes: Opcion[]
  grados: Opcion[]
  onAplicar: (filtros: FiltrosInformeValores) => void
}

const aniosDe = (rows: { anio: number }[] = []): Opcion[] => rows.map((a) => ({ value: String(a.anio), label: String(a.anio) }))

/** Sede, Año y Grado del informe en el panel de filtros avanzados. */
export function FiltrosInforme({ filtros, deSede, sedeInicial, sedes, grados, onAplicar }: FiltrosInformeProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filtros)
  const anios = aniosDe(useAniosGeQuery(filtros.sede ? Number(filtros.sede) : sedeInicial).data)
  const aniosDraft = aniosDe(useAniosGeQuery(draft.sede ? Number(draft.sede) : sedeInicial).data)
  const vacios = (): FiltrosInformeValores => ({ sede: deSede ? filtros.sede : "", anio: "", grado: "" })

  const syntax: QuerySyntax<FiltrosTexto> = {
    empty: { ...vacios(), q: "" },
    freeText: { key: "texto", field: "q" },
    terms: [
      ...(deSede ? [] : [optionTerm<FiltrosTexto>("sede", "sede", sedes)]),
      optionTerm<FiltrosTexto>("año", "anio", anios),
      optionTerm<FiltrosTexto>("grado", "grado", grados),
    ],
  }
  const { search, setSearch } = useQuerySearch({
    syntax,
    filters: { ...filtros, q: "" },
    applyFilters: ({ sede, anio, grado }) => onAplicar({ sede, anio, grado }),
  })

  const activeFilterCount = [filtros.anio, filtros.grado, deSede ? "" : filtros.sede].filter(Boolean).length
  const set = (patch: Partial<FiltrosInformeValores>) => setDraft((d) => ({ ...d, ...patch }))

  function handleOpenChange(next: boolean) {
    if (next) setDraft(filtros)
    setOpen(next)
  }

  function handleApply() {
    onAplicar(draft)
    setOpen(false)
  }

  function handleClearFilters() {
    const next = vacios()
    setDraft(next)
    onAplicar(next)
  }

  function handleClearAll() {
    onAplicar(vacios())
    setSearch("")
    setOpen(false)
  }

  return (
    <SearchQueryBar
      id="informe-inclusion-search"
      placeholder="Buscar por sede, año o grado"
      value={search}
      onValueChange={setSearch}
      onClearAll={handleClearAll}
      onClearFilters={handleClearFilters}
      activeFilterCount={activeFilterCount}
      badgeCount={activeFilterCount}
      open={open}
      onOpenChange={handleOpenChange}
      onApply={handleApply}
      size="sm"
    >
      <div className="flex flex-col gap-3 px-4">
        <Combo
          id="inf-sede"
          label="Sede"
          todos={deSede ? false : "Todos"}
          value={draft.sede}
          options={sedes}
          onChange={(v) => set({ sede: v, anio: "" })}
        />
        <div className="grid grid-cols-2 gap-3">
          <Combo id="inf-anio" label="Año" value={draft.anio} options={aniosDraft} onChange={(v) => set({ anio: v })} />
          <Combo id="inf-grado" label="Grado" value={draft.grado} options={grados} onChange={(v) => set({ grado: v })} />
        </div>
      </div>
    </SearchQueryBar>
  )
}
