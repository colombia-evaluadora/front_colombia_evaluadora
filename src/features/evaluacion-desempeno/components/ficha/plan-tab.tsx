"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { ArrowUUpLeftIcon, CheckIcon, ControlPointIcon, EyeIcon, LockIcon, NotebookIcon, PencilSimpleIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { usePlanQuery } from "@/features/evaluacion-desempeno/api/query/use-valoracion-query"
import type { AccionPlan, EstadoPlan, FichaEvaluacion, PlanDesarrollo } from "@/features/evaluacion-desempeno/api/types"
import { AvisoPestana, BotonConMotivo } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import {
  ConcertacionBadge,
  DialogCerrarPlan,
  DialogDecidirAccion,
  DialogProponerAccion,
  DialogRegistrarAvance,
  DialogVerAvances,
  EstadoAccionBadge,
} from "@/features/evaluacion-desempeno/components/ficha/dialogos-plan"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

type Modal =
  | { tipo: "proponer" }
  | { tipo: "ajustar"; a: AccionPlan }
  | { tipo: "avance"; a: AccionPlan }
  | { tipo: "ver"; a: AccionPlan }
  | { tipo: "decidir"; a: AccionPlan; decision: "ACEPTAR" | "DEVOLVER" }
  | { tipo: "cerrar" }

const COLOR_PLAN: Record<EstadoPlan, "info" | "success" | "neutral"> = { EN_CONCERTACION: "info", CONCERTADO: "success", CERRADO: "neutral" }

/** Por qué no se registra un avance (tooltip del ícono deshabilitado). */
function motivoNoAvance(ficha: FichaEvaluacion, plan: PlanDesarrollo, a: AccionPlan) {
  if (plan.estado === "CERRADO") return "El plan está cerrado: no se registran más avances."
  if (a.concertacion !== "CONCERTADO") return "La acción aún no está concertada con el evaluado."
  if (ficha.estado === "VALORADA") return "Los avances se registran después de notificar la evaluación."
  if (ficha.funcion === "EVALUADO") return "Registra avances en las acciones de las que es responsable."
  return "No se puede registrar un avance ahora."
}

/**
 * Plan de desarrollo (D.2.FIC.8, 8a y 17 a 19; informe, Regla 21). Lo ven el evaluador y el evaluado (el apoyo no
 * recibe la pestaña). El evaluador propone acciones; el evaluado las acepta o las devuelve (Mi evaluación, fase 4);
 * los dos registran avances. «Cerrar el plan» se habilita cuando toda acción está Cumplida o No cumplida. Es
 * obligatorio con un No satisfactorio.
 */
