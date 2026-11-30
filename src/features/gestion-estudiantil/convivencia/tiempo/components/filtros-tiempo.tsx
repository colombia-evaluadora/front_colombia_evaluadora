import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { LockIcon, XIcon } from "@/components/ui/icons"
import { SelectOpciones } from "@/components/select-opciones"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import type { FiltrosTiempoEstado } from "@/features/gestion-estudiantil/convivencia/tiempo/hooks/use-filtros-tiempo"
import type { TipoSituacion } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const TIPOS: TipoSituacion[] = ["TIPO_I", "TIPO_II", "TIPO_III"]
const ROTULO_TIPO: Record<TipoSituacion, string> = { TIPO_I: "Tipo I", TIPO_II: "Tipo II", TIPO_III: "Tipo III" }

interface CampoProps {
  id: string
  etiqueta: string
  opciones: Array<{ value: string; label: string }>
  value: string[]
  onChange: (v: string[]) => void
  disabled?: boolean
  placeholder?: string
}

function CampoMultiple({ id, etiqueta, opciones, value, onChange, disabled, placeholder = "Todos" }: CampoProps) {
  return (
    <Field orientation="vertical" variant="outlined" className="w-52 gap-2">
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <SelectOpciones
        multiple
        id={id}
        size="sm"
        opciones={opciones}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
      />
    </Field>
  )
}

/** Sede, Jornada, Grupo, Año, Período y Tipo de situación (chips). Los fijos de la versión van con candado. */
export function BarraFiltrosTiempo({ f }: { f: FiltrosTiempoEstado }) {
  const tipos = useCatalogo("TIPO_SITUACION")
  const rotulo = (t: TipoSituacion) => tipos.find((o) => o.codigo === t)?.label ?? ROTULO_TIPO[t]
  const gruposFijos = f.gruposFijos.length > 0
  const tiposFijos = f.tiposFijos.length > 0
  const sinSede = f.elegidos.sedes.length === 0
  const sinAnio = f.elegidos.anos.length === 0

  return (
    <div className="flex flex-wrap items-end gap-3">
      <CampoMultiple
        id="tiempo-sede"
        etiqueta="Sede"
        opciones={f.opciones.sedes}
        value={f.elegidos.sedes.map(String)}
        onChange={f.cambiarSedes}
      />
      <CampoMultiple
        id="tiempo-jornada"
        etiqueta="Jornada"
        opciones={f.opciones.jornadas}
        value={f.elegidos.jornadas.map(String)}
        onChange={f.cambiarJornadas}
      />
      <CampoMultiple
        id="tiempo-grupo"
        etiqueta="Grado/Grupo"
        opciones={f.opciones.grupos}
        value={(gruposFijos ? f.gruposFijos : f.elegidos.grupos).map(String)}
        onChange={f.cambiarGrupos}
        disabled={gruposFijos}
      />
      <CampoMultiple
        id="tiempo-ano"
        etiqueta="Año"
        opciones={f.opciones.anos}
        value={f.elegidos.anos.map(String)}
        onChange={f.cambiarAnos}
        disabled={sinSede}
        placeholder={sinSede ? "Elija una sede" : "Todos"}
      />
      <CampoMultiple
        id="tiempo-periodo"
        etiqueta="Período de evaluación"
        opciones={f.opciones.periodos}
        value={f.elegidos.periodosEvaluacion.map(String)}
        onChange={f.cambiarPeriodos}
        disabled={sinSede || sinAnio}
        placeholder={sinSede ? "Elija una sede" : sinAnio ? "Elija un año" : "Todos"}
      />

      <div className="flex items-center gap-2 pb-1" role="group" aria-label="Tipo de situación">
        {TIPOS.map((t) => {
          const activo = tiposFijos ? f.tiposFijos.includes(t) : f.elegidos.tipos.includes(t)
          return (
            <Button
              key={t}
              size="sm"
              type="button"
              variant={activo ? "soft" : "outline"}
              color={activo ? "primary" : "neutral"}
              aria-pressed={activo}
              disabled={tiposFijos}
              onClick={() => f.alternarTipo(t)}
            >
              {tiposFijos && activo && <LockIcon data-icon="inline-start" />}
              {rotulo(t)}
            </Button>
          )
        })}
      </div>

      {f.hayFiltros && (
        <Button size="sm" type="button" variant="outline" color="neutral" onClick={f.limpiar}>
          <XIcon data-icon="inline-start" />
          Limpiar filtros
        </Button>
      )}
    </div>
  )
}
