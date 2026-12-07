import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SELECCIONE_VALUE, toSelectItemsMap, type SelectOption } from "@/lib/catalog-options"
import type { NivelCalendario } from "@/features/planeador/lib/calendario-niveles"

interface PlaneadorSelectorNivelProps {
  niveles: NivelCalendario[]
  /** `undefined` = «Todos los niveles». */
  nivelId: number | undefined
  onNivel: (nivelId: number | undefined) => void
}

/** Una opción por referente curricular, más «Todos los niveles». */
export function PlaneadorSelectorNivel({ niveles, nivelId, onNivel }: PlaneadorSelectorNivelProps) {
  const opciones: SelectOption<number>[] = [
    { value: SELECCIONE_VALUE, label: "Todos los niveles" },
    ...niveles.map((n) => ({ value: n.id, label: n.nombre })),
  ]
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-sm">Nivel de enseñanza</span>
      <Select
        items={toSelectItemsMap(opciones)}
        value={nivelId ?? SELECCIONE_VALUE}
        onValueChange={(v) => onNivel(v === SELECCIONE_VALUE || v == null ? undefined : Number(v))}
      >
        <SelectTrigger variant="outlined" aria-label="Nivel de enseñanza" className="w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {opciones.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
