import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { XIcon } from "@/components/ui/icons"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import type { FiltrosTiempoEstado } from "@/features/gestion-estudiantil/convivencia/tiempo/hooks/use-filtros-tiempo"
import type { TipoSituacion } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const TIPOS: TipoSituacion[] = ["TIPO_I", "TIPO_II", "TIPO_III"]
const ROTULO_TIPO: Record<TipoSituacion, string> = { TIPO_I: "Tipo I", TIPO_II: "Tipo II", TIPO_III: "Tipo III" }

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
    <Field orientation="vertical" variant="outlined" className="w-60 gap-2">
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

/** Sede, Jornada, Grupo, Año, Períodos y Tipo de situación. Los fijos de la versión van sin «×» y bloqueados. */
export function BarraFiltrosTiempo({ f }: { f: FiltrosTiempoEstado }) {
  const catalogo = useCatalogo("TIPO_SITUACION")
  const opcionesTipo = TIPOS.map((t) => ({ id: t, label: catalogo.find((o) => o.codigo === t)?.label ?? ROTULO_TIPO[t] }))
  const gruposFijos = f.gruposFijos.length > 0
  const tiposFijos = f.tiposFijos.length > 0
  const sinSede = f.elegidos.sedes.length === 0
  const sinAnio = f.elegidos.anos.length === 0

  return (
    <div className="flex flex-wrap items-end gap-3">
      <CampoMultiple id="tiempo-sede" etiqueta="Sede" opciones={f.opciones.sedes} value={f.elegidos.sedes} onChange={f.cambiarSedes} />
      <CampoMultiple
        id="tiempo-jornada"
        etiqueta="Jornada"
        opciones={f.opciones.jornadas}
        value={f.elegidos.jornadas}
        onChange={f.cambiarJornadas}
      />
      <CampoMultiple
        id="tiempo-grupo"
        etiqueta="Grado/Grupo"
        opciones={f.opciones.grupos}
        value={gruposFijos ? f.gruposFijos : f.elegidos.grupos}
        onChange={f.cambiarGrupos}
        disabled={gruposFijos}
      />
      <CampoMultiple
        id="tiempo-ano"
        etiqueta="Año"
        opciones={f.opciones.anos}
        value={f.elegidos.anos}
        onChange={f.cambiarAnos}
        disabled={sinSede}
        placeholder={sinSede ? "Elija una sede" : "Todos"}
      />
      <CampoMultiple
        id="tiempo-periodo-academico"
        etiqueta="Período académico"
        opciones={f.opciones.periodosAcademicos}
        value={f.elegidos.periodosAcademicos}
        onChange={f.cambiarPeriodosAcademicos}
        disabled={sinSede || sinAnio}
        placeholder={sinSede ? "Elija una sede" : sinAnio ? "Elija un año" : "Todos"}
      />
      <CampoMultiple
        id="tiempo-periodo-evaluacion"
        etiqueta="Período de evaluación"
        opciones={f.opciones.periodosEvaluacion}
        value={f.elegidos.periodosEvaluacion}
        onChange={f.cambiarPeriodosEvaluacion}
        disabled={sinSede || sinAnio}
        placeholder={sinSede ? "Elija una sede" : sinAnio ? "Elija un año" : "Todos"}
      />
      <CampoMultiple
        id="tiempo-tipo"
        etiqueta="Tipo de situación"
        opciones={opcionesTipo}
        value={tiposFijos ? f.tiposFijos : f.elegidos.tipos}
        onChange={f.cambiarTipos}
        disabled={tiposFijos}
        fijos={f.tiposFijos}
      />

      {f.hayFiltros && (
        <Button size="sm" type="button" variant="outline" color="neutral" onClick={f.limpiar}>
          <XIcon data-icon="inline-start" />
          Limpiar filtros
        </Button>
      )}
    </div>
  )
}
