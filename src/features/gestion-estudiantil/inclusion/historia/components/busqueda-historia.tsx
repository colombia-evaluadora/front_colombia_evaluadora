import { useCallback, useState } from "react"

import { optionTerm } from "@/components/search/query-syntax"

import { useOpcionesGrupos } from "@/features/gestion-estudiantil/commons/api/use-opciones-grupos"
import { BarraBusquedaFiltros } from "@/features/gestion-estudiantil/commons/components/barra-busqueda-filtros"
import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useSearchFiltros } from "@/features/gestion-estudiantil/commons/hooks/use-search-filtros"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import { FILTROS_VACIOS, type HistoriaFiltros } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import { historiaKeys } from "@/features/gestion-estudiantil/inclusion/historia/api/use-historia-query"

const CON_FALTANTES: Opcion[] = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
]

interface Props {
  search: string
  filtros: HistoriaFiltros
  onSearch: (v: string) => void
  onFiltros: (f: HistoriaFiltros) => void
  grados: Opcion[]
  custodios: Opcion[]
}

/** G.4.HIS.1: «Buscar por estudiante», chips de Sede y Jornada y filtros de Grado, Responsable de custodia y Con faltantes. */
export function BusquedaHistoria({ search, filtros, onSearch, onFiltros, grados, custodios }: Props) {
  const [sedeBorrador, setSedeBorrador] = useState(filtros.sede)
  const opciones = useOpcionesGrupos(historiaKeys.all, sedeBorrador, "")
  const onDraftChange = useCallback((d: HistoriaFiltros) => setSedeBorrador(d.sede), [])
  const s = useSearchFiltros<HistoriaFiltros>({
    search,
    onSearchChange: onSearch,
    filters: filtros,
    applyFilters: onFiltros,
    onClearAll: () => {
      onSearch("")
      onFiltros(FILTROS_VACIOS)
    },
    onDraftChange,
    vacios: FILTROS_VACIOS,
    terms: [
      optionTerm("sede", "sede", opciones.sedeOpciones),
      optionTerm("jornada", "jornada", opciones.jornadaOpciones),
      optionTerm("grado", "grado", grados),
      optionTerm("responsable", "custodia", custodios),
      optionTerm("faltantes", "faltantes", CON_FALTANTES),
    ],
  })
  const { draft, setDraft } = s

  return (
    <BarraBusquedaFiltros id="historia-search" placeholder="Buscar por estudiante" estado={s}>
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 px-4 md:grid-cols-3">
        <Combo id="his-sede" label="Sede" value={draft.sede} options={opciones.sedeOpciones} onChange={(sede) => setDraft({ ...draft, sede, jornada: "" })} />
        <Combo
          id="his-jornada"
          label="Jornada"
          value={draft.jornada}
          options={opciones.jornadaOpciones}
          disabled={!draft.sede}
          placeholder={draft.sede ? "Todos" : "Elija una sede primero"}
          onChange={(jornada) => setDraft({ ...draft, jornada })}
        />
        <Combo id="his-grado" label="Grado" value={draft.grado} options={grados} onChange={(grado) => setDraft({ ...draft, grado })} />
        <Combo id="his-custodia" label="Responsable de custodia" value={draft.custodia} options={custodios} onChange={(custodia) => setDraft({ ...draft, custodia })} />
        <Combo id="his-faltantes" label="Con faltantes" value={draft.faltantes} options={CON_FALTANTES} onChange={(faltantes) => setDraft({ ...draft, faltantes })} />
      </div>
    </BarraBusquedaFiltros>
  )
}
