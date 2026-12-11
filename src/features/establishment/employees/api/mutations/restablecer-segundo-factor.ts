import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { employeeKeys } from "@/features/establishment/employees/api/query-keys"

interface RestablecerSegundoFactorVars {
  funcionarioId: number
  establecimientoId: number
  motivo: string
}

/**
 * E.3.FAC.1 · Funcionarios — restablecer segundo factor (Administración del Sistema §13.3). Va a auth-center
 * (`/auth/segundo-factor/...`, no a eval-col) porque además de borrar la app y los códigos de respaldo tiene que
 * cerrar las sesiones del funcionario y olvidar sus equipos recordados (Redis). El permiso lo decide la base:
 * EDITAR en el menú FUNCIONARIOS_SEGUNDO_FACTOR del establecimiento, con rango sobre el funcionario y nunca sobre
 * uno mismo. El funcionario queda con el segundo factor inactivo y recibe un correo.
 */
function restablecerSegundoFactor({
  funcionarioId,
  establecimientoId,
  motivo,
}: RestablecerSegundoFactorVars) {
  return api.post<void>(`/auth/segundo-factor/funcionarios/${funcionarioId}/restablecer`, {
    establecimiento: establecimientoId,
    motivo,
  })
}

export function useRestablecerSegundoFactorFuncionario() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: restablecerSegundoFactor,
    // La acción sale solo con el segundo factor activo: el listado la quita.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  })
}
