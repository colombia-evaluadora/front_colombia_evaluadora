import { Badge } from "@/components/ui/badge"

import { etiquetaSenal } from "@/features/gestion-estudiantil/prevencion/api/ui-mappings"

/** Marca informativa de extraedad (G.8.GAL.1) bajo el nombre del estudiante; solo etiquetas, sin factores sensibles. */
export function MarcasExtraedad({ codigos }: { codigos: string[] | null | undefined }) {
  if (!codigos?.length) return null
  return (
    <span className="flex flex-wrap gap-1 pl-2">
      {codigos.map((c) => (
        <Badge key={c} variant="soft" color="muted">
          <span>{etiquetaSenal(c)}</span>
        </Badge>
      ))}
    </span>
  )
}
