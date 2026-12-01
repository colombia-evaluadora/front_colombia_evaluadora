import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { campusKeys } from "@/features/establishment/campuses/api/query-keys"
import { invalidateEnfasisRelated } from "@/features/establishment/academic-period/api/mutations/invalidate"
import type { CampusSpecialty, CampusSpecialtyValues } from "@/features/establishment/campuses/api/types/campus"

// Body de las escrituras del catálogo (sso V449): el nombre propio solo con "Otra"; los textos vacíos van null.
function toBody(values: CampusSpecialtyValues, isOther: boolean) {
  return {
    character: values.characterId,
    specialty: values.specialtyId,
    ownName: isOther ? values.ownName.trim() : null,
    status: values.status,
    description: values.description.trim() || null,
    activities: values.activities.trim() || null,
  }
}

/** Los valores del formulario de un ítem guardado: Inactivar / Activar lo reenvía con el otro estado. */
export function toCampusSpecialtyValues(item: CampusSpecialty): CampusSpecialtyValues {
  return {
    characterId: item.characterId,
    specialtyId: item.specialtyId,
    ownName: item.ownName ?? "",
    status: item.status,
    description: item.description ?? "",
    activities: item.activities ?? "",
  }
}

export interface SaveCampusSpecialtyInput {
  campusId: number
  /** `null` agrega; con id modifica ese ítem. */
  specialtyItemId: number | null
  values: CampusSpecialtyValues
  isOther: boolean
}

export async function saveCampusSpecialty({ campusId, specialtyItemId, values, isOther }: SaveCampusSpecialtyInput, req?: AxiosRequestConfig) {
  if (specialtyItemId == null) {
    await evalCol.postRow(`/establecimientos/sedes/${campusId}/especialidades`, toBody(values, isOther), req)
    return
  }
  await evalCol.patchRow(`/establecimientos/sedes/especialidades/${specialtyItemId}`, toBody(values, isOther), req)
}

export interface DeleteCampusSpecialtyInput {
  campusId: number
  specialtyItemId: number
}

/** Baja lógica; si la usan asignaturas o matrículas responde 409 con la lista y solo se puede inactivar. */
export async function deleteCampusSpecialty({ specialtyItemId }: DeleteCampusSpecialtyInput, req?: AxiosRequestConfig) {
  await evalCol.put(`/establecimientos/sedes/especialidades/${specialtyItemId}/eliminar`, undefined, req)
}

export function useSaveCampusSpecialty({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof saveCampusSpecialtyCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: saveCampusSpecialtyCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: campusKeys.especialidades(args[1].campusId) })
      // Los selectores de asignaturas y matrícula salen de este catálogo (Regla 86).
      invalidateEnfasisRelated(queryClient)
      onSuccess?.(...args)
    },
  })
}

export function useDeleteCampusSpecialty({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteCampusSpecialtyCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteCampusSpecialtyCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: campusKeys.especialidades(args[1].campusId) })
      // Los selectores de asignaturas y matrícula salen de este catálogo (Regla 86).
      invalidateEnfasisRelated(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveCampusSpecialtyCola = encolable({
  kind: "establecimiento.saveCampusSpecialty",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Save campus specialty", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: saveCampusSpecialty,
})

const deleteCampusSpecialtyCola = encolable({
  kind: "establecimiento.deleteCampusSpecialty",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete campus specialty", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteCampusSpecialty,
})
