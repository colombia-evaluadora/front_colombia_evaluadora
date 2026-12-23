"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { PostulacionVigente } from "@/features/portal/postulacion/api/types"
import {
  colorEstadoOpcion,
  etiquetaEstadoOpcion,
  posicionEnLista,
} from "@/features/portal/postulacion/utils/estado"

function columnas(encabezadoEstado: string): ColumnDef<PostulacionVigente>[] {
  return [
    {
      id: "orden",
      accessorFn: (v) => v.opcion.orden,
      header: "Orden",
      enableSorting: false,
      meta: { label: "Orden" },
      cell: ({ row }) => <span className="tabular-nums">{row.original.opcion.orden}</span>,
    },
    {
      id: "establecimiento",
      accessorFn: (v) => v.opcion.receptor,
      header: "Establecimiento",
      enableSorting: false,
      meta: { label: "Establecimiento", tarjeta: "titulo" },
      cell: ({ row }) => (
        <div className="whitespace-normal">
          <p>{row.original.opcion.receptor}</p>
          {row.original.opcion.esAdscripcion ? (
            <p className="text-xs text-muted-foreground">Otro establecimiento (adscripción)</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "sede",
      accessorFn: (v) => `${v.opcion.sede} · ${v.opcion.jornada}`,
      header: "Sede · Jornada",
      enableSorting: false,
      meta: { label: "Sede · Jornada" },
    },
    {
      id: "especialidad",
      accessorFn: (v) => v.opcion.especialidad,
      header: "Especialidad",
      enableSorting: false,
      meta: { label: "Especialidad" },
    },
    {
      id: "estado",
      accessorFn: (v) => etiquetaEstadoOpcion(v.estado),
      header: encabezadoEstado,
      enableSorting: false,
      meta: { label: encabezadoEstado },
      cell: ({ row }) => (
        <span className="flex flex-wrap items-center gap-2">
          <Badge variant="soft" color={colorEstadoOpcion(row.original.estado)}>
            {etiquetaEstadoOpcion(row.original.estado)}
          </Badge>
          {posicionEnLista(row.original) ? (
            <strong className="text-sm font-semibold">{posicionEnLista(row.original)}</strong>
          ) : null}
        </span>
      ),
    },
  ]
}

const COLUMNAS_ESTADO = columnas("Estado")
const COLUMNAS_RESULTADO = columnas("Resultado")

/** La opción de la postulación (una sola fila: no hay orden de preferencia). */
export function TablaOpcion({
  postulacion,
  resultado = false,
}: {
  postulacion: PostulacionVigente
  resultado?: boolean
}) {
  return (
    <TablaLocal
      columns={resultado ? COLUMNAS_RESULTADO : COLUMNAS_ESTADO}
      data={[postulacion]}
      getRowId={(v) => String(v.id)}
    />
  )
}
