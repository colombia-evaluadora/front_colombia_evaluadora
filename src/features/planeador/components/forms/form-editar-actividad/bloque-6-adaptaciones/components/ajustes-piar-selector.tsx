import { Checkbox } from "@/components/ui/checkbox"
import type { SugerenciaPiar } from "@/features/planeador/api/query/use-piar-actividad-queries"

/** «Ajustes del PIAR que aplica»: los de los estudiantes marcados, agrupados por estudiante; sin ninguno no se muestra. */
export function AjustesPiarSelector({
  ajustes,
  seleccionados,
  disabled,
  onChange,
}: {
  ajustes: SugerenciaPiar[]
  seleccionados: number[]
  disabled: boolean
  onChange: (ids: number[]) => void
}) {
  if (!ajustes.length) return null
  const porEstudiante = new Map<string, SugerenciaPiar[]>()
  for (const a of ajustes) porEstudiante.set(a.estudiante_nombre, [...(porEstudiante.get(a.estudiante_nombre) ?? []), a])
  return (
    <fieldset className="mt-4 flex flex-col gap-2">
      <legend className="text-sm font-medium">Ajustes del PIAR que aplica</legend>
      {[...porEstudiante].map(([estudiante, lista]) => (
        <div key={estudiante} className="flex flex-col gap-1">
          <span className="text-muted-foreground text-xs">{estudiante}</span>
          {lista.map((a) => (
            <label key={a.fk_tpiar_ajuste} className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={seleccionados.includes(a.fk_tpiar_ajuste)}
                disabled={disabled}
                onCheckedChange={(marcado) =>
                  onChange(
                    marcado
                      ? [...seleccionados, a.fk_tpiar_ajuste]
                      : seleccionados.filter((id) => id !== a.fk_tpiar_ajuste),
                  )
                }
              />
              <span>
                {a.tipo_ajuste} · {a.descripcion}
              </span>
            </label>
          ))}
        </div>
      ))}
    </fieldset>
  )
}
