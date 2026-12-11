"use no memo"

import { useState } from "react"

import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import type { SelectOption } from "@/lib/catalog-options"
import type { CuestionarioBorradorPregunta } from "@/features/planeador/api/types/cuestionario"
import { ContextoVersionPreguntas, createPreguntasColumns } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/columns-preguntas-cuestionario"
import { DialogPreguntaCuestionario } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/dialog-pregunta-cuestionario"
import { PREGUNTAS_MAX, totalPuntaje } from "@/features/planeador/lib/cuestionario-validaciones"
import { formatoPuntaje } from "@/features/planeador/lib/instrumento-faltantes"

const SIN_ORDEN: never[] = []
const noop = () => {}
const FILTROS_LOCALES = {
  pageIndex: 0,
  pageSize: PREGUNTAS_MAX,
  goToPage: noop,
  setPageSize: noop,
  sorting: SIN_ORDEN,
  setSorting: noop,
}

const idDePregunta = (pregunta: CuestionarioBorradorPregunta) => String(pregunta.id)

interface CuestionarioPreguntasProps {
  preguntas: CuestionarioBorradorPregunta[]
  tipos: SelectOption<string>[]
  /** Solo lectura o sin permiso de guardar: todo se ve, nada se puede cambiar. */
  bloqueado: boolean
  /** Error de la lista (vacía o con una pregunta inválida), visible tras el primer intento de guardar. */
  error?: string
  /** Total del cuestionario general: con él se muestra «Total posible de esta versión X · general Y» (versión alternativa). */
  totalGeneral?: number
  /** Puntaje de cada pregunta general, en orden: con él la tabla es la de la versión (Gral. y Esta versión). */
  puntajesGenerales?: (number | undefined)[]
  onChange: (preguntas: CuestionarioBorradorPregunta[]) => void
}

/**
 * Constructor de preguntas (A.2.CUE.1): lista con tipo, puntaje y enunciado, total calculado y diálogo por
 * pregunta. No reutiliza `ListaAgregableField` (solo ítems de texto) ni `AdaptacionesSection` (tarjetas por
 * estudiante con archivos): ninguno modela una fila con tipo, puntaje y opciones correctas.
 */
export function CuestionarioPreguntas({
  preguntas,
  tipos,
  bloqueado,
  error,
  totalGeneral,
  puntajesGenerales,
  onChange,
}: CuestionarioPreguntasProps) {
  const [editando, setEditando] = useState<{ indice: number | null } | null>(null)

  const version = puntajesGenerales
    ? {
        puntajesGenerales,
        bloqueado,
        onPuntaje: (indice: number, puntaje: number | undefined) =>
          onChange(preguntas.map((p, i) => (i === indice ? { ...p, puntajeMax: puntaje } : p))),
      }
    : undefined

  const columns = createPreguntasColumns({
    bloqueado,
    total: preguntas.length,
    version,
    onEditar: (indice) => setEditando({ indice }),
    onMover: (indice, delta) => {
      const destino = indice + delta
      if (destino < 0 || destino >= preguntas.length) return
      const copia = [...preguntas]
      ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
      onChange(copia)
    },
    onQuitar: (indice) => onChange(preguntas.filter((_, i) => i !== indice)),
  })

  const { table } = useDataTable({
    columns,
    data: preguntas,
    pageCount: 1,
    getRowId: idDePregunta,
    ...FILTROS_LOCALES,
  })

  const indiceEditando = editando?.indice ?? null
  const llena = preguntas.length >= PREGUNTAS_MAX

  return (
    <div className="flex flex-col gap-3" data-invalid={!!error || undefined} tabIndex={-1}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <h4 className="text-sm font-semibold">
            <span className="text-red">* </span>Preguntas ({preguntas.length})
          </h4>
          <p className="text-muted-foreground text-sm">
            {totalGeneral == null ? "Total posible " : "Total posible de esta versión "}
            <strong className="text-foreground">{formatoPuntaje(totalPuntaje(preguntas))}</strong>
            {totalGeneral != null && ` · general ${formatoPuntaje(totalGeneral)}`}
          </p>
        </div>
        <Button
          variant="fill"
          color="primary"
          size="sm"
          type="button"
          disabled={bloqueado || llena}
          onClick={() => setEditando({ indice: null })}
        >
          <ControlPointIcon data-icon="inline-start" />
          Agregar pregunta
        </Button>
      </div>
      {error && <p className="text-red text-xs">{error}</p>}
      <ContextoVersionPreguntas value={version ?? null}>
        <DataTable
          table={table}
          isPending={false}
          isError={false}
          onRetry={noop}
          emptyMessage="Aún no hay preguntas. Use «Agregar pregunta» para crear la primera."
        />
      </ContextoVersionPreguntas>
      {llena && <p className="text-muted-foreground text-xs">El cuestionario admite hasta {PREGUNTAS_MAX} preguntas.</p>}
      {editando && (
        <DialogPreguntaCuestionario
          key={indiceEditando ?? "nueva"}
          numero={(indiceEditando ?? preguntas.length) + 1}
          pregunta={indiceEditando == null ? undefined : preguntas[indiceEditando]}
          tipos={tipos}
          onCerrar={() => setEditando(null)}
          onGuardar={(guardada) => {
            onChange(
              indiceEditando == null
                ? [...preguntas, guardada]
                : preguntas.map((p, i) => (i === indiceEditando ? guardada : p)),
            )
            setEditando(null)
          }}
        />
      )}
    </div>
  )
}
