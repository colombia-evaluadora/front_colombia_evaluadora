import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { env } from "@/config/env"
import { evalCol } from "@/lib/eval-col-client"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { CLAVE_FUNCION_MOCK } from "@/features/evaluacion-desempeno/lib/funcion-mock"

interface FuncionMock {
  clave: string
  etiqueta: string
}

function leerFuncion() {
  try {
    return localStorage.getItem(CLAVE_FUNCION_MOCK) ?? "ATE"
  } catch {
    return "ATE"
  }
}

/**
 * «Ver como» (solo con mocks): elige con qué función responde el mock de Evaluación del Desempeño (Administrador
 * territorial, rector evaluador, apoyo, evaluado…), para revisar las vistas de cada una. La lista la sirve un handler
 * de MSW; con el back real no se muestra.
 */
export function SelectorFuncionMock() {
  const queryClient = useQueryClient()
  const [funcion, setFuncion] = useState(leerFuncion)
  const funciones = useQuery({
    queryKey: [...desempenoKeys.all, "mock-funciones"],
    queryFn: () => evalCol.getRows<FuncionMock>(`${BASE_DESEMPENO}/mock/funciones`),
    enabled: env.ENABLE_API_MOCKING,
    staleTime: Infinity,
    retry: false,
  })
  if (!env.ENABLE_API_MOCKING || !funciones.data?.length) return null

  const items = Object.fromEntries(funciones.data.map((f) => [f.clave, f.etiqueta]))
  return (
    <div className="mx-(--screen-spacing) mt-4 flex flex-wrap items-end gap-3 rounded-md border border-dashed border-border bg-muted/40 px-3 py-2">
      <Field variant="outlined" className="w-full sm:w-96">
        <FieldLabel htmlFor="desempeno-ver-como">Ver como (solo datos de prueba)</FieldLabel>
        <Select
          items={items}
          value={funcion}
          onValueChange={(v) => {
            if (!v) return
            localStorage.setItem(CLAVE_FUNCION_MOCK, v)
            setFuncion(v)
            // Todo el módulo cambia de función, menos la lista de funciones.
            void queryClient.resetQueries({ queryKey: desempenoKeys.all, predicate: (q) => q.queryKey[1] !== "mock-funciones" })
          }}
        >
          <SelectTrigger id="desempeno-ver-como">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {funciones.data.map((f) => (
              <SelectItem key={f.clave} value={f.clave}>
                {f.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  )
}
