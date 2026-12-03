"use no memo"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { useNavigate } from "@tanstack/react-router"

import { paths } from "@/config/paths"

export function EnrollmentDetailPage() {
  const navigate = useNavigate()
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle ruta="Inscripciones" onVolver={() => navigate({ to: paths.app.coberturaInscritos.getHref() } as never)}>
          Detalle de inscripción
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
          Detalle del inscrito. Pendiente de implementar.
        </div>
      </TableScreenBody>
    </TableScreen>
  )
}
