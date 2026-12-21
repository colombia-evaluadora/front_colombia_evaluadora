import { useMutation, useQueryClient, type UseMutationOptions } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { subirSoportesDesempeno } from "@/features/evaluacion-desempeno/api/mutations/soporte"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toAgregarParticipanteBody, type AgregarParticipanteValores } from "@/features/evaluacion-desempeno/api/rows"
import type { AlcanceApoyo } from "@/features/evaluacion-desempeno/api/types"

/**
 * Hook de una mutación de Ciclos: toda escritura cambia cantidades de los listados y del detalle, así que invalida el
 * prefijo entero `desempenoKeys.ciclos.all` (CLAUDE.md §7).
 */
function useMutacionCiclos<TData, TVars>(fn: (v: TVars) => Promise<TData>, mutationConfig?: UseMutationOptions<TData, Error, TVars>) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    ...rest,
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: desempenoKeys.ciclos.all })
      onSuccess?.(...args)
    },
  })
}

// --- Ciclos del establecimiento -----------------------------------------------------------------------------

/** Abre el ciclo (D.1.CIC.3): congela cronograma y protocolo y genera los participantes propuestos. */
export const abrirCiclo = (v: { establecimientoId: number; anio: number; calendario: string }) =>
  evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/ciclos`, { FK_ESTABLECIMIENTO: v.establecimientoId, ANIO: v.anio, CALENDARIO: v.calendario })

export const useAbrirCiclo = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof abrirCiclo> } = {}) =>
  useMutacionCiclos(abrirCiclo, mutationConfig)

/** Cierra el ciclo (D.1.CIC.4): no se agregan participantes; las evaluaciones sin terminar siguen su curso. */
export const cerrarCiclo = (id: number) => evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/ciclos/${id}/cerrar`)

export const useCerrarCiclo = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof cerrarCiclo> } = {}) =>
  useMutacionCiclos(cerrarCiclo, mutationConfig)

/** Reabre un ciclo Cerrado (D.1.REC.4), solo para las evaluaciones que no están En firme. */
export const reabrirCiclo = (v: { id: number; motivo: string }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/ciclos/${v.id}/reabrir`, { MOTIVO: v.motivo.trim() })

export const useReabrirCiclo = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof reabrirCiclo> } = {}) =>
  useMutacionCiclos(reabrirCiclo, mutationConfig)

// --- Participantes ------------------------------------------------------------------------------------------

export const agregarParticipante = (v: { cicloId: number; valores: AgregarParticipanteValores }) =>
  evalCol.postRow<{ id_evaluacion: number }>(`${BASE_DESEMPENO}/ciclos/${v.cicloId}/participantes`, toAgregarParticipanteBody(v.valores))

export const useAgregarParticipante = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof agregarParticipante> } = {}) =>
  useMutacionCiclos(agregarParticipante, mutationConfig)

/** Excluye del ciclo (D.1.PAR.4): motivo de la lista y soporte. Se avisa a la persona con el motivo. */
export const excluirParticipante = async (v: { idEvaluacion: number; motivo: string; soportes: File[] }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/evaluaciones/${v.idEvaluacion}/excluir`, {
    MOTIVO: v.motivo,
    SOPORTES: await subirSoportesDesempeno(v.soportes),
  })

export const useExcluirParticipante = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof excluirParticipante> } = {}) =>
  useMutacionCiclos(excluirParticipante, mutationConfig)

/** Reincorpora (D.1.PAR.6): de Excluida del ciclo a En seguimiento, solo con el ciclo Abierto. */
export const reincorporarParticipante = async (v: { idEvaluacion: number; motivo: string; soportes: File[] }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/evaluaciones/${v.idEvaluacion}/reincorporar`, {
    MOTIVO: v.motivo.trim(),
    SOPORTES: await subirSoportesDesempeno(v.soportes),
  })

export const useReincorporarParticipante = ({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof reincorporarParticipante> } = {}) => useMutacionCiclos(reincorporarParticipante, mutationConfig)

/** Designa apoyo del evaluador (D.1.PAR.5) para una evaluación, para todo el ciclo o por sede y jornada. */
export const designarApoyo = (v: {
  cicloId: number
  funcionarios: number[]
  alcance: AlcanceApoyo
  idEvaluacion: number | null
  sedeId: number | null
  jornada: string | null
}) =>
  evalCol.postRow<{ ok: boolean }>(`${BASE_DESEMPENO}/ciclos/${v.cicloId}/apoyos`, {
    FUNCIONARIOS: v.funcionarios,
    ALCANCE: v.alcance,
    FK_EVALUACION: v.alcance === "EVALUACION" ? v.idEvaluacion : null,
    FK_SEDE: v.alcance === "SEDE_JORNADA" ? v.sedeId : null,
    JORNADA: v.alcance === "SEDE_JORNADA" ? v.jornada : null,
  })

export const useDesignarApoyo = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof designarApoyo> } = {}) =>
  useMutacionCiclos(designarApoyo, mutationConfig)

// --- Vista territorial --------------------------------------------------------------------------------------

/** Abre el ciclo de rectores (D.1.REC.5) con los rectores elegibles de los establecimientos oficiales. */
export const abrirCicloRectores = (v: { anio: number; calendario: string }) =>
  evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/ciclos-rectores`, { ANIO: v.anio, CALENDARIO: v.calendario })

export const useAbrirCicloRectores = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof abrirCicloRectores> } = {}) =>
  useMutacionCiclos(abrirCicloRectores, mutationConfig)

/** Asigna el evaluador de rectores (D.1.REC.6) por grupo de establecimientos o por rector. */
export const asignarEvaluadorRectores = (v: {
  cicloId: number
  asignarPor: "GRUPO" | "RECTOR"
  establecimientos: number[]
  evaluaciones: number[]
  usuarioId: number
  acto: string
}) =>
  evalCol.postRow<{ actualizadas: number }>(`${BASE_DESEMPENO}/ciclos-rectores/${v.cicloId}/evaluadores`, {
    ASIGNAR_POR: v.asignarPor,
    ESTABLECIMIENTOS: v.asignarPor === "GRUPO" ? v.establecimientos : [],
    EVALUACIONES: v.asignarPor === "RECTOR" ? v.evaluaciones : [],
    FK_USUARIO: v.usuarioId,
    ACTO_DESIGNACION: v.acto.trim() || null,
  })

export const useAsignarEvaluadorRectores = ({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof asignarEvaluadorRectores> } = {}) => useMutacionCiclos(asignarEvaluadorRectores, mutationConfig)

/** Asigna el superior jerárquico (D.1.REC.7) del ciclo de rectores o de los ciclos de los establecimientos. */
export const asignarSuperiorJerarquico = (v: {
  aplicaA: "CICLO_RECTORES" | "ESTABLECIMIENTOS"
  cicloId: number | null
  usuarioId: number
  acto: string
}) =>
  evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/superiores-jerarquicos`, {
    APLICA_A: v.aplicaA,
    FK_CICLO: v.aplicaA === "CICLO_RECTORES" ? v.cicloId : null,
    ESTABLECIMIENTOS: [],
    FK_USUARIO: v.usuarioId,
    ACTO_DESIGNACION: v.acto.trim() || null,
  })

export const useAsignarSuperiorJerarquico = ({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof asignarSuperiorJerarquico> } = {}) => useMutacionCiclos(asignarSuperiorJerarquico, mutationConfig)
