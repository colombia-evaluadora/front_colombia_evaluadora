import { SelectOpciones } from "@/components/select-opciones"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import type { CicloValores, EdadValores } from "@/features/configuracion-reportes/api/types-calidad"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"

export interface OpcionGrado {
  value: string
  label: string
}

const soloDigitos = (v: string) => v.replace(/\D/g, "")

function CampoEdad({ etiqueta, valor, disabled, onChange }: { etiqueta: string; valor: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <Input variant="outlined" aria-label={etiqueta} inputMode="numeric" className="w-20" maxLength={2} disabled={disabled} value={valor} onChange={(e) => onChange(soloDigitos(e.target.value))} />
  )
}

/** Límites de edad atípica por grado (C4): un grado por fila con su edad mínima y máxima. */
export function TablaEdadesCalidad({
  edades,
  grados,
  soloLectura,
  onChange,
}: {
  edades: EdadValores[]
  grados: OpcionGrado[]
  soloLectura: boolean
  onChange: (edades: EdadValores[]) => void
}) {
  const cambiar = (i: number, cambio: Partial<EdadValores>) => onChange(edades.map((e, j) => (j === i ? { ...e, ...cambio } : e)))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Grado</TableHead>
          <TableHead>Edad mínima</TableHead>
          <TableHead>Edad máxima</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {edades.length === 0 && (
          <TableRow>
            <TableCell colSpan={4} className="text-center text-muted-foreground">
              No hay límites de edad.
            </TableCell>
          </TableRow>
        )}
        {edades.map((e, i) => (
          <TableRow key={i}>
            <TableCell>
              <SelectOpciones variant="outlined" aria-label={`Grado del límite ${i + 1}`} size="sm" disabled={soloLectura} opciones={grados} value={e.grado} onValueChange={(grado) => cambiar(i, { grado })} />
            </TableCell>
            <TableCell>
              <CampoEdad etiqueta={`Edad mínima del límite ${i + 1}`} valor={e.edadMinima} disabled={soloLectura} onChange={(edadMinima) => cambiar(i, { edadMinima })} />
            </TableCell>
            <TableCell>
              <CampoEdad etiqueta={`Edad máxima del límite ${i + 1}`} valor={e.edadMaxima} disabled={soloLectura} onChange={(edadMaxima) => cambiar(i, { edadMaxima })} />
            </TableCell>
            <TableCell>
              <BotonQuitar label={`Quitar el límite ${i + 1}`} disabled={soloLectura} onClick={() => onChange(edades.filter((_, j) => j !== i))} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Edades mínimas de los ciclos de adultos (C6): un ciclo (grados 21 a 26) por fila. */
export function TablaCiclosCalidad({
  ciclos,
  grados,
  soloLectura,
  onChange,
}: {
  ciclos: CicloValores[]
  grados: OpcionGrado[]
  soloLectura: boolean
  onChange: (ciclos: CicloValores[]) => void
}) {
  const cambiar = (i: number, cambio: Partial<CicloValores>) => onChange(ciclos.map((c, j) => (j === i ? { ...c, ...cambio } : c)))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ciclo</TableHead>
          <TableHead>Edad mínima</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ciclos.length === 0 && (
          <TableRow>
            <TableCell colSpan={3} className="text-center text-muted-foreground">
              No hay ciclos de adultos.
            </TableCell>
          </TableRow>
        )}
        {ciclos.map((c, i) => (
          <TableRow key={i}>
            <TableCell>
              <SelectOpciones variant="outlined" aria-label={`Ciclo ${i + 1}`} size="sm" disabled={soloLectura} opciones={grados} value={c.grado} onValueChange={(grado) => cambiar(i, { grado })} />
            </TableCell>
            <TableCell>
              <CampoEdad etiqueta={`Edad mínima del ciclo ${i + 1}`} valor={c.edadMinima} disabled={soloLectura} onChange={(edadMinima) => cambiar(i, { edadMinima })} />
            </TableCell>
            <TableCell>
              <BotonQuitar label={`Quitar el ciclo ${i + 1}`} disabled={soloLectura} onClick={() => onChange(ciclos.filter((_, j) => j !== i))} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
