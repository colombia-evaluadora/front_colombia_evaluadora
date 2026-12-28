import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { env } from "@/config/env"
import { api } from "@/lib/api-client"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"
import { CLAVE_ESCENARIO_LICENCIA } from "@/features/administration/licencia/lib/escenario-mock"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import { navigationKeys } from "@/features/navigation/api/query-keys"

interface EscenarioMock {
  clave: string
  etiqueta: string
}

function leerEscenario() {
  try {
    return localStorage.getItem(CLAVE_ESCENARIO_LICENCIA) ?? "vigente"
  } catch {
    return "vigente"
  }
}

/**
 * Como «Ver como» del Inicio (solo con mocks): elige el estado de la licencia y del entorno que responde el mock, para
 * revisar los bloqueos de crear y convertir (E.1.EST.4 a 4h, E.2.MOV.2a). Con el back real no se muestra.
 */
export function SelectorLicenciaMock() {
  const queryClient = useQueryClient()
  const [escenario, setEscenario] = useState(leerEscenario)
  const escenarios = useQuery({
    queryKey: licenciaKeys.mockEscenarios,
    queryFn: () => api.get<EscenarioMock[]>("/licencia/mock/escenarios"),
    enabled: env.ENABLE_API_MOCKING,
    staleTime: Infinity,
    retry: false,
  })
  if (!env.ENABLE_API_MOCKING || !escenarios.data?.length) return null

  const items = Object.fromEntries(escenarios.data.map((e) => [e.clave, e.etiqueta]))
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-md border border-dashed border-border bg-muted/40 px-3 py-2">
      <Field variant="outlined" className="w-full sm:w-96">
        <FieldLabel htmlFor="licencia-mock">Licencia (solo datos de prueba)</FieldLabel>
        <Select
          items={items}
          value={escenario}
          onValueChange={(v) => {
            if (!v) return
            localStorage.setItem(CLAVE_ESCENARIO_LICENCIA, v)
            setEscenario(v)
            void queryClient.resetQueries({
              queryKey: licenciaKeys.all,
              predicate: (q) => q.queryKey[1] !== licenciaKeys.mockEscenarios[1],
            })
            void queryClient.invalidateQueries({ queryKey: establishmentKeys.all })
            void queryClient.invalidateQueries({ queryKey: navigationKeys.all })
          }}
        >
          <SelectTrigger id="licencia-mock">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {escenarios.data.map((e) => (
              <SelectItem key={e.clave} value={e.clave}>
                {e.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  )
}
