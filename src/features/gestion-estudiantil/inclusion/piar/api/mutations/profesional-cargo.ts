import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { PROFESIONAL_CARGO } from "@/features/gestion-estudiantil/inclusion/piar/api/query-keys"
import { invalidarModulos } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

export type OperacionProfesional =
  /** ASG.1: asigna o reasigna a un estudiante. */
  | { tipo: "asignar"; matricula: number; funcionario: number }
  /** ASG.3: el mismo profesional para varios, todo o nada. */
  | { tipo: "varios"; matriculas: number[]; funcionario: number }
  /** ASG.4: el Profesional de orientación se toma a cargo a un estudiante sin profesional. */
  | { tipo: "tomar"; matricula: number }

const enviar = (op: OperacionProfesional) => {
  switch (op.tipo) {
    case "asignar":
      return evalCol.postWriteRows(PROFESIONAL_CARGO, { FK_MATRICULA: op.matricula, FK_FUNCIONARIO: op.funcionario })
    case "varios":
      return evalCol.postWriteRows(`${PROFESIONAL_CARGO}/varios`, { MATRICULAS: op.matriculas, FK_FUNCIONARIO: op.funcionario })
    case "tomar":
      return evalCol.postWriteRows(`${PROFESIONAL_CARGO}/tomar`, { FK_MATRICULA: op.matricula })
  }
}

/** Escribe la asignación y recalcula lista y fichas: el listado trae la columna y las banderas. */
export function useProfesionalCargoMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: enviar,
    onSuccess: () => invalidarModulos(queryClient, "piar"),
  })
}
