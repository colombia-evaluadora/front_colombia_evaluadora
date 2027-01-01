import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
} from "@/components/ui/combobox"
import { Field, FieldLabel } from "@/components/ui/field"
import { useDocenteGradoAsignaturaQuery } from "@/features/planeador/api/query/use-docente-grado-asignatura-query"
import { useDocenteGruposQuery } from "@/features/planeador/api/query/use-docente-grupos-query"
import { usePlaneadorPeriodosEvaluacionQuery } from "@/features/planeador/api/query/use-planeador-periodos-evaluacion-query"
import { useUnidadesQuery } from "@/features/planeador/api/query/use-unidades-query"
import type { PlaneadorFiltersFormInput } from "@/features/planeador/api/schema"

export type CampoFiltroActividad = "grupo" | "area" | "secuencia" | "periodoEval"

export interface CamposFiltroActividadProps {
  valores: Pick<PlaneadorFiltersFormInput, CampoFiltroActividad>
  onChange: (campo: CampoFiltroActividad, valor: string) => void
}

/** Filtros propios del listado de actividades (§5); las opciones salen de la carga del alcance vigente. */
export function CamposFiltroActividad({
  valores,
  onChange,
  rotuloUnidad,
  rotuloArea,
}: CamposFiltroActividadProps & { rotuloUnidad?: string; rotuloArea?: string }) {
  const { data: grupos = [] } = useDocenteGruposQuery()
  const { data: pares = [] } = useDocenteGradoAsignaturaQuery()
  const { data: unidades } = useUnidadesQuery()
  const { data: periodos = [] } = usePlaneadorPeriodosEvaluacionQuery()

  const campos: { campo: CampoFiltroActividad; etiqueta: string; opciones: [string, string][] }[] = [
    {
      campo: "grupo",
      etiqueta: "Grado/Grupo",
      opciones: grupos.map((g) => [String(g.grupoId), g.etiqueta ?? `${g.gradoNombre}-${g.grupoCodigo}`]),
    },
    {
      campo: "area",
      etiqueta: rotuloArea ?? "Asignatura",
      opciones: [...new Map(pares.map((p) => [String(p.asignaturaId), p.asignaturaNombre]))],
    },
    {
      campo: "secuencia",
      etiqueta: rotuloUnidad ?? "Unidad temática",
      opciones: (unidades?.rows ?? []).map((u) => [String(u.id), u.nombre]),
    },
    {
      campo: "periodoEval",
      etiqueta: "Período de Evaluación",
      opciones: periodos.map((p) => [String(p.id), p.nombre]),
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3">
      {campos.map(({ campo, etiqueta, opciones }) => (
        <Field key={campo} orientation="vertical" variant="outlined" className="gap-2">
          <FieldLabel htmlFor={campo}>{etiqueta}</FieldLabel>
          <ComboboxField
            items={Object.fromEntries(opciones)}
            value={valores[campo] ?? ""}
            onValueChange={(valor) => onChange(campo, valor ?? "")}
          >
            <ComboboxFieldTrigger id={campo} size="sm" className="w-full">
              <ComboboxFieldValue placeholder="Todos" />
            </ComboboxFieldTrigger>
            <ComboboxFieldContent>
              <ComboboxGroup>
                <ComboboxFieldItem value="">Todos</ComboboxFieldItem>
                {opciones.map(([value, label]) => (
                  <ComboboxFieldItem key={value} value={value}>
                    {label}
                  </ComboboxFieldItem>
                ))}
              </ComboboxGroup>
            </ComboboxFieldContent>
          </ComboboxField>
        </Field>
      ))}
    </div>
  )
}
