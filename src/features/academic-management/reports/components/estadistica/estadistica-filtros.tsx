import { SelectOpciones, type OpcionSelect } from "@/components/select-opciones"
import { Field, FieldLabel } from "@/components/ui/field"

import type { EstadisticaSearch } from "@/features/academic-management/reports/api/schema"
import type { OpcionEstadistica } from "@/features/academic-management/reports/api/types/estadistica"
import type { OpcionesEstadistica } from "@/features/academic-management/reports/hooks/use-estadistica-opciones"
import type { ContextoEstadistica } from "@/features/academic-management/reports/hooks/use-estadistica-search"
import { FiltroMultiple } from "@/features/inicio/components/desglose/filtro-multiple"

interface Props {
  opciones: OpcionesEstadistica
  search: EstadisticaSearch
  onContexto: (cambios: ContextoEstadistica) => void
  onPeriodos: (ids: number[]) => void
  onGrupos: (ids: number[]) => void
  onCambio: (cambios: Partial<EstadisticaSearch>) => void
}

const aSelect = (opciones: OpcionEstadistica[]): OpcionSelect[] =>
  opciones.map((o) => ({ value: String(o.id), label: o.nombre }))

/** Filtros de la Estadística: contexto (si el rol lo tiene), períodos de evaluación, grupos, agrupación y forma de mostrar. */
export function EstadisticaFiltros({ opciones, search, onContexto, onPeriodos, onGrupos, onCambio }: Props) {
  const { agrupar, forma } = opciones

  return (
    <div className="flex flex-col gap-4">
      {opciones.establecimientos.length > 0 && (
        <div className="w-full sm:w-md">
          <FiltroMultiple
            id="estadistica-establecimiento"
            rotulo="Establecimiento"
            opciones={opciones.establecimientos}
            valor={search.establecimientos ?? []}
            onChange={(ids) => onContexto({ establecimientos: ids, sedes: undefined, anio: search.anio, jornadas: undefined, academicos: undefined })}
          />
        </div>
      )}

      {opciones.hayContexto && (
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:w-64">
            <FiltroMultiple
              id="estadistica-sede"
              rotulo="Sede"
              vacio="Todas"
              opciones={opciones.sedes}
              valor={search.sedes ?? []}
              onChange={(ids) => onContexto({ sedes: ids, anio: search.anio })}
            />
          </div>
          <Field variant="outlined" className="w-full sm:w-32">
            <FieldLabel htmlFor="estadistica-anio">Año</FieldLabel>
            <SelectOpciones
              id="estadistica-anio"
              opciones={aSelect(opciones.anios)}
              value={search.anio != null ? String(search.anio) : ""}
              placeholder="Seleccione un año"
              onValueChange={(v) => v && onContexto({ sedes: search.sedes, anio: Number(v) })}
            />
          </Field>
          <div className="w-full sm:w-56">
            <FiltroMultiple
              id="estadistica-jornada"
              rotulo="Jornada"
              vacio="Todas"
              opciones={opciones.jornadas}
              valor={search.jornadas ?? []}
              onChange={(ids) => onContexto({ sedes: search.sedes, anio: search.anio, jornadas: ids })}
            />
          </div>
          <div className="w-full sm:w-80">
            <FiltroMultiple
              id="estadistica-academicos"
              rotulo="Período académico"
              opciones={opciones.academicos}
              valor={search.academicos ?? []}
              onChange={(ids) =>
                onContexto({ sedes: search.sedes, anio: search.anio, jornadas: search.jornadas, academicos: ids })
              }
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-full sm:w-64">
          <FiltroMultiple
            id="estadistica-periodos"
            rotulo="Períodos de evaluación"
            obligatorio
            vacio="Seleccione"
            opciones={opciones.periodos.map((p) => ({ id: p.id, nombre: p.nombre }))}
            valor={opciones.periodosElegidos}
            onChange={onPeriodos}
          />
        </div>
        <div className="w-full sm:w-80">
          <FiltroMultiple
            id="estadistica-grupos"
            rotulo="Grados/Grupos"
            obligatorio
            vacio="Seleccione"
            opciones={opciones.grupos.map((g) => ({ id: g.id, nombre: g.nombre }))}
            valor={opciones.gruposElegidos}
            onChange={onGrupos}
          />
        </div>
        <Field variant="outlined" className="w-full sm:w-56">
          <FieldLabel htmlFor="estadistica-agrupar">Agrupar por</FieldLabel>
          <SelectOpciones
            id="estadistica-agrupar"
            opciones={opciones.agruparPor.map((o) => ({ value: o.valor ?? "", label: o.nombre }))}
            value={agrupar?.valor ?? ""}
            onValueChange={(v) => v && onCambio({ agrupar: v, niveles: undefined })}
          />
        </Field>
        <Field variant="outlined" className="w-full sm:w-56">
          <FieldLabel htmlFor="estadistica-mostrar">Mostrar</FieldLabel>
          <SelectOpciones
            id="estadistica-mostrar"
            opciones={opciones.mostrar.map((o) => ({ value: o.valor ?? "", label: o.nombre }))}
            value={forma?.valor ?? ""}
            onValueChange={(v) => v && onCambio({ mostrar: v })}
          />
        </Field>
      </div>
    </div>
  )
}
