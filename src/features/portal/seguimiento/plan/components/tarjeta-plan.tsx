"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { useNotify } from "@/components/notice/notice-context"
import { CheckIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import { BotonEnLinea } from "@/features/portal/seguimiento/components/boton-en-linea"
import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"
import { DialogConfirmarSeguimiento } from "@/features/portal/seguimiento/components/dialog-confirmar-seguimiento"
import { TarjetaSeguimiento } from "@/features/portal/seguimiento/components/tarjeta-seguimiento"
import { useAceptarPlan } from "@/features/portal/seguimiento/plan/api/mutations/use-aceptar-plan"
import type { AccionPlan, PlanPreventivo } from "@/features/portal/seguimiento/plan/api/types"
import { CHIP_ACCION, CHIP_PLAN } from "@/features/portal/seguimiento/plan/utils/plan"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"
import { avisarExito } from "@/features/portal/utils/avisos"

const COLUMNAS: ColumnDef<AccionPlan>[] = [
  {
    id: "accion",
    accessorFn: (a) => `${a.tipo} ${a.descripcion}`,
    header: "Acción",
    enableSorting: false,
    meta: { label: "Acción", tarjeta: "titulo" },
    cell: ({ row }) => (
      <div className="flex flex-col whitespace-normal [overflow-wrap:anywhere]">
        <span className="font-medium">{row.original.tipo}</span>
        {row.original.descripcion && row.original.descripcion !== row.original.tipo && (
          <span className="text-muted-foreground">{row.original.descripcion}</span>
        )}
      </div>
    ),
  },
  {
    id: "plazo",
    accessorFn: (a) => fechaOGuion(a.plazo),
    header: "Hasta",
    enableSorting: false,
    meta: { label: "Hasta" },
  },
  {
    id: "estado",
    accessorFn: (a) => CHIP_ACCION[a.estado]?.etiqueta ?? a.estado,
    header: "Estado",
    enableSorting: false,
    meta: { label: "Estado" },
    cell: ({ row }) => (CHIP_ACCION[row.original.estado] ? <ChipEstado {...CHIP_ACCION[row.original.estado]} /> : null),
  },
]

/** Plan preventivo (W.13.PLA.1): objetivo y acciones, con «Acepto el plan» mientras esté Propuesto. */
export function TarjetaPlan({ plan, matriculaId, subtitulo }: { plan: PlanPreventivo; matriculaId: number; subtitulo: string }) {
  const { notify } = useNotify()
  const [aceptando, setAceptando] = useState(false)
  const aceptar = useAceptarPlan()

  return (
    <TarjetaSeguimiento
      titulo="Plan de acompañamiento"
      chip={CHIP_PLAN[plan.estado] ? <ChipEstado {...CHIP_PLAN[plan.estado]} /> : null}
      accion={
        plan.puedeAceptar ? (
          <BotonEnLinea onClick={() => setAceptando(true)}>
            <CheckIcon data-icon="inline-start" />
            Acepto el plan
          </BotonEnLinea>
        ) : undefined
      }
      descripcion={subtitulo}
    >
      <p className="text-sm">
        <span className="font-medium">Objetivo: </span>
        {plan.objetivo}
      </p>
      <TablaLocal
        columns={COLUMNAS}
        data={plan.acciones}
        getRowId={(a) => String(a.id)}
        emptyMessage="El plan aún no tiene acciones."
      />
      <DialogConfirmarSeguimiento
        open={aceptando}
        titulo="Aceptar el plan de acompañamiento"
        accion="Acepto el plan"
        pending={aceptar.isPending}
        error={aceptar.error}
        onClose={() => {
          aceptar.reset()
          setAceptando(false)
        }}
        onConfirmar={() =>
          aceptar.mutate(
            { matriculaId, planId: plan.id },
            {
              onSuccess: () => {
                setAceptando(false)
                avisarExito(notify, "Plan aceptado.")
              },
              onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
            },
          )
        }
      >
        Al aceptar, el plan pasa a Activo y queda registrada su aceptación desde el portal. Esta acción no se puede
        deshacer.
      </DialogConfirmarSeguimiento>
    </TarjetaSeguimiento>
  )
}
