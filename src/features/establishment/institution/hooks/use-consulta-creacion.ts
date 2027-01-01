import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { consultarCreacion } from "@/lib/cupo-licencia"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"
import { mensajeBloqueoCreacion, resaltadoBloqueoCreacion } from "@/features/establishment/institution/utils/bloqueo-creacion"

/**
 * Consulta la licencia antes de abrir el formulario de crear o convertir (Establecimiento, Regla 119): si la niega,
 * deja el mensaje del bloqueo y no sigue. La autorización definitiva la pide el guardado.
 */
export function useConsultaCreacion() {
  const queryClient = useQueryClient()
  const { notify } = useNotify()
  const { data: user } = useUser()
  const esSuperAdmin = user?.isSuperAdmin === true
  const [consultando, setConsultando] = useState(false)
  const [bloqueo, setBloqueo] = useState<{ mensaje: string; resaltado: string | null } | null>(null)

  const consultar = async (alPermitir: () => void) => {
    setConsultando(true)
    try {
      const consulta = await queryClient.fetchQuery({
        queryKey: licenciaKeys.consultaCreacion,
        queryFn: consultarCreacion,
        staleTime: 0,
      })
      const mensaje = mensajeBloqueoCreacion(consulta, esSuperAdmin)
      if (mensaje) setBloqueo({ mensaje, resaltado: resaltadoBloqueoCreacion(consulta) })
      else alPermitir()
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
    setConsultando(false)
  }

  return { consultar, consultando, bloqueo, cerrar: () => setBloqueo(null) }
}
