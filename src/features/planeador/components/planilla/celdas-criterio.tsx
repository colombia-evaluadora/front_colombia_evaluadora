import type { ReactNode } from "react"

import { Checkbox } from "@/components/ui/checkbox"

import type { NotaCriterio } from "@/features/planeador/api/types/calificacion"
import type { InstrumentoActividad, InstrumentoNivel } from "@/features/planeador/api/types/planilla"
import { CampoValorNumerico } from "@/features/planeador/components/planilla/campo-valor-numerico"
import { SelectorNivel } from "@/features/planeador/components/planilla/selector-nivel"
import {
  criteriosDeEscala,
  escalaEsCualitativa,
  notaDe,
  quitarNota,
  resolverInstrumentoEfectivo,
  setNota,
} from "@/features/planeador/components/planilla/instrumento-grading"

/** Una columna de la planilla: un criterio, ítem o valor del instrumento de la actividad. */
export interface ColumnaCriterio {
  id: string
  titulo: string
  /** Lo que admite la columna, bajo su título: «máx. 4» o, en la escala numérica, «0,0 a 5,0». */
  rango: string | null
  /** Clave de su nota dentro de `NotaCriterio[]`. */
  criterioId: number
  /** Texto del valor capturado, para decir qué cambia en una corrección. */
  etiquetaValor: (nota: NotaCriterio | undefined) => string
  render: (notas: NotaCriterio[], onChange: (next: NotaCriterio[]) => void, disabled: boolean) => ReactNode
}

function formatoMax(valor: number): string {
  return valor.toFixed(1).replace(".", ",")
}

function etiquetaNivelNota(niveles: InstrumentoNivel[], nota: NotaCriterio | undefined): string {
  if (!nota) return "Sin valor"
  const nivel = niveles.find((n) => n.pk === nota.nivelId)
  if (nivel) return `${nivel.etiqueta || nivel.descripcion} · ${nivel.ponderacion}`
  return nota.valor != null ? String(nota.valor) : "Sin valor"
}

function maximoNiveles(niveles: InstrumentoNivel[] | null | undefined): string | null {
  return niveles?.length ? String(Math.max(...niveles.map((n) => n.ponderacion))) : null
}

const conMaximo = (maximo: string | null) => (maximo ? `máx. ${maximo}` : null)

/** «sobre 20,0»: la suma de los máximos de una escala numérica, sobre la que se calcula el Total (Regla 99). */
export function totalDeEscala(instrumento: InstrumentoActividad | undefined): string | null {
  if (!instrumento?.instrumento) return null
  const efectivo = resolverInstrumentoEfectivo(instrumento)
  if (efectivo.tipo !== "ESCALA_VALORACION" || escalaEsCualitativa(efectivo.definicion)) return null
  const maximos = criteriosDeEscala(efectivo.definicion).map((c) => c.valorMax)
  if (maximos.length === 0 || maximos.some((m) => m == null)) return null
  return `sobre ${formatoMax(maximos.reduce<number>((suma, m) => suma + (m ?? 0), 0))}`
}

/** Las columnas salen del instrumento que ya carga el feature, no son fijas. */
export function columnasDeInstrumento(instrumento: InstrumentoActividad | undefined): ColumnaCriterio[] {
  if (!instrumento?.instrumento) return []
  const efectivo = resolverInstrumentoEfectivo(instrumento)

  if (efectivo.tipo === "RUBRICA") {
    return efectivo.definicion.map((c) => ({
      id: `rubrica-${c.pk}`,
      titulo: c.nombre,
      rango: conMaximo(maximoNiveles(c.niveles)),
      criterioId: c.pk,
      etiquetaValor: (nota) => etiquetaNivelNota(c.niveles, nota),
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
      rango: null,
      criterioId: item.pk,
      etiquetaValor: (nota) => (nota ? "Cumple" : "No cumple"),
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
      rango: cualitativa
        ? conMaximo(maximoNiveles(c.niveles))
        : c.valorMax != null
          ? `${formatoMax(c.valorMin ?? 0)} a ${formatoMax(c.valorMax)}`
          : null,
      criterioId: index,
      etiquetaValor: (nota) =>
        cualitativa ? etiquetaNivelNota(c.niveles, nota) : nota?.valor != null ? String(nota.valor) : "Sin valor",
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
      rango: "0 a 100",
      criterioId: 0,
      etiquetaValor: (nota) => (nota?.valor != null ? `${nota.valor} %` : "Sin valor"),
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
