import { useAuth } from "@/features/auth/hooks/use-auth"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useResponsablesAccionQuery } from "@/features/gestion-estudiantil/convivencia/api/query/use-funcionarios-involucrables-query"
import { useBusquedaDiferida } from "@/features/gestion-estudiantil/convivencia/hooks/use-comite-busqueda"

interface Props {
  casoId: number | undefined
  value: { id: string; nombre: string }
  onChange: (value: { id: string; nombre: string }) => void
}

/** «Responsable» de la acción: sin elegir, es quien registra. */
export function ComboResponsableAccion({ casoId, value, onChange }: Props) {
  const { user } = useAuth()
  const { setTexto, busqueda } = useBusquedaDiferida()
  const q = useResponsablesAccionQuery(casoId, busqueda)
  const filas = q.data ?? []
  const opciones = filas.map((f) => ({
    value: String(f.fk_tfuncionario),
    label: [f.nombre, f.cargo_nombre].filter(Boolean).join(" · "),
  }))
  if (value.id && !opciones.some((o) => o.value === value.id)) opciones.unshift({ value: value.id, label: value.nombre })
  return (
    <ComboOpciones
      id="accion-responsable"
      label="Responsable"
      required
      size="default"
      todos={user?.name ? `${user.name} (quien registra)` : "Quien registra"}
      value={value.id}
      options={opciones}
      onInputChange={setTexto}
      onChange={(id) => onChange({ id, nombre: filas.find((f) => String(f.fk_tfuncionario) === id)?.nombre ?? "" })}
    />
  )
}
