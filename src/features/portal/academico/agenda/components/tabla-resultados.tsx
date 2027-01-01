"use no memo"

import type { ColumnDef, HeaderContext } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { EyeIcon } from "@/components/ui/icons"
import type { ResultadoAgenda } from "@/features/portal/academico/api/types"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import { fechaCompleta, resultadoConRecuperacion } from "@/features/portal/academico/utils/fechas"

const encabezado =
  (titulo: string, centrado = false) =>
  ({ column }: HeaderContext<ResultadoAgenda, unknown>) => (
    <DataTableColumnHeader column={column} title={titulo} className={centrado ? "justify-center" : undefined} />
  )

function columnas(
  formativo: boolean,
  decimales: number,
  onAbrir: (id: number) => void,
  rotulos: Rotulos,
): ColumnDef<ResultadoAgenda>[] {
  const comunes: ColumnDef<ResultadoAgenda>[] = [
    { id: "actividad", accessorFn: (r) => r.titulo, header: encabezado(rotulos.ejecucion), meta: { label: rotulos.ejecucion, tarjeta: "titulo" }, cell: ({ row }) => <span className="whitespace-normal">{row.original.titulo}</span> },
    { id: "asignatura", accessorFn: (r) => r.asignatura, header: encabezado(rotulos.area), meta: { label: rotulos.area } },
    { id: "cierre", accessorFn: (r) => r.fechaCierre, header: encabezado("Cierre"), meta: { label: "Cierre" }, cell: ({ row }) => fechaCompleta(row.original.fechaCierre) },
  ]
  const detalle: ColumnDef<ResultadoAgenda>[] = formativo
    ? [
        { id: "momento", accessorFn: (r) => r.momento, header: encabezado("Momento"), meta: { label: "Momento" } },
        {
          id: "registrado",
          accessorFn: (r) => r.registradoAt,
          header: encabezado("Registrado"),
          meta: { label: "Registrado" },
          cell: ({ row }) => (row.original.registradoAt ? fechaCompleta(row.original.registradoAt) : ""),
        },
      ]
    : [
        {
          id: "resultado",
          accessorFn: (r) => r.resultado,
          header: encabezado("Resultado", true),
          meta: { label: "Resultado" },
          cell: ({ row }) => (
            <span className="block text-center tabular-nums">{resultadoConRecuperacion(row.original, decimales)}</span>
          ),
        },
        {
          id: "valoracion",
          accessorFn: (r) => r.valoracion,
          header: encabezado("Valoración"),
          meta: { label: "Valoración" },
          cell: ({ row }) =>
            row.original.valoracion ? (
              <Badge variant="soft" color="neutral">
                {row.original.valoracion}
              </Badge>
            ) : null,
        },
      ]
  return [
    ...comunes,
    ...detalle,
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(1),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.titulo}`}
          acciones={[{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onAbrir(row.original.id) }]}
        />
      ),
    },
  ]
}

interface Rotulos {
  area: string
  ejecucion: string
}

interface Props {
  rotulos: Rotulos
  resultados: ResultadoAgenda[]
  formativo: boolean
  decimales: number
  isPending: boolean
  error?: string
  onRetry: () => void
  onAbrir: (id: number) => void
}

export function TablaResultados({ rotulos, resultados, formativo, decimales, isPending, error, onRetry, onAbrir }: Props) {
  return (
    <TablaLocal
      ordenable
      columns={columnas(formativo, decimales, onAbrir, rotulos)}
      data={resultados}
      getRowId={(r) => String(r.id)}
      isPending={isPending}
      error={error}
      onRetry={onRetry}
      emptyMessage="Aún no hay resultados registrados."
    />
  )
}
