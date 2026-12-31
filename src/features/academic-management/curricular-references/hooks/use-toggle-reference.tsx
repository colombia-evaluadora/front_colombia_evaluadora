import { useCallback, useRef, useState, type ReactNode } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"

import { useToggleStatus } from "@/features/academic-management/curricular-references/api/mutations/use-toggle-status"
import { fetchCurricularReferenceImpact } from "@/features/academic-management/curricular-references/api/query/fetch-impact"
import type { CurricularReference } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import { HighImpactDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-high-impact"
import { LevelConflictDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-level-conflict"
import {
  buildHighImpactAlerts,
  type HighImpactAlert,
} from "@/features/academic-management/curricular-references/utils/high-impact-alerts"
import {
  fetchConflictoActivacion,
  type ConflictoActivacion,
} from "@/features/academic-management/curricular-references/api/query/use-conflicto-activacion"

interface UseToggleReference {
  /** Pide confirmación (con el impacto, al inactivar) y activa o inactiva el referente. */
  request: (reference: CurricularReference) => void
  /** Hay una consulta de impacto o un guardado en curso. */
  isBusy: boolean
  /** Por qué no se puede activar/inactivar este referente ahora (sin red); undefined si se puede. */
  blockedReason: (reference: CurricularReference) => string | undefined
  /** Diálogos de confirmación y de conflicto: se montan una vez junto a la tabla. */
  dialogs: ReactNode
}

/** Activar/Inactivar desde la fila, sin abrir el formulario (A.1.LIS.2). */
export function useToggleReference(): UseToggleReference {
  const { notify } = useNotify()
  // Sin red, activar se encola; inactivar exige consultar el impacto en el servidor.
  const escritura = useOfflineWritable()

  const [target, setTarget] = useState<CurricularReference | null>(null)
  const [impactAlerts, setImpactAlerts] = useState<HighImpactAlert[]>([])
  const [isCheckingImpact, setIsCheckingImpact] = useState(false)
  const [levelConflict, setLevelConflict] = useState<ConflictoActivacion | null>(null)

  const nextActive = target ? !target.active : false
  // `isPending` llega en el render siguiente: un doble clic mandaría dos PATCH.
  const enviandoRef = useRef(false)

  const closeConfirm = useCallback(() => {
    setTarget(null)
    setImpactAlerts([])
  }, [])

  const handleError = useCallback(
    (message: string) => {
      closeConfirm()
      notify(message || "No fue posible cambiar el estado.", { variant: "error" })
    },
    [closeConfirm, notify],
  )

  const toggleMutation = useToggleStatus({
    mutationConfig: {
      onSuccess: (result) => {
        if (result?.status === "error") {
          handleError(result.message ?? "")
          return
        }
        const activated = nextActive
        closeConfirm()
        if (result?.queued) {
          notify(QUEUED_MESSAGE)
          return
        }
        notify(activated ? "El referente curricular se activó." : "El referente curricular se inactivó.")
      },
      onError: (error) => handleError(getErrorMessage(error)),
      onSettled: () => {
        enviandoRef.current = false
      },
    },
  })

  const blockedReason = useCallback(
    (reference: CurricularReference) => {
      if (escritura.queues && reference.active) return "Inactivar necesita conexión para revisar el impacto."
      return escritura.disabled ? (escritura.tooltip ?? "Sin conexión.") : undefined
    },
    [escritura.queues, escritura.disabled, escritura.tooltip],
  )

  const request = useCallback(
    async (reference: CurricularReference) => {
      if (blockedReason(reference)) return
      if (!reference.active) {
        // Regla 7: antes de confirmar se consulta si otro referente activo cubre sus niveles.
        setIsCheckingImpact(true)
        try {
          const conflict = await fetchConflictoActivacion({
            id: reference.id,
            nivelesIds: reference.educationLevels.map((level) => level.id),
          })
          if (conflict) {
            setLevelConflict(conflict)
            return
          }
          setImpactAlerts([])
          setTarget(reference)
        } catch (error) {
          notify(getErrorMessage(error), { variant: "error" })
        } finally {
          setIsCheckingImpact(false)
        }
        return
      }
      setIsCheckingImpact(true)
      try {
        const impact = await fetchCurricularReferenceImpact(reference.id)
        setImpactAlerts(buildHighImpactAlerts(["status"], reference, { ...reference, active: false }, impact))
        setTarget(reference)
      } catch (error) {
        notify(getErrorMessage(error), { variant: "error" })
      } finally {
        setIsCheckingImpact(false)
      }
    },
    [blockedReason, notify],
  )

  const confirm = useCallback(() => {
    if (!target || enviandoRef.current) return
    enviandoRef.current = true
    toggleMutation.mutate({ reference: target, active: !target.active })
  }, [target, toggleMutation])

  const dialogs = (
    <>
      <HighImpactDialog
        open={target != null}
        alerts={impactAlerts}
        isPending={toggleMutation.isPending}
        onConfirm={confirm}
        onCancel={closeConfirm}
        title={nextActive ? "Activar referente" : "Inactivar referente"}
        confirmLabel={nextActive ? "Activar" : "Inactivar"}
        description={
          nextActive
            ? `El referente "${target?.name}" quedará activo.`
            : `El referente "${target?.name}" quedará inactivo. Podrá activarlo de nuevo cuando lo necesite.`
        }
      />
      <LevelConflictDialog conflict={levelConflict} onCancel={() => setLevelConflict(null)} />
    </>
  )

  return { request, isBusy: toggleMutation.isPending || isCheckingImpact, blockedReason, dialogs }
}
