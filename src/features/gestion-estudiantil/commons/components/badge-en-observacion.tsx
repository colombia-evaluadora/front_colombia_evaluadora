import { Badge } from "@/components/ui/badge"

import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"

/**
 * Matrícula «En observación» por una sanción en firme (Regla 36), hasta su fecha de fin. Es información
 * sensible (Regla 1): el backend solo manda la fecha a quien puede verla; sin fecha no pinta nada.
 */
export function BadgeEnObservacion({ hasta }: { hasta: string | null | undefined }) {
  if (!hasta) return null
  return (
    <Badge variant="soft" color="warning">
      <span>En observación hasta {formatFecha(hasta)}</span>
    </Badge>
  )
}
