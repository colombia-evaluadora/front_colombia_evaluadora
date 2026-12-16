import { Alert, AlertDescription } from "@/components/ui/alert"
import { WarningIcon } from "@/components/ui/icons"

import type { AvisoDesactualizada } from "@/features/academic-management/reports/utils/agrupar-formativo"

/** INF.2: el informe ya emitido no recoge un cambio posterior en las observaciones de las actividades. */
export function AvisoObservacionDesactualizada({ avisos }: { avisos: AvisoDesactualizada[] }) {
  if (avisos.length === 0) return null
  return (
    <Alert variant="warning">
      <WarningIcon />
      <AlertDescription>
        <ul className="flex flex-col gap-1">
          {avisos.map((aviso) => (
            <li key={`${aviso.estudiante}-${aviso.area}-${aviso.periodo}`}>
              <strong>
                {aviso.estudiante} · {aviso.area} · {aviso.periodo}
              </strong>
              : Este informe se emitió antes de un cambio en las observaciones del período; vuelva a generar la
              observación del período y el informe.
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}