export function PlanTab({ ficha }: PestanaFichaProps) {
  const { notify } = useNotify()
  const q = usePlanQuery(ficha.id)
  const estadosPlan = useLista("ED_ESTADO_PLAN")
  const [modal, setModal] = useState<Modal | null>(null)
  const evaluado = ficha.funcion === "EVALUADO"

  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (!q.data) return <Skeleton className="h-64 w-full" />
  const plan = q.data

  const columnas: ColumnDef<AccionPlan>[] = [
    { id: "competencia", accessorKey: "competencia", header: "Competencia a fortalecer", meta: { label: "Competencia a fortalecer" }, enableSorting: false },
    {
      id: "accion",
      accessorKey: "accion",
      header: "Acción",
      meta: { label: "Acción" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.accion}</span>,
    },
    { id: "responsable", accessorKey: "responsable", header: "Responsable", meta: { label: "Responsable" }, enableSorting: false },
    {
      id: "fechaLimite",
      accessorKey: "fechaLimite",
      header: "Fecha límite",
      meta: { label: "Fecha límite" },
      enableSorting: false,
      cell: ({ row }) => fecha(row.original.fechaLimite),
    },
    {
      id: "concertacion",
      accessorKey: "concertacion",
      header: "Concertación",
      meta: { label: "Concertación" },
      enableSorting: false,
      cell: ({ row }) => <ConcertacionBadge concertacion={row.original.concertacion} />,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado de la acción",
      meta: { label: "Estado de la acción" },
      enableSorting: false,
      cell: ({ row }) => <EstadoAccionBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(evaluado ? 4 : 3),
      cell: ({ row }) => {
        const a = row.original
        const motivoDecide = a.concertacion !== "EN_CONCERTACION" ? "La acción ya está decidida." : "No se puede decidir ahora."
        return (
          <AccionesFila
            etiqueta={`Acciones de la acción ${a.accion}`}
            acciones={[
              { id: "ver", label: "Ver avances", icon: <EyeIcon />, onSelect: () => setModal({ tipo: "ver", a }) },
              {
                id: "avance",
                label: "Registrar avance",
                icon: <NotebookIcon />,
                disabled: !a.puedeRegistrarAvance,
                motivo: a.puedeRegistrarAvance ? null : motivoNoAvance(ficha, plan, a),
                onSelect: () => setModal({ tipo: "avance", a }),
              },
              ...(evaluado
                ? [
                    {
                      id: "aceptar",
                      label: "Aceptar acción",
                      icon: <CheckIcon />,
                      disabled: !a.puedeDecidir,
                      motivo: a.puedeDecidir ? null : motivoDecide,
                      onSelect: () => setModal({ tipo: "decidir", a, decision: "ACEPTAR" }),
                    },
                    {
                      id: "devolver",
                      label: "Devolver con observaciones",
                      icon: <ArrowUUpLeftIcon />,
                      disabled: !a.puedeDecidir,
                      motivo: a.puedeDecidir ? null : motivoDecide,
                      onSelect: () => setModal({ tipo: "decidir", a, decision: "DEVOLVER" }),
                    },
                  ]
                : [
                    {
                      id: "ajustar",
                      label: "Ajustar y volver a proponer",
                      icon: <PencilSimpleIcon />,
                      disabled: !a.puedeReproponer,
                      motivo: a.puedeReproponer ? null : "Se ajusta una acción Devuelta, con el plan abierto.",
                      onSelect: () => setModal({ tipo: "ajustar", a }),
                    },
                  ]),
            ]}
          />
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      {plan.obligatorio && plan.estado !== "CERRADO" ? (
        <AvisoPestana color="warning">El plan de desarrollo es obligatorio: la valoración quedó No satisfactorio.</AvisoPestana>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <span>
          {plan.estado ? (
            <Badge variant="soft" color={COLOR_PLAN[plan.estado]}>
              {estadosPlan.etiqueta(plan.estado)}
            </Badge>
          ) : null}
        </span>
        {ficha.funcion === "EVALUADOR" ? (
          <div className="flex flex-wrap items-center gap-2">
            <BotonConMotivo
              variant="outline"
              color="neutral"
              icono={<LockIcon data-icon="inline-start" />}
              disabled={!plan.puedeCerrar}
              motivo={plan.motivoNoCierra}
              onClick={() => setModal({ tipo: "cerrar" })}
            >
              Cerrar el plan
            </BotonConMotivo>
            <BotonConMotivo
              icono={<ControlPointIcon data-icon="inline-start" />}
              disabled={!plan.puedeProponer}
              motivo={plan.estado === "CERRADO" ? "El plan está cerrado." : "Las acciones se proponen después de la valoración final."}
              onClick={() => setModal({ tipo: "proponer" })}
            >
              Proponer acción
            </BotonConMotivo>
          </div>
        ) : null}
      </div>
      <TablaFicha
        columnas={columnas}
        datos={plan.acciones}
        getRowId={(a) => String(a.id)}
        storageKey="desempeno-plan-column-visibility"
        isPending={false}
        onRetry={() => void q.refetch()}
        vacio="Aún no hay acciones en el plan de desarrollo."
        isRowMuted={(row) => row.original.concertacion === "DEVUELTO"}
      />

      {modal?.tipo === "proponer" ? (
        <DialogProponerAccion
          ficha={ficha}
          fechaMinima={plan.fechaMinima}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Acción propuesta. Queda En concertación hasta que el evaluado la acepte.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "ajustar" ? (
        <DialogProponerAccion
          ficha={ficha}
          fechaMinima={plan.fechaMinima}
          original={modal.a}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Acción propuesta de nuevo. Queda En concertación hasta que el evaluado la acepte.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "avance" ? (
        <DialogRegistrarAvance
          accion={modal.a}
          hoy={ficha.hoy}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Avance registrado.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "ver" ? <DialogVerAvances accion={modal.a} onClose={() => setModal(null)} /> : null}
      {modal?.tipo === "decidir" ? (
        <DialogDecidirAccion
          accion={modal.a}
          decision={modal.decision}
          onClose={() => setModal(null)}
          onHecho={(d) => {
            setModal(null)
            notify(d === "ACEPTAR" ? "Acción aceptada: quedó Concertada." : "Acción devuelta con observaciones.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "cerrar" ? (
        <DialogCerrarPlan
          ficha={ficha}
          acciones={plan.acciones}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Plan de desarrollo cerrado. Ya no se registran avances.", { variant: "success" })
          }}
        />
      ) : null}
    </div>
  )
}
