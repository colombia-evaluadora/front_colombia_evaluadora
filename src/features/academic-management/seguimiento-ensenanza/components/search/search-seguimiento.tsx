import { DatePicker } from "@/components/date-picker"
import { optionTerm, textTerm } from "@/components/search/query-syntax"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { BarraBusquedaFiltros } from "@/features/gestion-estudiantil/commons/components/barra-busqueda-filtros"
import {
  useSearchFiltros,
  type SearchFiltrosProps,
} from "@/features/gestion-estudiantil/commons/hooks/use-search-filtros"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import {
  PANEL_VACIO,
  type OpcionesSeguimiento,
  type SeguimientoPanel,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"
import { opcionesDelPanel } from "@/features/academic-management/seguimiento-ensenanza/lib/opciones-panel"
import { fechaEscrita, semanaEnCurso } from "@/features/academic-management/seguimiento-ensenanza/lib/semana"

interface Props extends SearchFiltrosProps<SeguimientoPanel> {
  opciones: OpcionesSeguimiento
}

/** Buscador del tablero (A.3.LIS.1): Responsable de enseñanza y el panel de filtros. */
export function SearchSeguimiento(props: Props) {
  const { opciones } = props
  const s = useSearchFiltros<SeguimientoPanel>({
    ...props,
    vacios: PANEL_VACIO,
    terms: [
      optionTerm("sede", "sede", opciones.sedes),
      optionTerm("jornada", "jornada", opciones.jornadas),
      optionTerm("grupo", "grupo", opciones.grupos),
      optionTerm("area", "asignatura", opciones.asignaturas),
      optionTerm("periodo", "periodo", opciones.periodos),
      textTerm("desde", "desde", { format: formatDate, parse: fechaEscrita }),
      textTerm("hasta", "hasta", { format: formatDate, parse: fechaEscrita }),
    ],
  })
  const { draft, setDraft } = s
  const disponibles = opcionesDelPanel(opciones, draft)
  const semana = semanaEnCurso()

  return (
    <BarraBusquedaFiltros id="seguimiento-search" placeholder="Buscar por Responsable de enseñanza" estado={s}>
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 px-4 md:grid-cols-3">
        <Combo
          id="seguimiento-sede"
          label="Sede"
          value={draft.sede}
          options={disponibles.sedes}
          onChange={(sede) => setDraft({ ...draft, sede, jornada: "", grupo: "", periodo: "" })}
        />
        <Combo
          id="seguimiento-jornada"
          label="Jornada"
          value={draft.jornada}
          options={disponibles.jornadas}
          onChange={(jornada) => setDraft({ ...draft, jornada, grupo: "" })}
        />
        <Combo
          id="seguimiento-grupo"
          label="Grado/Grupo"
          value={draft.grupo}
          options={disponibles.grupos}
          onChange={(grupo) => setDraft({ ...draft, grupo })}
        />
        <Combo
          id="seguimiento-area"
          label="Área"
          value={draft.asignatura}
          options={disponibles.asignaturas}
          onChange={(asignatura) => setDraft({ ...draft, asignatura })}
        />
        <Combo
          id="seguimiento-periodo"
          label="Período de evaluación"
          value={draft.periodo}
          options={disponibles.periodos}
          onChange={(periodo) => setDraft({ ...draft, periodo })}
        />
        <div className="hidden md:block" />
        <Field orientation="vertical" variant="outlined" className="gap-2">
          <FieldLabel htmlFor="seguimiento-desde">Desde</FieldLabel>
          <DatePicker
            id="seguimiento-desde"
            value={parseDateValue(draft.desde)}
            maxDate={draft.hasta ? parseDateValue(draft.hasta) : undefined}
            onChange={(d) => setDraft({ ...draft, desde: formatDateValue(d) })}
          />
        </Field>
        <Field orientation="vertical" variant="outlined" className="gap-2">
          <FieldLabel htmlFor="seguimiento-hasta">Hasta</FieldLabel>
          <DatePicker
            id="seguimiento-hasta"
            value={parseDateValue(draft.hasta)}
            minDate={draft.desde ? parseDateValue(draft.desde) : undefined}
            onChange={(d) => setDraft({ ...draft, hasta: formatDateValue(d) })}
          />
        </Field>
        <FieldDescription className="md:col-span-3">
          Sin fechas se muestra la semana en curso ({formatDate(semana.desde)} – {formatDate(semana.hasta)}).
        </FieldDescription>
      </div>
    </BarraBusquedaFiltros>
  )
}
