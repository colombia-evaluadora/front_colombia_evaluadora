import { format, parseISO } from "date-fns"
import { es } from "date-fns/locale"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { cn } from "@/lib/utils"
import { useNotify } from "@/components/notice/notice-context"
import { SeccionPlegable } from "@/components/seccion-plegable"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SignOutIcon, WarningIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { useCerrarDemasSesiones, useCerrarSesion, useSesionesActivas } from "@/features/cuenta/api/cuenta"

function fecha(iso: string | null | undefined) {
  if (!iso) return "—"
  try {
    return format(parseISO(iso), "dd/MM/yyyy HH:mm", { locale: es })
  } catch {
    return iso
  }
}

/** Mi cuenta › Sesiones activas (§13.5): la fila de esta sesión no tiene acciones. */
export function SesionesActivas() {
  const sesiones = useSesionesActivas()
  const { notify } = useNotify()
  const cerrar = useCerrarSesion()
  const cerrarDemas = useCerrarDemasSesiones()
  const error = sesiones.error ?? cerrar.error ?? cerrarDemas.error
  const hayOtras = (sesiones.data ?? []).some((s) => !s.actual)

  return (
    // Único bloque de la pestaña: sin acordeón (CLAUDE.md §13). Texto y acción en la misma línea.
    <SeccionPlegable variante="tarjeta" titulo="Sesiones activas" sinAcordeon>
      <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm">
          Las sesiones se cierran tras 30 minutos sin actividad y duran como máximo 12 horas.
        </p>
        <Button
          size="sm"
          variant="outline"
          color="neutral"
          disabled={!hayOtras || cerrarDemas.isPending}
          onClick={() =>
            cerrarDemas.mutate(undefined, {
              onSuccess: (r) =>
                notify(r?.cerradas === 1 ? "Se cerró 1 sesión." : `Se cerraron ${r?.cerradas ?? 0} sesiones.`, { variant: "success" }),
            })
          }
        >
          {cerrarDemas.isPending ? <Spinner data-icon="inline-start" /> : <SignOutIcon data-icon="inline-start" />}
          Cerrar las demás sesiones
        </Button>
      </div>
      {error && (
        <Alert variant="destructive">
          <WarningIcon aria-hidden="true" />
          <AlertDescription>{getErrorMessage(error)}</AlertDescription>
        </Alert>
      )}
      {sesiones.isPending ? (
        <div className="flex justify-center py-6"><Spinner /></div>
      ) : (
        // Tabla del proyecto (borde, encabezado y filas como las demás). Cerrar una sesión: ícono rojo con tooltip.
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Equipo y navegador</TableHead>
              <TableHead>Inicio</TableHead>
              <TableHead>Último uso</TableHead>
              <TableHead className="w-16">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(sesiones.data ?? []).map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <span className="flex items-center gap-2">
                    {s.equipo || (s.app === "COLOMBIA-EVALUADORA" || !s.app ? "Colombia Evaluadora" : s.app)}
                    {s.actual && (
                      <Badge variant="soft" color="info">
                        Esta sesión
                      </Badge>
                    )}
                  </span>
                </TableCell>
                <TableCell className="tabular-nums">{fecha(s.inicio)}</TableCell>
                <TableCell className="tabular-nums">{s.actual ? "Ahora" : fecha(s.ultimoUso)}</TableCell>
                <TableCell className="text-right">
                  {!s.actual && (
                    <div className={cn("flex justify-end", ACTIONS_BUTTON_HOVER_CLASS)}>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              color="destructive"
                              size="icon-sm"
                              aria-label="Cerrar sesión"
                              disabled={cerrar.isPending}
                              // S.8.SES.1: al cerrarla, «Sesión cerrada.»
                              onClick={() => cerrar.mutate(s.id, { onSuccess: () => notify("Sesión cerrada.", { variant: "success" }) })}
                            />
                          }
                        >
                          <SignOutIcon />
                        </TooltipTrigger>
                        <TooltipContent>Cerrar sesión</TooltipContent>
                      </Tooltip>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      </div>
    </SeccionPlegable>
  )
}
