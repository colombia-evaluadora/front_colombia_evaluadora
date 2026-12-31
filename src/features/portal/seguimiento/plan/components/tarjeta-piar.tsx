"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import { TarjetaSeguimiento } from "@/features/portal/seguimiento/components/tarjeta-seguimiento"
import type { AcuerdosPiar, ActividadPiar } from "@/features/portal/seguimiento/plan/api/types"
import { subtituloPiar } from "@/features/portal/seguimiento/plan/utils/plan"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

const texto = (valor: string) => <span className="whitespace-normal [overflow-wrap:anywhere]">{valor || "—"}</span>

const COLUMNAS: ColumnDef<ActividadPiar>[] = [
  {
    id: "actividad",
    accessorFn: (a) => a.actividad,
    header: "Actividad",
    enableSorting: false,
    meta: { label: "Actividad", tarjeta: "titulo" },
    cell: ({ row }) => texto(row.original.actividad),
  },
  { id: "frecuencia", accessorFn: (a) => a.frecuencia, header: "Frecuencia", enableSorting: false, meta: { label: "Frecuencia" } },
  { id: "responsable", accessorFn: (a) => a.responsable, header: "Responsable", enableSorting: false, meta: { label: "Responsable" } },
  {
    id: "revision",
    accessorFn: (a) => fechaOGuion(a.fechaRevision),
    header: "Revisión",
    enableSorting: false,
    meta: { label: "Revisión" },
  },
  {
    id: "resultado",
    accessorFn: (a) => a.resultado,
    header: "Resultado",
    enableSorting: false,
    meta: { label: "Resultado" },
    cell: ({ row }) => texto(row.original.resultado),
  },
]

/** Acuerdos familiares del PIAR (W.13.PIA.1): sección aparte, solo lectura, sin expediente ni historial. */
export function TarjetaPiar({ acuerdos }: { acuerdos: AcuerdosPiar }) {
  return (
    <TarjetaSeguimiento
      titulo="Acuerdos familiares del PIAR"
      descripcion={acuerdos.version ? subtituloPiar(acuerdos.version.fechaAcuerdo, acuerdos.version.numero) : undefined}
    >
      {acuerdos.version?.compromisosFamilia ? (
        <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">
          <span className="font-medium">Compromisos familiares: </span>
          {acuerdos.version.compromisosFamilia}
        </p>
      ) : null}
      {acuerdos.version ? (
        <TablaLocal
          columns={COLUMNAS}
          data={acuerdos.actividades}
          getRowId={(a) => String(a.id)}
          emptyMessage="El acta aún no tiene actividades acordadas."
        />
      ) : (
        <Aviso tono="info">Aún no hay acuerdos familiares del PIAR.</Aviso>
      )}
    </TarjetaSeguimiento>
  )
}
