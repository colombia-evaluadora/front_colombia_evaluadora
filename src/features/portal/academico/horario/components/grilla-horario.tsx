import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { FilaHorario } from "@/features/portal/academico/api/types"
import { diasVisibles, rotuloReceso } from "@/features/portal/academico/utils/horario"

/** Grilla Hora × día del grupo; el receso ocupa toda la fila. */
export function GrillaHorario({ filas }: { filas: FilaHorario[] }) {
  const dias = diasVisibles(filas)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Hora</TableHead>
          {dias.map((d) => (
            <TableHead key={d.indice}>{d.nombre}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((fila) =>
          fila.tipo === "RECESO" ? (
            <TableRow key={fila.orden}>
              <TableCell colSpan={dias.length + 1} className="bg-muted text-center text-muted-foreground">
                {rotuloReceso(fila)}
              </TableCell>
            </TableRow>
          ) : (
            <TableRow key={fila.orden}>
              <TableCell className="whitespace-nowrap font-semibold tabular-nums">{fila.franja}</TableCell>
              {dias.map((d) => {
                const celda = fila.dias[d.indice]
                return (
                  <TableCell key={d.indice} className="whitespace-normal align-top">
                    {celda?.asignatura && (
                      <div className="flex flex-col items-start gap-1">
                        <Badge variant="soft" color="neutral">
                          {celda.asignatura}
                        </Badge>
                        {celda.docente && <span className="text-muted-foreground text-xs">{celda.docente}</span>}
                      </div>
                    )}
                  </TableCell>
                )
              })}
            </TableRow>
          ),
        )}
      </TableBody>
    </Table>
  )
}
