"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { FichaDatos } from "@/components/ficha-datos"
import { Badge } from "@/components/ui/badge"

import type { AccionPlanAnterior, PlanAnterior } from "@/features/evaluacion-desempeno/api/types"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { ResumenEvaluado } from "@/features/evaluacion-desempeno/components/mi-evaluacion/resumen-evaluado"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { plazoEtapa } from "@/features/evaluacion-desempeno/lib/ficha"
import { documento, fecha } from "@/features/evaluacion-desempeno/lib/formato"

type Color = "success" | "info" | "warning" | "destructive" | "neutral"
const COLOR_ACCION: Record<string, Color> = { PENDIENTE: "neutral", EN_CURSO: "info", CUMPLIDA: "success", NO_CUMPLIDA: "destructive" }
const COLOR_PLAN: Record<string, Color> = { EN_CONCERTACION: "info", CONCERTADO: "success", CERRADO: "neutral" }

/**
 * Resumen de la ficha (D.2.FIC.1): evaluado, evaluador, apoyo, etapa actual y pendientes, más la marca «Con solicitud
 * sobre el evaluador». Sin calificaciones (Regla 3). Si la persona viene de un No satisfactorio, el seguimiento de su
 * plan del ciclo anterior (D.2.FIC.1a): solo lo reciben el evaluador y el evaluado.
 */
export function ResumenTab({ ficha }: PestanaFichaProps) {
  // El evaluado (Mi evaluación) tiene su propio resumen: D.6.MIE.1 y 2.
  return ficha.funcion === "EVALUADO" ? <ResumenEvaluado ficha={ficha} /> : <ResumenFicha ficha={ficha} />
}

function ResumenFicha({ ficha }: PestanaFichaProps) {
  const tipos = useLista("ED_TIPO_EVALUADO")
  const { evaluado, evaluador, apoyos, etapaActual, pendientes } = ficha
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <FichaDatos
          datos={[
            { etiqueta: "Evaluado", valor: `${evaluado.nombre} · ${documento(evaluado.tipoDocumento, evaluado.documento)}` },
            { etiqueta: "Tipo de evaluado", valor: tipos.etiqueta(evaluado.tipoEvaluado) },
            { etiqueta: "Evaluador", valor: evaluador ? `${evaluador.nombre} (${evaluador.cargo})` : "Sin asignar" },
            ...(apoyos.length ? [{ etiqueta: "Apoyo del evaluador", valor: apoyos.map((a) => a.nombre).join(", ") }] : []),
            {
              etiqueta: "Etapa actual",
              valor: etapaActual ? `${etapaActual.nombre} · ${plazoEtapa({ hasta: etapaActual.hasta, estado: ficha.estado, hoy: ficha.hoy })}` : "—",
            },
            {
              etiqueta: "Pendientes",
              valor: pendientes.cantidad ? `${pendientes.cantidad}${pendientes.detalle ? ` (${pendientes.detalle})` : ""}` : "Ninguno",
            },
          ]}
        />
        {ficha.conSolicitud ? (
          <div>
            <Badge variant="soft" color="warning">
              Con solicitud sobre el evaluador
            </Badge>
          </div>
        ) : null}
      </div>
      {ficha.planAnterior ? <PlanAnteriorBloque plan={ficha.planAnterior} /> : null}
    </div>
  )
}

function PlanAnteriorBloque({ plan }: { plan: PlanAnterior }) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  const estadosPlan = useLista("ED_ESTADO_PLAN")
  const estadosAccion = useLista("ED_ESTADO_ACCION")
  const columnas: ColumnDef<AccionPlanAnterior>[] = [
    {
      id: "competencia",
      accessorKey: "competencia",
      header: "Competencia a fortalecer",
      meta: { label: "Competencia a fortalecer" },
      enableSorting: false,
    },
    {
      id: "accion",
      accessorKey: "accion",
      header: "Acción",
      meta: { label: "Acción" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.accion}</span>,
    },
    {
      id: "fechaLimite",
      accessorKey: "fechaLimite",
      header: "Fecha límite",
      meta: { label: "Fecha límite" },
      enableSorting: false,
      cell: ({ row }) => fecha(row.original.fechaLimite),
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado de la acción",
      meta: { label: "Estado de la acción" },
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant="soft" color={COLOR_ACCION[row.original.estado] ?? "neutral"}>
          {estadosAccion.etiqueta(row.original.estado)}
        </Badge>
      ),
    },
  ]
  return (
    <section className="flex flex-col gap-4" aria-labelledby="plan-anterior">
      <div>
        <Badge variant="soft" color="warning">
          Seguimiento del plan del año anterior
        </Badge>
      </div>
      <h3 id="plan-anterior" className="border-b border-border pb-2 text-base font-medium">
        Plan de desarrollo del ciclo {plan.ciclo}
      </h3>
      <FichaDatos
        datos={[
          { etiqueta: "Nivel del ciclo anterior", valor: niveles.etiqueta(plan.nivel) },
          {
            etiqueta: "Estado del plan",
            valor: (
              <Badge variant="soft" color={COLOR_PLAN[plan.estadoPlan] ?? "neutral"}>
                {estadosPlan.etiqueta(plan.estadoPlan)}
              </Badge>
            ),
          },
        ]}
      />
      <TablaFicha
        columnas={columnas}
        datos={plan.acciones}
        getRowId={(a) => `${a.competencia}-${a.fechaLimite}`}
        storageKey="desempeno-plan-anterior-column-visibility"
        isPending={false}
        onRetry={() => {}}
        vacio="El plan no tiene acciones."
      />
    </section>
  )
}
