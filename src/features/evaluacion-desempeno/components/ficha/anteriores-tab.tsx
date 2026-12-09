"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { FilePdfIcon } from "@/components/ui/icons"
import { downloadReport } from "@/lib/report-client"

import { useEvaluacionesAnterioresQuery } from "@/features/evaluacion-desempeno/api/query/use-mi-evaluacion-query"
import type { EvaluacionAnterior, NivelDesempeno } from "@/features/evaluacion-desempeno/api/types"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

const COLOR_NIVEL: Record<NivelDesempeno, "success" | "info" | "destructive"> = {
  SOBRESALIENTE: "success",
  SATISFACTORIO: "info",
  NO_SATISFACTORIO: "destructive",
}

/**
 * Evaluaciones anteriores (D.6.MIE.11): los ciclos En firme de la propia persona con el establecimiento, la fecha en
 * firme, el nivel de desempeño y el protocolo definitivo en PDF. Sin puntajes ni calificación. Solo la recibe el
 * evaluado (Mi evaluación). El PDF va como ícono de la fila (CLAUDE.md §13), no como botón dentro de una celda.
 */
export function AnterioresTab({ ficha: _ficha }: PestanaFichaProps) {
  const { notify } = useNotify()
  const q = useEvaluacionesAnterioresQuery()
  const niveles = useLista("ED_NIVEL_DESEMPENO")

  const descargar = async (a: EvaluacionAnterior) => {
    const r = await downloadReport("ed-protocolo", { format: "pdf", filters: { FK_EVALUACION: a.id } })
    if (r.status === "error") notify(r.message, { variant: "error" })
  }

  const columnas: ColumnDef<EvaluacionAnterior>[] = [
    {
      id: "ciclo",
      accessorKey: "ciclo",
      header: () => <span className="block text-center">Ciclo</span>,
      meta: { label: "Ciclo" },
      enableSorting: false,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.ciclo}</span>,
    },
    { id: "establecimiento", accessorKey: "establecimiento", header: "Establecimiento", meta: { label: "Establecimiento" }, enableSorting: false },
    {
      id: "enFirmeDesde",
      accessorKey: "enFirmeDesde",
      header: "En firme desde",
      meta: { label: "En firme desde" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.enFirmeDesde)}</span>,
    },
    {
      id: "nivel",
      accessorKey: "nivel",
      header: "Nivel de desempeño",
      meta: { label: "Nivel de desempeño" },
      enableSorting: false,
      cell: ({ row }) =>
        row.original.nivel ? (
          <Badge variant="soft" color={COLOR_NIVEL[row.original.nivel]}>
            {niveles.etiqueta(row.original.nivel)}
          </Badge>
        ) : (
          "—"
        ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(1),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la evaluación del ciclo ${row.original.ciclo}`}
          acciones={[{ id: "pdf", label: "Descargar protocolo (PDF)", icon: <FilePdfIcon />, onSelect: () => void descargar(row.original) }]}
        />
      ),
    },
  ]

  return (
    <TablaFicha
      columnas={columnas}
      datos={q.data}
      getRowId={(a) => String(a.id)}
      storageKey="desempeno-anteriores-column-visibility"
      isPending={q.isPending}
      error={q.error}
      onRetry={() => void q.refetch()}
      vacio="No tiene evaluaciones anteriores."
    />
  )
}
