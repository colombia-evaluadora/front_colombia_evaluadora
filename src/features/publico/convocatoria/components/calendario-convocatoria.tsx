import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { ConvocatoriaPublica, EstadoEtapa } from "@/features/publico/convocatoria/api/convocatoria"
import { formatoRango } from "@/features/publico/convocatoria/lib/formato"

const ESTADO_ETAPA: Record<EstadoEtapa, { label: string; color: "neutral" | "info"; variant: "soft" | "outline" }> = {
  FINALIZADA: { label: "Finalizada", color: "neutral", variant: "soft" },
  EN_CURSO: { label: "En curso", color: "info", variant: "soft" },
  PROXIMA: { label: "Próxima", color: "info", variant: "outline" },
}

export function CalendarioConvocatoria({ calendario }: { calendario: ConvocatoriaPublica["calendario"] }) {
  const version = (
    <Badge variant="soft" color="info">
      Versión {calendario.version}
    </Badge>
  )
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold">Calendario</h2>
        {calendario.cambio ? (
          <Tooltip>
            <TooltipTrigger render={<span className="cursor-help" />}>{version}</TooltipTrigger>
            <TooltipContent>{calendario.cambio}</TooltipContent>
          </Tooltip>
        ) : (
          version
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="max-sm:px-2">Etapa</TableHead>
            <TableHead className="max-sm:px-2">Fecha</TableHead>
            <TableHead className="max-sm:px-2">Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {calendario.etapas.map((e) => {
            const estado = ESTADO_ETAPA[e.estado]
            return (
              <TableRow key={e.etapa}>
                <TableCell className="font-medium whitespace-normal max-sm:px-2">{e.etapa}</TableCell>
                <TableCell className="whitespace-normal max-sm:px-2">{formatoRango(e.desde, e.hasta)}</TableCell>
                <TableCell className="max-sm:px-2">
                  <Badge variant={estado.variant} color={estado.color}>
                    {estado.label}
                  </Badge>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </section>
  )
}
