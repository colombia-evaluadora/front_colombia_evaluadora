import { delay, http, HttpResponse } from "msw"

import type { CambioCorreoInput } from "@/features/establishment/employees/api/mutations/use-reactivar-por-cambio-de-correo"

// Cuentas ya activadas (E.3.COR.2): el cambio de correo queda pendiente de confirmar y sigue vigente el anterior.
// Las demás, aún sin activar, reciben de nuevo la activación en el correo nuevo (E.3.COR.1).
const cuentasActivadas = new Set(["juan.ramirez@iecentral.edu.co", "maria.lopez@iecentral.edu.co"])

export const funcionariosCambioCorreoHandlers = [
  http.post("*/api/auth/register/cval/funcionario/reactivar-por-cambio-de-correo", async ({ request }) => {
    await delay(250)
    const { correoAnterior, correoNuevo } = (await request.json()) as CambioCorreoInput
    if (!cuentasActivadas.has(correoAnterior.toLowerCase())) return HttpResponse.json({ resultado: "ACTIVACION_ENVIADA" })
    cuentasActivadas.add(correoNuevo.toLowerCase())
    return HttpResponse.json({ resultado: "CONFIRMACION_PENDIENTE" })
  }),
]
