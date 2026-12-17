import { Link } from "@tanstack/react-router"
import { UsersIcon } from "@/components/ui/icons"
import { EstadoVacio } from "@/components/estado-vacio"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { paths } from "@/config/paths"

import type { LlamadoRepetido } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"
import { diaCorto } from "@/features/gestion-estudiantil/convivencia/tiempo/utils/formato"

/** Estudiantes con llamados repetidos: Estudiante, Grado/Grupo, Situaciones y Último caso (el orden lo fija el servidor). */
export function BloqueLlamados({ filas }: { filas: LlamadoRepetido[] }) {
  if (filas.length === 0)
    return <EstadoVacio icono={<UsersIcon />}>Ningún estudiante supera el número de situaciones del parámetro.</EstadoVacio>
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Estudiante</TableHead>
          <TableHead>Grado/Grupo</TableHead>
          <TableHead className="text-center">Situaciones</TableHead>
          <TableHead>Último caso</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((f) => (
          <TableRow key={f.fk_tmatricula}>
            <TableCell className="whitespace-normal [overflow-wrap:anywhere]">{f.estudiante_nombre}</TableCell>
            <TableCell>{f.grado_grupo}</TableCell>
            <TableCell className="text-center tabular-nums">{f.situaciones}</TableCell>
            <TableCell>
              {f.ultimo_caso_id != null ? (
                <Link to={paths.app.convivenciaCaso.getHref(f.ultimo_caso_id)} className="text-primary hover:underline">
                  {f.ultimo_caso_numero ?? `Caso ${f.ultimo_caso_id}`}
                </Link>
              ) : (
                (f.ultimo_caso_numero ?? "-")
              )}
              {f.ultimo_caso_fecha && <span className="text-muted-foreground"> · {diaCorto(f.ultimo_caso_fecha)}</span>}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
