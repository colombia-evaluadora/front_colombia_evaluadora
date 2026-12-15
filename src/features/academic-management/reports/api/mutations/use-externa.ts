import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarInformes } from "@/features/academic-management/reports/api/query/invalidar-informes"
import type { NotaExternaRegistro } from "@/features/academic-management/reports/api/types/externa"

export interface RegistrarNotasExternasInput {
  grupoId: number
  periodoId: number
  filas: NotaExternaRegistro[]
}

async function registrarNotasExternas(input: RegistrarNotasExternasInput): Promise<number> {
  const rows = await evalCol.postWriteRows<{ fk_tnota_externa: number }>("/informes/externa/registrar", {
    FK_TGRUPO: input.grupoId,
    FK_TPERIODO_EVALUACION: input.periodoId,
    FILAS: input.filas.map((f) => ({
      fkTmatricula: f.matriculaId,
      fkTasignatura: f.asignaturaId,
      nota: f.nota,
      fkTescalaValoracion: f.escalaValoracionId,
      fkTarchivo: f.archivoId,
      observacion: f.observacion?.trim() || null,
    })),
  })
  return rows.length
}

export interface CorregirNotaExternaInput {
  notaExternaId: number
  nota: number | null
  escalaValoracionId: number | null
  /** 10 a 500 caracteres. */
  motivo: string
  archivoId: number
  observacion?: string | null
}

async function corregirNotaExterna(input: CorregirNotaExternaInput): Promise<void> {
  await evalCol.postWriteRows("/informes/externa/corregir", {
    FK_TNOTA_EXTERNA: input.notaExternaId,
    NOTA: input.nota,
    FK_TESCALA_VALORACION: input.escalaValoracionId,
    MOTIVO: input.motivo.trim(),
    FK_TARCHIVO: input.archivoId,
    OBSERVACION: input.observacion?.trim() || null,
  })
}

export function useRegistrarNotasExternasMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof registrarNotasExternas> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: registrarNotasExternas,
    onSuccess: (result, variables, ...rest) => {
      void invalidarInformes(queryClient)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useCorregirNotaExternaMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof corregirNotaExterna> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: corregirNotaExterna,
    onSuccess: (result, variables, ...rest) => {
      void invalidarInformes(queryClient)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
