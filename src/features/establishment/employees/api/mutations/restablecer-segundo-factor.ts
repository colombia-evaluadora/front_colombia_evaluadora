import { useMutation } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

/**
 * E.3.FAC.1 · Funcionarios — restablecer segundo factor (Administración del Sistema §13.3): el funcionario configura de
 * nuevo la verificación en dos pasos en su siguiente ingreso y se le cierran las sesiones. Pendiente en el back
 * (docs/matricula/pendientes-back.md, «Restablecer segundo factor de un funcionario»): el de Superadministradores
 * (`/auth/segundo-factor/restablecer`) pide el correo, que el listado de funcionarios no trae.
 */
export function useRestablecerSegundoFactorFuncionario() {
  return useMutation({
    mutationFn: (v: { funcionarioId: number; motivo: string }) =>
      evalCol.postRow(`/establecimientos/funcionarios/${v.funcionarioId}/restablecer-segundo-factor`, { MOTIVO: v.motivo }),
  })
}
