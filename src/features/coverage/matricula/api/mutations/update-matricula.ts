import { useMutation, useQueryClient } from "@tanstack/react-query"

import { patchMultipart } from "@/lib/files"
import { toUpdateMatriculaBody } from "@/features/coverage/matricula/api/mutations/to-update-matricula-body"
import type { MutationConfig } from "@/lib/react-query"
import type { CreateMatriculaInput, MatriculaDetailResult } from "@/features/coverage/matricula/api/types/matricula"
import { invalidarMatriculas, matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import type { AxiosRequestConfig } from "axios"
import { configDeOp } from "@/lib/offline/outbox/encolable"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import { resolvePkUsuarioAcudiente } from "@/features/coverage/matricula/api/mutations/create-matricula"
import { updatePersona } from "@/features/coverage/matricula/api/mutations/update-persona"

export interface UpdateMatriculaMutationInput {
  id: string
  values: CreateMatriculaInput
  pkTpadre: number | null
  pkUsuarioEstudiante: number | null
  pkUsuarioAcudiente: number | null
  /** Cambió el documento del acudiente: se busca o crea otra cuenta. */
  guardianReplaced: boolean
}

// La identidad del estudiante no viaja aquí: solo se cambia con Corregir datos
// de identidad (Regla 43), con motivo y soporte. Lo vacío no cambia nada en el PATCH.
async function updateEstudiante(pk: number, { studentContact }: CreateMatriculaInput) {
  await updatePersona(pk, {
    phone: studentContact.phone,
    email: studentContact.email,
  })
}

async function updateAcudiente(pk: number, { guardian, guardianContact }: CreateMatriculaInput) {
  await updatePersona(pk, {
    documentTypeId: guardian.documentType,
    documentNumber: guardian.documentNumber,
    firstName: guardian.firstName,
    secondName: guardian.secondName,
    lastName: guardian.lastName,
    secondLastName: guardian.secondLastName,
    genderId: guardian.gender,
    phone: guardianContact.phone,
    email: guardianContact.email,
  })
}

// Acudiente reemplazado: nueva cuenta, sin tocar la anterior. Si no, se actualiza el mismo.
async function resolverAcudiente(
  values: CreateMatriculaInput,
  pkUsuarioAcudiente: number | null,
  guardianReplaced: boolean,
): Promise<{ pkUsuarioAcudiente: number | null; actualizarAcudiente: boolean }> {
  if (guardianReplaced) {
    return { pkUsuarioAcudiente: await resolvePkUsuarioAcudiente(values, null), actualizarAcudiente: false }
  }
  if (pkUsuarioAcudiente == null) return { pkUsuarioAcudiente, actualizarAcudiente: false }
  await updateAcudiente(pkUsuarioAcudiente, values)
  return { pkUsuarioAcudiente, actualizarAcudiente: true }
}

export async function updateMatricula({
  id,
  values,
  pkTpadre,
  pkUsuarioEstudiante,
  pkUsuarioAcudiente: pkAcudienteActual,
  guardianReplaced,
}: UpdateMatriculaMutationInput, req?: AxiosRequestConfig): Promise<void> {
  const [, { pkUsuarioAcudiente, actualizarAcudiente }] = await Promise.all([
    pkUsuarioEstudiante != null ? updateEstudiante(pkUsuarioEstudiante, values) : undefined,
    resolverAcudiente(values, pkAcudienteActual, guardianReplaced),
  ])
  await patchMultipart(
    `/eval-col/cobertura-academica/matricula/${id}`,
    toUpdateMatriculaBody(values, { pkTpadre, pkUsuarioAcudiente, actualizarAcudiente }),
    {},
    req,
  )
}

/**
 * Fase 2 offline: Editar matrícula se encola sin red. Todos sus pasos son de "dejar en este
 * valor" (PATCH de personas y de la matrícula; el acudiente reemplazado se busca primero por
 * documento), así un reintento completo no duplica nada. Dos guardados seguidos: vale el último.
 * El detalle muestra los valores nuevos antes de sincronizar.
 */
registerOutboxHandler<UpdateMatriculaMutationInput>({
  kind: "matricula.editar",
  version: 1,
  entityKey: (p) => `matricula:${p.id}`,
  coalesce: (prev, next) => (prev.id === next.id ? { ...next, guardianReplaced: prev.guardianReplaced || next.guardianReplaced } : null),
  send: (p, ctx) => updateMatricula(p, configDeOp(ctx)),
  invalidates: (p) => [matriculaKeys.all, matriculaKeys.detalle(p.id)],
  applyOptimistic: (queryClient, p) =>
    queryClient.setQueryData<MatriculaDetailResult>(matriculaKeys.detalle(p.id), (d) =>
      d?.details ? { ...d, details: { ...d.details, ...p.values } } : d,
    ),
  describe: (p) => ({
    titulo: "Editar matrícula",
    detalle: `${p.values.student.firstName} ${p.values.student.lastName}`.trim(),
    ruta: `/app/cobertura/matricula`,
  }),
})

async function guardarMatricula(input: UpdateMatriculaMutationInput): Promise<{ queued?: boolean }> {
  const r = await runOrQueue("matricula.editar", input)
  return r.queued ? { queued: true } : {}
}

interface UseUpdateMatriculaOptions {
  mutationConfig?: MutationConfig<typeof guardarMatricula>
}

export function useUpdateMatricula({ mutationConfig }: UseUpdateMatriculaOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: guardarMatricula,
    networkMode: "always",
    onSuccess: (...args) => {
      if (!args[0].queued) invalidarMatriculas(queryClient)
      onSuccess?.(...args)
    },
    ...restConfig,
  })
}
