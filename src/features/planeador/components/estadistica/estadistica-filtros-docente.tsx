import { SelectOpciones } from "@/components/select-opciones"
import { Field, FieldLabel } from "@/components/ui/field"

import type { OpcionEstadistica } from "@/features/academic-management/reports/api/types/estadistica"
import { CampoBloqueado } from "@/features/administration/criterios-prioridad/components/criterio-campos"
import { FiltroMultiple } from "@/features/inicio/components/desglose/filtro-multiple"

interface Props {
  periodos: OpcionEstadistica[]
  grupos: OpcionEstadistica[]
  periodosElegidos: number[]
  gruposElegidos: number[]
  agrupar: string
  mostrar: OpcionEstadistica[]
  mostrarElegido: string
  onPeriodos: (ids: number[]) => void
  onGrupos: (ids: number[]) => void
  onMostrar: (valor: string) => void
}

/** Filtros de «Estadística de mis actividades»: períodos y grupos obligatorios, «Agrupar por» fijo y «Mostrar». */
export function EstadisticaFiltrosDocente({
  periodos,
  grupos,
  periodosElegidos,
  gruposElegidos,
  agrupar,
  mostrar,
  mostrarElegido,
  onPeriodos,
  onGrupos,
  onMostrar,
}: Props) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="w-full sm:w-64">
        <FiltroMultiple
          id="planeador-estadistica-periodos"
          rotulo="Períodos de evaluación"
          obligatorio
          vacio="Seleccione"
          opciones={periodos.map((p) => ({ id: p.id, nombre: p.nombre }))}
          valor={periodosElegidos}
          onChange={onPeriodos}
        />
      </div>
      <div className="w-full sm:w-80">
        <FiltroMultiple
          id="planeador-estadistica-grupos"
          rotulo="Grados/Grupos"
          obligatorio
          vacio="Seleccione"
          opciones={grupos.map((g) => ({ id: g.id, nombre: g.nombre }))}
          valor={gruposElegidos}
          onChange={onGrupos}
        />
      </div>
      <CampoBloqueado label="Agrupar por" valor={agrupar} className="w-full sm:w-56" />
      <Field variant="outlined" className="w-full sm:w-56">
        <FieldLabel htmlFor="planeador-estadistica-mostrar">Mostrar</FieldLabel>
        <SelectOpciones
          id="planeador-estadistica-mostrar"
          opciones={mostrar.map((o) => ({ value: o.valor ?? "", label: o.nombre }))}
          value={mostrarElegido}
          onValueChange={(v) => v && onMostrar(v)}
        />
      </Field>
    </div>
  )
}
