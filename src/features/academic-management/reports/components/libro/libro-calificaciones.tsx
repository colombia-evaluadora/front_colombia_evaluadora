import * as React from "react"

import { ExportDialog } from "@/components/export-dialog"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { PrinterIcon } from "@/components/ui/icons"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import {
  useExportLibroCalificaciones,
  type AccionLibroCalificaciones,
} from "@/features/academic-management/reports/api/mutations/export-informe"
import type { OpcionLibro } from "@/features/academic-management/reports/api/query/use-libro-opciones-query"
import { usePlanillaInformeQuery } from "@/features/academic-management/reports/api/query/use-planilla-informe-query"
import type { CeldaPlanilla } from "@/features/academic-management/reports/api/types"

const nota = (valor: number | null) =>
  valor == null ? "—" : valor.toLocaleString("es-CO", { minimumFractionDigits: 1 })

function textoCelda(celda: CeldaPlanilla): string {
  if (celda.estado === "NO_ASIGNADA") return ""
  if (celda.estado === "NO_CALIFICABLE") return celda.observacion ?? "—"
  if (celda.estado === "CALIFICADA") return celda.nota != null ? nota(celda.nota) : (celda.valoracion ?? "—")
  if (celda.estadoResultado === "NO_PRESENTO") return "No presentó"
  if (celda.estadoResultado?.startsWith("NO_ASISTIO")) return celda.estadoResultadoNombre ?? "No asistió"
  return "Pend."
}

function Selector({
  etiqueta,
  valor,
  opciones,
  onChange,
}: {
  etiqueta: string
  valor: number | null
  opciones: { id: number; nombre: string }[]
  onChange: (id: number) => void
}) {
  return (
    <Field className="w-64">
      <FieldLabel>{etiqueta}</FieldLabel>
      <Select
        items={opciones.map((o) => ({ value: String(o.id), label: o.nombre }))}
        value={valor == null ? null : String(valor)}
        onValueChange={(v) => v != null && onChange(Number(v))}
      >
        <SelectTrigger variant="outlined" aria-label={etiqueta}>
          <SelectValue placeholder="Seleccione" />
        </SelectTrigger>
        <SelectContent>
          {opciones.map((o) => (
            <SelectItem key={o.id} value={String(o.id)}>
              {o.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

const unicas = <T,>(filas: T[], id: (f: T) => number, nombre: (f: T) => string) =>
  [...new Map(filas.map((f) => [id(f), { id: id(f), nombre: nombre(f) }])).values()]

/** Pestaña «Libro de Calificaciones» (Regla 53): consulta de las ejecuciones sumativas de las áreas que dicta. */
export function LibroCalificaciones({ opciones }: { opciones: OpcionLibro[] }) {
  const [grupoId, setGrupoId] = React.useState<number | null>(null)
  const [asignaturaId, setAsignaturaId] = React.useState<number | null>(null)
  const [periodoId, setPeriodoId] = React.useState<number | null>(null)

  const delGrupo = opciones.filter((o) => o.grupoId === grupoId)
  const delArea = delGrupo.filter((o) => o.asignaturaId === asignaturaId)
  const completo = delArea.some((o) => o.periodoId === periodoId)

  const planilla = usePlanillaInformeQuery(
    completo ? { grupoId: grupoId!, asignaturaId: asignaturaId!, periodoId: periodoId! } : null,
  )
  const { notify } = useNotify()
  const exportar = useExportLibroCalificaciones()

  async function descargar(accion: AccionLibroCalificaciones) {
    const resultado = await exportar.mutateAsync({
      accion,
      grupoId: grupoId!,
      asignaturaId: asignaturaId!,
      periodoId: periodoId!,
    })
    notify(resultado.message, resultado.status === "error" ? { variant: "error" } : undefined)
    return resultado
  }

  const filas = planilla.data ?? []
  const columnas = [...(filas[0]?.actividades ?? [])].sort((a, b) => a.orden - b.orden)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <Selector
          etiqueta="Grado y grupo"
          valor={grupoId}
          opciones={unicas(opciones, (o) => o.grupoId, (o) => o.grupo)}
          onChange={(id) => {
            setGrupoId(id)
            setAsignaturaId(null)
            setPeriodoId(null)
          }}
        />
        <Selector
          etiqueta="Área"
          valor={asignaturaId}
          opciones={unicas(delGrupo, (o) => o.asignaturaId, (o) => o.asignatura)}
          onChange={(id) => {
            setAsignaturaId(id)
            setPeriodoId(null)
          }}
        />
        <Selector
          etiqueta="Período"
          valor={periodoId}
          opciones={unicas(delArea, (o) => o.periodoId, (o) => o.periodo)}
          onChange={setPeriodoId}
        />
        <div className="ml-auto flex gap-2">
          <Button
            type="button"
            variant="outline"
            color="neutral"
            disabled={!completo || exportar.isPending}
            onClick={() => void descargar("IMPRIMIR")}
          >
            <PrinterIcon data-icon="inline-start" />
            Imprimir
          </Button>
          {completo && (
            <ExportDialog
              label="Exportar"
              description="El Libro de Calificaciones tal como se ve"
              onExport={(format) => descargar(format === "excel" ? "EXPORTAR_EXCEL" : "EXPORTAR_PDF")}
            />
          )}
        </div>
      </div>

      {!completo ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Seleccione grado y grupo, área y período.</p>
      ) : planilla.isPending ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Cargando…</p>
      ) : planilla.isError ? (
        <p className="py-8 text-center text-sm text-red">No se pudo cargar el Libro de Calificaciones.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Estudiante</TableHead>
              {columnas.map((c) => (
                <TableHead key={c.actividadId} className="text-center" title={c.unidad ?? undefined}>
                  {c.titulo}
                </TableHead>
              ))}
              <TableHead className="text-center">Nota proyectada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => (
              <TableRow key={fila.matriculaId}>
                <TableCell className="whitespace-nowrap">{fila.nombreCompleto}</TableCell>
                {columnas.map((c) => {
                  const celda = fila.actividades.find((a) => a.actividadId === c.actividadId)
                  return (
                    <TableCell key={c.actividadId} className="text-center tabular-nums">
                      {celda ? textoCelda(celda) : ""}
                    </TableCell>
                  )
                })}
                <TableCell className="text-center font-semibold tabular-nums">
                  {nota(fila.definitivaGuardada ?? fila.definitivaProyectada)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
