import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { env } from "@/config/env"
import { evalCol } from "@/lib/eval-col-client"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { CLAVE_ROL_MOCK } from "@/features/inicio/lib/rol-mock"

interface RolMock {
  clave: string
  etiqueta: string
  pantalla: string
}

function leerRol() {
  try {
    return localStorage.getItem(CLAVE_ROL_MOCK) ?? "ADM"
  } catch {
    return "ADM"
  }
}

/**
 * «Ver como» (solo con mocks, como el del prototipo navegable): elige qué Inicio de rol responde el mock. La lista
 * la sirve un handler de MSW (`GET /inicio/mock/roles`), así los datos simulados no entran al código del front. Con el
 * back real no se muestra.
 */
export function SelectorRolMock() {
  const queryClient = useQueryClient()
  const [rol, setRol] = useState(leerRol)
  const roles = useQuery({
    queryKey: [...inicioKeys.all, "mock-roles"],
    queryFn: () => evalCol.getRows<RolMock>("/inicio/mock/roles"),
    enabled: env.ENABLE_API_MOCKING,
    staleTime: Infinity,
    retry: false,
  })
  if (!env.ENABLE_API_MOCKING || !roles.data?.length) return null

  const items = Object.fromEntries(roles.data.map((r) => [r.clave, `${r.etiqueta} (${r.pantalla})`]))
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-md border border-dashed border-border bg-muted/40 px-3 py-2">
      <Field variant="outlined" className="w-full sm:w-96">
        <FieldLabel htmlFor="inicio-ver-como">Ver como (solo datos de prueba)</FieldLabel>
        <Select
          items={items}
          value={rol}
          onValueChange={(v) => {
            if (!v) return
            localStorage.setItem(CLAVE_ROL_MOCK, v)
            setRol(v)
            // Todo lo del Inicio cambia de rol, menos la lista de roles.
            void queryClient.resetQueries({ queryKey: inicioKeys.all, predicate: (q) => q.queryKey[1] !== "mock-roles" })
          }}
        >
          <SelectTrigger id="inicio-ver-como">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.data.map((r) => (
              <SelectItem key={r.clave} value={r.clave}>
                {items[r.clave]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  )
}
