import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import type { AxiosRequestConfig } from "axios"
import { configDeOp } from "@/lib/offline/outbox/encolable"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import type {
  MatriculaAcademicInfo,
  MatriculaAsignaturasCambios,
} from "@/features/coverage/matricula/api/types/matricula"

export interface SaveMatriculaAsignaturasInput {
  matriculaId: string
  academic: Pick<MatriculaAcademicInfo, "mediaTecnicaExterna" | "institucionExterna">
  cambios: MatriculaAsignaturasCambios
}

/** ¿Hay algo que guardar después del alta? Sin media técnica ni cambios, el alta ya dejó las obligatorias. */
export function hasAsignaturasParaGuardar({ academic, cambios }: Omit<SaveMatriculaAsignaturasInput, "matriculaId">) {
  return Boolean(academic.mediaTecnicaExterna) || Object.keys(cambios).length > 0
}

export async function saveMatriculaAsignaturas(
  { matriculaId, academic, cambios }: SaveMatriculaAsignaturasInput,
  req?: AxiosRequestConfig,
) {
  const mediaTecnica = Boolean(academic.mediaTecnicaExterna)
  await evalCol.put(`/cobertura-academica/matricula/${matriculaId}/asignaturas`, {
    MEDIA_TECNICA_EXTERNA: mediaTecnica ? "S" : "N",
    INSTITUCION_EXTERNA: mediaTecnica ? (academic.institucionExterna ?? "").trim() : null,
    ASIGNATURAS: Object.entries(cambios).map(([id, cambio]) => ({
      id: Number(id),
      matriculada: cambio.matriculada,
      // Sin media técnica externa nada se cursa afuera.
      externa: mediaTecnica && cambio.matriculada && cambio.externa ? "S" : "N",
    })),
  }, req)
}

/**
 * Fase 2 offline: sin red se encola. Es un PUT de reemplazo con el estado completo del bloque 15:
 * dos guardados seguidos se fusionan en el último. Comparte entidad con Editar matrícula
 * (`matricula:<id>`), así sale después del PATCH de la misma matrícula.
 */
registerOutboxHandler<SaveMatriculaAsignaturasInput>({
  kind: "matricula.asignaturas",
  version: 1,
  entityKey: (p) => `matricula:${p.matriculaId}`,
  coalesce: (prev, next) => (prev.matriculaId === next.matriculaId ? { ...next, cambios: { ...prev.cambios, ...next.cambios } } : null),
  send: (p, ctx) => saveMatriculaAsignaturas(p, configDeOp(ctx)),
  invalidates: (p) => [matriculaKeys.asignaturas(p.matriculaId), matriculaKeys.detalle(p.matriculaId)],
  describe: (p) => ({ titulo: "Asignaturas de la matrícula", detalle: `Matrícula ${p.matriculaId}`, ruta: "/app/cobertura/matricula" }),
})

async function guardarAsignaturas(input: SaveMatriculaAsignaturasInput): Promise<{ queued?: boolean }> {
  const r = await runOrQueue("matricula.asignaturas", input)
  return r.queued ? { queued: true } : {}
}

export function useSaveMatriculaAsignaturas({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof guardarAsignaturas> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarAsignaturas,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: matriculaKeys.asignaturas(args[1].matriculaId) })
      onSuccess?.(...args)
    },
  })
}
