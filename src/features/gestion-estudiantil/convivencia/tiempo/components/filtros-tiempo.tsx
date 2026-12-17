import { useState } from "react"

import { Field, FieldLabel } from "@/components/ui/field"
import { optionsTerm, type QueryOption, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import type { FiltrosTiempoEstado, OpcionId } from "@/features/gestion-estudiantil/convivencia/tiempo/hooks/use-filtros-tiempo"
import { FILTROS_TIEMPO_VACIOS, type FiltrosTiempo, type TipoSituacion } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const TIPOS: TipoSituacion[] = ["TIPO_I", "TIPO_II", "TIPO_III"]
const ROTULO_TIPO: Record<TipoSituacion, string> = { TIPO_I: "Tipo I", TIPO_II: "Tipo II", TIPO_III: "Tipo III" }

/** Los filtros como texto de la barra (`sede:(…)`); sin búsqueda libre propia. */
type FiltrosTexto = { [K in keyof FiltrosTiempo]: string[] } & { q: string }

const aTexto = (f: FiltrosTiempo): FiltrosTexto => ({
  q: "",
  sedes: f.sedes.map(String),
  jornadas: f.jornadas.map(String),
  grupos: f.grupos.map(String),
  anos: f.anos.map(String),
  periodosAcademicos: f.periodosAcademicos.map(String),
  periodosEvaluacion: f.periodosEvaluacion.map(String),
  tipos: [...f.tipos],
})

const aNumeros = (v: string[]) => v.map(Number).filter((n) => !Number.isNaN(n))

const deTexto = (t: FiltrosTexto): FiltrosTiempo => ({
  sedes: aNumeros(t.sedes),
  jornadas: aNumeros(t.jornadas),
  grupos: aNumeros(t.grupos),
  anos: aNumeros(t.anos),
  periodosAcademicos: aNumeros(t.periodosAcademicos),
  periodosEvaluacion: aNumeros(t.periodosEvaluacion),
  tipos: t.tipos as TipoSituacion[],
})

const aOpciones = (o: Array<{ id: string | number; label: string }>): QueryOption[] =>
  o.map((x) => ({ value: String(x.id), label: x.label }))

interface CampoProps<T extends string | number> {
  id: string
  etiqueta: string
  opciones: Array<{ id: T; label: string }>
  value: T[]
  onChange: (v: T[]) => void
  disabled?: boolean
  placeholder?: string
  fijos?: T[]
}

/** Selector múltiple con chips (componente común de selección múltiple, CLAUDE.md §13). */
function CampoMultiple<T extends string | number>({
  id,
  etiqueta,
  opciones,
  value,
  onChange,
  disabled,
  placeholder = "Todos",
  fijos,
}: CampoProps<T>) {
  return (
    <Field orientation="vertical" variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <SubjectsMultiSelect
        id={id}
        options={opciones}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        emptyMessage="Sin opciones."
        fijos={fijos}
      />
    </Field>
  )
}

/** Sede, Jornada, Grupo, Año, Períodos y Tipo de situación en el panel de filtros. Los fijos de la versión van bloqueados. */
export function BarraFiltrosTiempo({ f }: { f: FiltrosTiempoEstado }) {
  const [open, setOpen] = useState(false)
  const catalogo = useCatalogo("TIPO_SITUACION")
  const opcionesTipo = TIPOS.map((t) => ({ id: t, label: catalogo.find((o) => o.codigo === t)?.label ?? ROTULO_TIPO[t] }))
  const gruposFijos = f.gruposFijos.length > 0
  const tiposFijos = f.tiposFijos.length > 0
  const b = f.borrador
  const sinSede = b.sedes.length === 0
  const sinAnio = b.anos.length === 0
  const placeholderPeriodo = sinSede ? "Elija una sede" : sinAnio ? "Elija un año" : "Todos"

  const termino = (clave: string, campo: keyof FiltrosTiempo, opciones: OpcionId[] | typeof opcionesTipo) =>
    optionsTerm<FiltrosTexto>(clave, campo, aOpciones(opciones))
  const syntax: QuerySyntax<FiltrosTexto> = {
    empty: aTexto(FILTROS_TIEMPO_VACIOS),
    freeText: { key: "texto", field: "q" },
    terms: [
      termino("sede", "sedes", f.opciones.sedes),
      termino("jornada", "jornadas", f.opciones.jornadas),
      ...(gruposFijos ? [] : [termino("grupo", "grupos", f.opciones.grupos)]),
      termino("año", "anos", f.opciones.anos),
      termino("periodo-academico", "periodosAcademicos", f.opciones.periodosAcademicos),
      termino("periodo-evaluacion", "periodosEvaluacion", f.opciones.periodosEvaluacion),
      ...(tiposFijos ? [] : [termino("tipo", "tipos", opcionesTipo)]),
    ],
  }
  const { search, setSearch } = useQuerySearch({
    syntax,
    filters: aTexto(f.elegidos),
    // Con el panel abierto las opciones son las del borrador: la barra no aplica nada hasta cerrarlo.
    applyFilters: (t) => {
      if (!open) f.aplicar(deTexto(t))
    },
  })

  function handleOpenChange(next: boolean) {
    f.reiniciarBorrador()
    setOpen(next)
  }

  function handleApply() {
    f.aplicar(f.borrador)
    setOpen(false)
  }

  function handleClearAll() {
    f.aplicar(FILTROS_TIEMPO_VACIOS)
    setSearch("")
    setOpen(false)
  }

  return (
    <SearchQueryBar
      id="tiempo-search"
      placeholder="Buscar por sede, jornada, grupo o período"
      value={search}
      onValueChange={setSearch}
      onClearAll={handleClearAll}
      onClearFilters={() => f.aplicar(FILTROS_TIEMPO_VACIOS)}
      activeFilterCount={f.cantidadFiltros}
      badgeCount={f.cantidadFiltros}
      open={open}
      onOpenChange={handleOpenChange}
      onApply={handleApply}
    >
      <div className="flex flex-col gap-3 px-4">
        <CampoMultiple id="tiempo-sede" etiqueta="Sede" opciones={f.opciones.sedes} value={b.sedes} onChange={f.cambiarSedes} />
        <div className="grid grid-cols-2 gap-3">
          <CampoMultiple id="tiempo-jornada" etiqueta="Jornada" opciones={f.opciones.jornadas} value={b.jornadas} onChange={f.cambiarJornadas} />
          <CampoMultiple
            id="tiempo-grupo"
            etiqueta="Grado/Grupo"
            opciones={f.opciones.grupos}
            value={gruposFijos ? f.gruposFijos : b.grupos}
            onChange={f.cambiarGrupos}
            disabled={gruposFijos}
          />
        </div>
        <CampoMultiple
          id="tiempo-ano"
          etiqueta="Año"
          opciones={f.opciones.anos}
          value={b.anos}
          onChange={f.cambiarAnos}
          disabled={sinSede}
          placeholder={sinSede ? "Elija una sede" : "Todos"}
        />
        <div className="grid grid-cols-2 gap-3">
          <CampoMultiple
            id="tiempo-periodo-academico"
            etiqueta="Período académico"
            opciones={f.opciones.periodosAcademicos}
            value={b.periodosAcademicos}
            onChange={f.cambiarPeriodosAcademicos}
            disabled={sinSede || sinAnio}
            placeholder={placeholderPeriodo}
          />
          <CampoMultiple
            id="tiempo-periodo-evaluacion"
            etiqueta="Período de evaluación"
            opciones={f.opciones.periodosEvaluacion}
            value={b.periodosEvaluacion}
            onChange={f.cambiarPeriodosEvaluacion}
            disabled={sinSede || sinAnio}
            placeholder={placeholderPeriodo}
          />
        </div>
        <CampoMultiple
          id="tiempo-tipo"
          etiqueta="Tipo de situación"
          opciones={opcionesTipo}
          value={tiposFijos ? f.tiposFijos : b.tipos}
          onChange={f.cambiarTipos}
          disabled={tiposFijos}
          fijos={f.tiposFijos}
        />
      </div>
    </SearchQueryBar>
  )
}
