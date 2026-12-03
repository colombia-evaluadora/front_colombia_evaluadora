import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import type { AxiosRequestConfig } from "axios"
import { configDeOp } from "@/lib/offline/outbox/encolable"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import { invalidarMatriculas, matriculaKeys } from "@/features/coverage/matricula/api/query-keys"

export interface MarcarSimpadeInput {
  matriculaId: string
  /** yyyy-MM-dd, no posterior a hoy. */
  fechaIngreso: string
  funcionarioId: number
}

/** Marcar como ingresado al SIMPADE (C.1.LIS.3b): retiro por traslado con acta generada. */
export async function marcarSimpade(input: MarcarSimpadeInput, req?: AxiosRequestConfig) {
  await evalCol.put(`/cobertura-academica/matricula/${input.matriculaId}/simpade`, {
    FECHA_INGRESO: input.fechaIngreso,
    FK_FUNCIONARIO: input.funcionarioId,
  }, req)
}

// Fase 2 offline: PUT de "dejar en este valor"; sin red se encola y vale la última marca.
registerOutboxHandler<MarcarSimpadeInput>({
  kind: "matricula.simpade",
  version: 1,
  entityKey: (p) => `matricula:${p.matriculaId}:simpade`,
  coalesce: (_prev, next) => next,
  send: (p, ctx) => marcarSimpade(p, configDeOp(ctx)),
  invalidates: () => [matriculaKeys.all],
  describe: (p) => ({ titulo: "Marcar ingreso al SIMPADE", detalle: `Matrícula ${p.matriculaId} · ${p.fechaIngreso}`, ruta: "/app/cobertura/matricula" }),
})

async function marcarSimpadeOCola(input: MarcarSimpadeInput): Promise<{ queued?: boolean }> {
  const r = await runOrQueue("matricula.simpade", input)
  return r.queued ? { queued: true } : {}
}

export function useMarcarSimpadeMatricula({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof marcarSimpadeOCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: marcarSimpadeOCola,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      // La fila trae la marca guardada para corregirla.
      invalidarMatriculas(queryClient)
      onSuccess?.(...args)
    },
  })
}
