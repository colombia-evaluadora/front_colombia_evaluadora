"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import type { RegistroAsistenciaFila } from "@/features/portal/academico/api/types"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import { BadgeAviso } from "@/features/portal/academico/asistencia/components/badge-aviso"
import { ASISTENCIA_DIARIA } from "@/features/portal/academico/utils/asistencia"
import { fechaCompleta } from "@/features/portal/academico/utils/fechas"

const columnas = (rotuloArea: string): ColumnDef<RegistroAsistenciaFila>[] => [
  {
    id: "fecha",
    accessorFn: (f) => fechaCompleta(f.fecha),
    header: "Fecha",
    enableSorting: false,
    meta: { label: "Fecha", tarjeta: "titulo" },
  },
  {
    id: "asignatura",
    accessorFn: (f) => f.asignatura ?? ASISTENCIA_DIARIA,
    header: rotuloArea,
    enableSorting: false,
    meta: { label: rotuloArea },
  },
  {
    id: "registro",
    accessorFn: (f) => (f.registro === "FALLA" ? "Falla" : "Retraso"),
    header: "Registro",
    enableSorting: false,
    meta: { label: "Registro" },
  },
  {
    id: "justificada",
    accessorFn: (f) => (f.justificada ? "Justificada" : "Sin justificar"),
    header: "Justificada",
    enableSorting: false,
    meta: { label: "Justificada" },
    cell: ({ row }) => (
      <Badge variant="soft" color={row.original.justificada ? "success" : "neutral"}>
        {row.original.justificada ? "Justificada" : "Sin justificar"}
      </Badge>
    ),
  },
  {
    id: "aviso",
    accessorFn: (f) => f.avisoEstado,
    header: "Aviso del acudiente",
    enableSorting: false,
    meta: { label: "Aviso del acudiente" },
    cell: ({ row }) => <BadgeAviso estado={row.original.avisoEstado} motivo={row.original.avisoMotivo} />,
  },
]

export function TablaPorFecha({ filas, rotuloArea }: { filas: RegistroAsistenciaFila[]; rotuloArea: string }) {
  return (
    <TablaLocal
      columns={columnas(rotuloArea)}
      data={filas}
      getRowId={(f) => `${f.fecha}-${f.asignaturaId ?? "diaria"}-${f.registro}`}
    />
  )
}
