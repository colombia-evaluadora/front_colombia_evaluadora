import type { ReactNode } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap } from "@/lib/catalog-options"

import type { NotaCriterio } from "@/features/planeador/api/types/calificacion"
import type { InstrumentoActividad, InstrumentoNivel } from "@/features/planeador/api/types/planilla"
import { CampoValorNumerico } from "@/features/planeador/components/planilla/campo-valor-numerico"
import {
  criteriosDeEscala,
  escalaEsCualitativa,
  notaDe,
  quitarNota,
  resolverInstrumentoEfectivo,
  setNota,
} from "@/features/planeador/components/planilla/instrumento-grading-fields"

/** Una columna de la planilla: un criterio, ítem o valor del instrumento de la actividad. */
export interface ColumnaCriterio {
  id: string
  titulo: string
  maximo: string | null
  render: (notas: NotaCriterio[], onChange: (next: NotaCriterio[]) => void, disabled: boolean) => ReactNode
}

function formatoMax(valor: number): string {
  return valor.toFixed(1).replace(".", ",")
}

function SelectorNivel({
  niveles,
  nivelId,
  disabled,
  onSelect,
}: {
  niveles: InstrumentoNivel[]
  nivelId: number | undefined
  disabled: boolean
  onSelect: (nivel: InstrumentoNivel) => void
}) {
  const etiqueta = (n: InstrumentoNivel) => `${n.etiqueta || n.descripcion} · ${n.ponderacion}`
  const items = toSelectItemsMap(niveles.map((n) => ({ value: n.pk, label: etiqueta(n) })))
  return (
    <Select
      items={items}
      value={nivelId != null ? String(nivelId) : null}
      disabled={disabled}
      onValueChange={(v) => {
        const nivel = niveles.find((n) => String(n.pk) === v)
        if (nivel) onSelect(nivel)
      }}
    >
      <SelectTrigger className="min-w-32" aria-label="Nivel">
        <SelectValue placeholder="Elegir" />
      </SelectTrigger>
      <SelectContent>
        {niveles.map((n) => (
          <SelectItem key={n.pk} value={String(n.pk)}>
            <span className="flex flex-col">
              <span className="font-semibold">{etiqueta(n)}</span>
              {n.etiqueta && n.descripcion && <span className="text-muted-foreground text-xs">{n.descripcion}</span>}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function maximoNiveles(niveles: InstrumentoNivel[] | null | undefined): string | null {
  return niveles?.length ? String(Math.max(...niveles.map((n) => n.ponderacion))) : null
}

/** Las columnas salen del instrumento que ya carga el feature, no son fijas. */
export function columnasDeInstrumento(instrumento: InstrumentoActividad | undefined): ColumnaCriterio[] {
  if (!instrumento?.instrumento) return []
  const efectivo = resolverInstrumentoEfectivo(instrumento)

  if (efectivo.tipo === "RUBRICA") {
    return efectivo.definicion.map((c) => ({
      id: `rubrica-${c.pk}`,
      titulo: c.nombre,
      maximo: maximoNiveles(c.niveles),
      render: (notas, onChange, disabled) => (
        <SelectorNivel
          niveles={c.niveles}
          nivelId={notaDe(notas, c.pk)?.nivelId}
          disabled={disabled}
          onSelect={(n) => onChange(setNota(notas, c.pk, n.ponderacion, n.pk))}
        />
      ),
    }))
  }

  if (efectivo.tipo === "LISTA_COTEJO") {
    return efectivo.definicion.map((item) => ({
      id: `cotejo-${item.pk}`,
      titulo: item.descripcion,
      maximo: null,
      render: (notas, onChange, disabled) => (
        <label className="flex items-center justify-center gap-1.5 text-xs">
          <Checkbox
            checked={notaDe(notas, item.pk) !== undefined}
            disabled={disabled}
            onCheckedChange={(next) => onChange(next === true ? setNota(notas, item.pk, 100) : quitarNota(notas, item.pk))}
          />
          Cumple
        </label>
      ),
    }))
  }

  if (efectivo.tipo === "ESCALA_VALORACION") {
    const criterios = criteriosDeEscala(efectivo.definicion)
    const cualitativa = escalaEsCualitativa(efectivo.definicion)
    return criterios.map((c, index) => ({
      id: `escala-${index}`,
      titulo: c.nombre || "Valoración",
      maximo: cualitativa ? maximoNiveles(c.niveles) : c.valorMax != null ? formatoMax(c.valorMax) : null,
      render: (notas, onChange, disabled) =>
        cualitativa ? (
          <SelectorNivel
            niveles={c.niveles}
            nivelId={notaDe(notas, index)?.nivelId}
            disabled={disabled}
            onSelect={(n) => onChange(setNota(notas, index, n.ponderacion, n.pk))}
          />
        ) : (
          <CampoValorNumerico
            label={c.nombre || "Valor"}
            min={c.valorMin ?? 0}
            max={c.valorMax ?? 100}
            valor={notaDe(notas, index)?.valor}
            disabled={disabled}
            guardarAlSalir
            onValor={(v) => onChange(v === null ? quitarNota(notas, index) : setNota(notas, index, v))}
          />
        ),
    }))
  }

  return [
    {
      id: "otro",
      titulo: "Valoración",
      maximo: "100",
      render: (notas, onChange, disabled) => (
        <CampoValorNumerico
          label="Porcentaje"
          min={0}
          max={100}
          valor={notaDe(notas, 0)?.valor}
          disabled={disabled}
          guardarAlSalir
          onValor={(v) => onChange(v === null ? quitarNota(notas, 0) : setNota(notas, 0, v))}
        />
      ),
    },
  ]
}
