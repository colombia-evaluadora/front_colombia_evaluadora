import { SelectOpciones } from "@/components/select-opciones"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { LIMITES_CALIDAD, type CorteValores } from "@/features/configuracion-reportes/api/types-calidad"
import { MESES } from "@/features/configuracion-reportes/lib/calidad"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"

const OPCIONES_MES = MESES.map((m, i) => ({ value: String(i + 1), label: m }))
const soloDigitos = (v: string) => v.replace(/\D/g, "")

/** Fechas de corte (R.3.CAL.1): nombre, mes y día de cada corte de la versión. */
export function TablaCortesCalidad({
  cortes,
  soloLectura,
  onChange,
}: {
  cortes: CorteValores[]
  soloLectura: boolean
  onChange: (cortes: CorteValores[]) => void
}) {
  const cambiar = (i: number, cambio: Partial<CorteValores>) => onChange(cortes.map((c, j) => (j === i ? { ...c, ...cambio } : c)))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nombre</TableHead>
          <TableHead>Mes</TableHead>
          <TableHead>Día</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cortes.length === 0 && (
          <TableRow>
            <TableCell colSpan={4} className="text-center text-muted-foreground">
              No hay fechas de corte.
            </TableCell>
          </TableRow>
        )}
        {cortes.map((c, i) => (
          <TableRow key={i}>
            <TableCell>
              <Input
                variant="outlined"
                aria-label={`Nombre del corte ${i + 1}`}
                maxLength={LIMITES_CALIDAD.corteNombreMax}
                disabled={soloLectura}
                value={c.nombre}
                onChange={(e) => cambiar(i, { nombre: e.target.value })}
              />
            </TableCell>
            <TableCell>
              <SelectOpciones
                variant="outlined"
                aria-label={`Mes del corte ${i + 1}`}
                size="sm"
                disabled={soloLectura}
                opciones={OPCIONES_MES}
                value={c.mes}
                onValueChange={(mes) => cambiar(i, { mes })}
              />
            </TableCell>
            <TableCell>
              <Input
                variant="outlined"
                aria-label={`Día del corte ${i + 1}`}
                inputMode="numeric"
                className="w-20"
                maxLength={2}
                disabled={soloLectura}
                value={c.dia}
                onChange={(e) => cambiar(i, { dia: soloDigitos(e.target.value) })}
              />
            </TableCell>
            <TableCell>
              <BotonQuitar label={`Quitar el corte ${c.nombre.trim() || i + 1}`} disabled={soloLectura} onClick={() => onChange(cortes.filter((_, j) => j !== i))} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
