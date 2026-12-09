import { Button } from "@/components/ui/button"
import { LoadingLabel } from "@/components/offline/loading-label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/api-client"

import { useHistorialAplicacionQuery } from "@/features/planeador/api/query/use-seguimiento-adaptaciones-query"
import { formatoFechaHora } from "@/features/planeador/lib/seguimiento-adaptaciones"

const SIN_DATO = "—"

interface TablaHistorialAplicacionProps {
  actividadId: number
  /** `pk_tactividad_adaptacion_estudiante`. */
  pkAdaptacionEstudiante: number
}

/** Historial de cambios de un registro de aplicación (A.2.ADA.3), del más reciente al más antiguo. */
export function TablaHistorialAplicacion({ actividadId, pkAdaptacionEstudiante }: TablaHistorialAplicacionProps) {
  const { data, isPending, isError, error, refetch } = useHistorialAplicacionQuery(
    actividadId,
    pkAdaptacionEstudiante,
  )
  const cambios = data ?? []

  return (
    <section className="flex flex-col gap-2" aria-label="Historial de cambios">
      <h3 className="text-sm font-semibold">Historial de cambios{data ? ` (${cambios.length})` : ""}</h3>
      {isPending && (
        <p className="text-muted-foreground text-sm">
          <LoadingLabel>Cargando…</LoadingLabel>
        </p>
      )}
      {isError && (
        <div className="flex items-center gap-3">
          <p className="text-red text-sm" role="alert">
            {getErrorMessage(error)}
          </p>
          <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      )}
      {data && cambios.length === 0 && <p className="text-muted-foreground text-sm">Sin cambios registrados.</p>}
      {cambios.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Autor</TableHead>
              <TableHead>Valor anterior</TableHead>
              <TableHead>Valor nuevo</TableHead>
              <TableHead>Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cambios.map((cambio) => (
              <TableRow key={cambio.id}>
                <TableCell className="whitespace-nowrap">{formatoFechaHora(cambio.fecha)}</TableCell>
                <TableCell className="whitespace-normal">{cambio.autor || SIN_DATO}</TableCell>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
                  {cambio.aplicacionAnterior || SIN_DATO}
                </TableCell>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
                  {cambio.aplicacionNueva || SIN_DATO}
                </TableCell>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]">{cambio.motivo || SIN_DATO}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
