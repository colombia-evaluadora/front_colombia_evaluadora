import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { CheckCircleIcon } from "@/components/ui/icons"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useMarcarPlan } from "@/features/gestion-estudiantil/prevencion/api/mutations/planes"
import type { EstadoPlan, MarcarPlanInput, NivelRiesgo } from "@/features/gestion-estudiantil/prevencion/api/types"
import { ESTADO_PLAN_ETIQUETA } from "@/features/gestion-estudiantil/prevencion/api/ui-mappings"

const RESULTADOS = [
  { value: "SUPERADO", label: "Superado" },
  { value: "INCUMPLIDO", label: "Incumplido" },
]

export interface ResumenMarcarPlan {
  fecha: string
  estadoPlan: EstadoPlan | null
  nivelValor: NivelRiesgo | null
  nivelNombre: string | null
}

interface Props {
  plan?: ResumenMarcarPlan
  planId: number
  estudianteNombre: string
  /** Resultado preseleccionado (los botones del detalle ya lo eligen). */
  estadoInicial?: MarcarPlanInput["ESTADO"]
  onClose: () => void
}

/** Marcar el plan Superado o Incumplido, con confirmación (§9.3: «Marcar plan [estado]» → Confirmar). */
export function DialogMarcarPlan({ plan, planId, estudianteNombre, estadoInicial, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const [estado, setEstado] = useState<string>(estadoInicial ?? "")
  const mut = useMarcarPlan({
    mutationConfig: {
      onSuccess: () => {
        notify("Plan marcado.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const error = estado ? undefined : "El resultado del plan es obligatorio."
  const etiqueta = RESULTADOS.find((r) => r.value === estado)?.label

  return (
    <DialogoOperacionShell
      titulo={`Marcar plan${etiqueta ? ` ${etiqueta}` : ""} — ${estudianteNombre}`}
      resumen={
        plan && [formatFecha(plan.fecha), estudianteNombre, plan.estadoPlan && ESTADO_PLAN_ETIQUETA[plan.estadoPlan]].filter(Boolean).join(" · ")
      }
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: "Confirmar",
        color: estado === "INCUMPLIDO" ? "destructive" : undefined,
        icon: <CheckCircleIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (error) {
            enfocarPrimerError()
            return
          }
          mut.mutate({ id: planId, ESTADO: estado as MarcarPlanInput["ESTADO"] })
        },
      }}
    >
      <ComboOpciones
        id="marcar-estado"
        label="Resultado del plan"
        required
        size="default"
        todos={false}
        placeholder="Seleccione"
        value={estado}
        options={RESULTADOS}
        error={s.intento ? error : undefined}
        onChange={setEstado}
      />
      {estado === "SUPERADO" && (
        <p className="text-sm">El plan pasará a Superado, porque el estudiante dejó de tener alertas o cumplió el plan. Es un estado final.</p>
      )}
      {estado === "INCUMPLIDO" && (
        <div className="grid gap-2 text-sm">
          {plan?.nivelNombre && <p>Nivel de riesgo: <strong className="font-medium">{plan.nivelNombre}</strong></p>}
          <p>El plan pasará a Incumplido y se avisará al Profesional de trabajo social de la Sede y Jornada del estudiante.</p>
          {plan?.nivelValor === "ALTO" && <p>Como el Nivel de riesgo es Alto, se alcanza el umbral de reintegración.</p>}
        </div>
      )}
    </DialogoOperacionShell>
  )
}
