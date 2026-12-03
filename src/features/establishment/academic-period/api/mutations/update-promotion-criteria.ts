import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type {
  MutationResult,
  PromotionCriteria,
} from "@/features/establishment/academic-period/api/types/promotion-criteria"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"
import { NORM_REQUIREMENTS } from "@/features/establishment/academic-period/api/schema"

interface UpdatePromotionCriteriaInput {
  academicPeriodId: number
  // Con `gradeId`, guarda el override del grado en vez del criterio por
  // defecto del periodo (`fn_criterio_prom_guardar` toma ambos; `FK_GRADO`
  // NULL = fila del periodo). Ver V70: la fila del catálogo no mandaba este
  // argumento en absoluto y la llamada tiraba error de Postgres siempre,
  // period-level incluido — corregido ahí, no acá.
  gradeId?: number
  values: PromotionCriteria
}

// Body PLANO con las llaves de `fn_criterio_prom_guardar`
// (`PUT /eval-col/periodos/:ID/criterio-promocion`, id_query 47 — ya
// registrada como PUT, no PATCH). `ASIGNATURA_OBLIGATORIA` no tiene campo en
// el form: se deriva de si `requiredSubjects` no está vacío.
function toPromotionCriteriaRequest(gradeId: number | undefined, values: PromotionCriteria) {
  return {
    FK_GRADO: gradeId,
    NODO_CURRICULAR: values.curriculumNode,
    CANTIDAD_NIVELAR: values.maxFailedRecovery,
    ASIGNATURA_OBLIGATORIA: values.requiredSubjects.length > 0 ? "S" : "N",
    APROBACION_PROMEDIO: values.applyAverageApproval ? "S" : "N",
    DESEMPENHO_MIN_GENERAL: values.basePercentage,
    DESEMPENHO_MINIMO: values.minimumSubjectPercentage,
    MAX_ASIG_PROMEDIO: values.maxFailedForAverage,
    MINIMO_INASISTENCIAS: values.absencePercentage,
    MAX_ASIG_NIVELAR_PROM: values.maxLeveledSubjects,
    // `p_obligatorias` es `BIGINT[]` (V73) — el select ya trabaja por id
    // (RequiredSubjectsField/SubjectsMultiSelect), así que se manda tal
    // cual. NO comparar con SCALES en create-rating-scales-bulk.ts: ese sí
    // es JSONB (objetos con nombre/tipoId/...) y se stringifica.
    OBLIGATORIAS: values.requiredSubjects,
    REQUISITO_COMPLEMENTARIA: values.complementaryRequired ? "S" : "N",
    REQUISITOS_NORMA: NORM_REQUIREMENTS.map((r) => r.code),
    REQUISITOS_PROPIOS: values.ownRequirements.map((r) => r.trim()),
    EXIGIR_COMPLEMENTARIA_PROMOVER: values.complementaryForPromotion ? "S" : "N",
  }
}

async function updatePromotionCriteria({
  academicPeriodId,
  gradeId,
  values,
}: UpdatePromotionCriteriaInput, req?: AxiosRequestConfig): Promise<MutationResult> {
  const body = toPromotionCriteriaRequest(gradeId, values)
  return api.put(
    `/eval-col/periodos/${academicPeriodId}/criterio-promocion`,
    body, req)
}

interface UseUpdatePromotionCriteriaOptions {
  mutationConfig?: MutationConfig<typeof updatePromotionCriteriaCola>
}

export function useUpdatePromotionCriteria({
  mutationConfig,
}: UseUpdatePromotionCriteriaOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updatePromotionCriteriaCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.promotionCriteria.all })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updatePromotionCriteriaCola = encolable({
  kind: "establecimiento.updatePromotionCriteria",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Modificar criterios de promoción", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => [academicPeriodKeys.promotionCriteria.all],
  send: updatePromotionCriteria,
})

// Regla 105: cambiar el nombre de un requisito propio conserva lo marcado por estudiante
// (`PUT /criterio-promocion/requisitos/:ID`). Se guarda al momento, fuera del formulario.
async function renameGradeRequirement({ id, name }: { id: number; name: string }) {
  return api.put(`/eval-col/criterio-promocion/requisitos/${id}`, { NOMBRE: name.trim() })
}

export function useRenameGradeRequirement({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof renameGradeRequirement> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: renameGradeRequirement,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.promotionCriteria.all })
      onSuccess?.(...args)
    },
  })
}
