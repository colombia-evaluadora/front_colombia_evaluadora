import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap } from "@/lib/catalog-options"

import type { InstrumentoNivel } from "@/features/planeador/api/types/planilla"

interface SelectorNivelProps {
  niveles: InstrumentoNivel[]
  nivelId: number | undefined
  disabled: boolean
  onSelect: (nivel: InstrumentoNivel) => void
}

export function SelectorNivel({ niveles, nivelId, disabled, onSelect }: SelectorNivelProps) {
  const etiqueta = (n: InstrumentoNivel) => `${n.etiqueta || n.descripcion} · ${n.ponderacion}`
  const items = toSelectItemsMap(niveles.map((n) => ({ value: n.pk, label: etiqueta(n) })))
  return (
    <Select
      items={items}
      value={nivelId != null ? String(nivelId) : null}
      disabled={disabled}
      onValueChange={(v) => {
        const nivel = niveles.find((n) => String(n.pk) === v)
        if (nivel) onSelect(nivel)
      }}
    >
      <SelectTrigger variant="outlined" className="min-w-32" aria-label="Nivel">
        <SelectValue placeholder="Elegir" />
      </SelectTrigger>
      <SelectContent>
        {niveles.map((n) => (
          <SelectItem key={n.pk} value={String(n.pk)}>
            <span className="flex flex-col">
              <span className="font-semibold">{etiqueta(n)}</span>
              {n.etiqueta && n.descripcion && <span className="text-muted-foreground text-xs">{n.descripcion}</span>}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
