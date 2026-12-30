import { useRotuloArea } from "@/features/academic-management/reports/lib/rotulo-area-context"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { Checkbox } from "@/components/ui/checkbox"
import { InfoIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import type { FilaInforme } from "@/features/academic-management/reports/api/types"
import type {
  ColumnaAsignatura,
  EstudianteFilas,
} from "@/features/academic-management/reports/utils/agrupar-filas"
import { formatoEstadoMatricula } from "@/features/academic-management/reports/utils/estado-matricula"
import type { HomologadaSeleccionada } from "@/features/academic-management/reports/components/dialogs/dialog-homologada-origen"
import type { MarcasPeriodo } from "@/features/academic-management/reports/utils/periodos-marcados"
import { EtiquetaPeriodoMarcable } from "@/features/academic-management/reports/components/marca-periodo"
import { CeldaNota } from "@/features/academic-management/reports/components/table/celda-nota"
import { formatNota } from "@/features/academic-management/reports/utils/formato-nota"
import {
  CeldasEspeciales,
  EncabezadoColumnasEspeciales,
  EncabezadoGruposEspeciales,
  type ColumnasEspeciales,
} from "@/features/academic-management/reports/components/table/columnas-especiales"
import {
  CeldaUltimaActualizacion,
  EncabezadoUltimaActualizacion,
} from "@/features/academic-management/reports/components/ultima-actualizacion"

interface GradesTableProps {
  estudiantes: EstudianteFilas[]
  columnas: ColumnaAsignatura[]
  seleccionados: Set<number>
  onToggleEstudiante: (matriculaId: number) => void
  onToggleTodos: () => void
  /** Con varios períodos a la vista: check por período en la columna "Pe"
   *  de los seleccionados, para elegir a qué período aplica cada acción. */
  mostrarMarcas: boolean
  marcas: MarcasPeriodo
  onToggleMarca: (matriculaId: number, periodoId: number) => void
  /** Último guardado por (matrícula, período), ver `useUltimaActualizacionQuery`. */
  fechas: Map<string, string> | undefined
  onAbrirHomologada: (homologada: HomologadaSeleccionada) => void
  /** Grupos de columnas de adscripción e instituciones externas; las áreas externas ya no vienen en `columnas`. */
  especiales: ColumnasEspeciales
}

function CeldaPromedio({ fila }: { fila: FilaInforme }) {
  if (fila.modoPeriodo === "requerido") {
    return (
      <Tooltip>
        <TooltipTrigger className="text-amber-600 italic outline-none dark:text-amber-500">
          {formatNota(fila.promedioProyectado)}
        </TooltipTrigger>
        <TooltipContent>Mínimo del grado para aprobar.</TooltipContent>
      </Tooltip>
    )
  }
  if (esResumenProyectado(fila)) return <SinResumen />
  return <span>{formatNota(fila.promedioGuardado)}</span>
}

/**
 * Período sin consolidar: las notas por asignatura se muestran proyectadas,
 * pero el promedio, el puesto y las aprobadas/reprobadas que salen de ellas
 * no (pedido de revisión). El back los sigue calculando
 * (`promedioProyectado`, `puesto`, `aprobadas`, `reprobadas`): si vuelven a
 * pedirlos, basta con quitar esta condición.
 */
function esResumenProyectado(fila: FilaInforme) {
  return fila.modoPeriodo === "real" && fila.promedioGuardado == null
}

function SinResumen() {
  return (
    <span className="text-muted-foreground" title="Período sin consolidar">
      --
    </span>
  )
}

const COLUMNAS_RESUMEN = [
  { key: "puesto", label: "Pto.", descripcion: "Puesto dentro del grupo" },
  { key: "promedio", label: "RA", descripcion: "Rendimiento académico" },
  { key: "aprobadas", label: "Gan.", descripcion: "Asignaturas ganadas (aprobadas)" },
  { key: "reprobadas", label: "Perd.", descripcion: "Asignaturas perdidas (reprobadas)" },
] as const

/**
 * A.5.LIS.4: de la casilla a «Perd.» quedan fijas al desplazar a lo ancho, así que su ancho no puede salir del
 * contenido. En celular no se fijan: ocuparían toda la pantalla.
 */
const ANCHOS_FIJOS = [44, 216, 76, 56, 64, 56, 56] as const
const FIJA = "md:sticky md:z-10"
const fija = (i: number) => ({
  left: ANCHOS_FIJOS.slice(0, i).reduce((suma, ancho) => suma + ancho, 0),
  width: ANCHOS_FIJOS[i],
  minWidth: ANCHOS_FIJOS[i],
  maxWidth: ANCHOS_FIJOS[i],
})
/** Los bordes van en cada celda: con `border-collapse` no acompañan a las columnas fijas. */
const TH = "border-b border-border py-3 font-bold"
const TD = "border-b border-border"

function valorResumen(fila: FilaInforme, key: (typeof COLUMNAS_RESUMEN)[number]["key"]) {
  switch (key) {
    case "puesto":
      return fila.puesto != null ? String(fila.puesto) : "—"
    case "aprobadas":
      return String(fila.aprobadas)
    case "reprobadas":
      return String(fila.reprobadas)
    default:
      return null
  }
}

export function GradesTable({
  estudiantes,
  columnas,
  seleccionados,
  onToggleEstudiante,
  onToggleTodos,
  mostrarMarcas,
  marcas,
  onToggleMarca,
  fechas,
  onAbrirHomologada,
  especiales,
}: GradesTableProps) {
  const areas = pluralizarRotulo(useRotuloArea())
  const conGrupos = especiales.adscripcion.length > 0 || especiales.externas.length > 0
  const rowSpan = conGrupos ? 2 : undefined
  const todosSeleccionados =
    estudiantes.length > 0 && estudiantes.every((e) => seleccionados.has(e.matriculaId))

  if (estudiantes.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No se encontraron estudiantes para lo seleccionado.
      </p>
    )
  }

  return (
    <div className="scrollbar-slim relative max-h-[70vh] overflow-auto rounded-md border border-input">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
        <thead className="sticky top-0 z-20 [&_th]:bg-muted">
          <tr>
            <th rowSpan={rowSpan} style={fija(0)} className={cn(TH, FIJA, "px-3 align-bottom")}>
              <Checkbox
                aria-label="Seleccionar todos"
                checked={todosSeleccionados}
                onCheckedChange={onToggleTodos}
              />
            </th>
            <th rowSpan={rowSpan} style={fija(1)} className={cn(TH, FIJA, "px-3 text-left align-bottom")}>
              Estudiante
            </th>
            <th rowSpan={rowSpan} style={fija(2)} className={cn(TH, FIJA, "border-l px-2 text-center align-bottom")}>
              <Tooltip>
                <TooltipTrigger className="outline-none">Per.</TooltipTrigger>
                <TooltipContent>Período de evaluación</TooltipContent>
              </Tooltip>
            </th>
            {COLUMNAS_RESUMEN.map((columna, i) => (
              <th
                key={columna.key}
                rowSpan={rowSpan}
                style={fija(3 + i)}
                className={cn(TH, FIJA, "border-l px-1 text-center align-bottom")}
              >
                <Tooltip>
                  <TooltipTrigger className="outline-none">{columna.label}</TooltipTrigger>
                  <TooltipContent>{columna.descripcion.replace("Asignaturas", areas)}</TooltipContent>
                </Tooltip>
              </th>
            ))}
            <EncabezadoUltimaActualizacion className="border-b align-bottom font-bold normal-case" rowSpan={rowSpan} />
            {columnas.map((columna) => (
              <th
                key={columna.id}
                rowSpan={rowSpan}
                className={cn(TH, "border-l px-3 text-center align-bottom")}
              >
                <Tooltip>
                  <TooltipTrigger className="inline-flex items-center gap-1 outline-none">
                    {columna.abreviacion}
                    <InfoIcon className="size-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>{columna.nombre}</TooltipContent>
                </Tooltip>
              </th>
            ))}
            <EncabezadoGruposEspeciales especiales={especiales} />
          </tr>
          {conGrupos && (
            <tr>
              <EncabezadoColumnasEspeciales especiales={especiales} />
            </tr>
          )}
        </thead>
        <tbody>
          {estudiantes.map((estudiante, orden) => (
            // Fondo opaco: las celdas fijas lo heredan y tapan lo que pasa por debajo.
            <tr
              key={estudiante.matriculaId}
              className={cn(
                orden % 2 === 0 ? "bg-card" : "bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))]",
                seleccionados.has(estudiante.matriculaId) && "bg-[color-mix(in_srgb,var(--primary)_8%,var(--card))]",
              )}
            >
              <td style={fija(0)} className={cn(TD, FIJA, "bg-inherit px-3 py-3 text-center align-middle")}>
                <Checkbox
                  aria-label={`Seleccionar ${estudiante.nombreCompleto}`}
                  checked={seleccionados.has(estudiante.matriculaId)}
                  onCheckedChange={() => onToggleEstudiante(estudiante.matriculaId)}
                />
              </td>
              <td style={fija(1)} className={cn(TD, FIJA, "bg-inherit px-3 py-1.5 align-middle font-medium wrap-break-word")}>
                {estudiante.nombreCompleto}
                {formatoEstadoMatricula(estudiante.filas[0]?.estadoMatricula) && (
                  <Tooltip>
                    <TooltipTrigger render={<span className="ml-1.5 font-normal text-muted-foreground" />}>
                      {formatoEstadoMatricula(estudiante.filas[0]?.estadoMatricula)}
                    </TooltipTrigger>
                    <TooltipContent>{estudiante.filas[0].estadoMatricula}</TooltipContent>
                  </Tooltip>
                )}
              </td>
              <td style={fija(2)} className={cn(TD, FIJA, "border-l bg-inherit p-0 text-center align-top text-muted-foreground")}>
                <div className="flex flex-col divide-y divide-border">
                  {estudiante.filas.map((fila) => (
                    <EtiquetaPeriodoMarcable
                      key={fila.periodoId}
                      fila={fila}
                      className="px-2 py-1.5"
                      marcable={mostrarMarcas && seleccionados.has(estudiante.matriculaId)}
                      marcas={marcas}
                      onToggleMarca={onToggleMarca}
                    />
                  ))}
                </div>
              </td>
              {COLUMNAS_RESUMEN.map((columna, i) => (
                <td
                  key={columna.key}
                  style={fija(3 + i)}
                  className={cn(TD, FIJA, "border-l bg-inherit p-0 text-center align-top tabular-nums")}
                >
                  <div className="flex flex-col divide-y divide-border">
                    {estudiante.filas.map((fila) => (
                      <div key={fila.periodoId} className="px-1 py-1.5">
                        {columna.key === "promedio" ? (
                          <CeldaPromedio fila={fila} />
                        ) : esResumenProyectado(fila) ? (
                          <SinResumen />
                        ) : (
                          <span>{valorResumen(fila, columna.key)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </td>
              ))}
              <td className={cn(TD, "border-l p-0 text-center align-top")}>
                <div className="flex flex-col divide-y divide-border">
                  {estudiante.filas.map((fila) => (
                    <CeldaUltimaActualizacion
                      key={fila.periodoId}
                      fila={fila}
                      fechas={fechas}
                      className="px-3 py-1.5"
                    />
                  ))}
                </div>
              </td>
              {columnas.map((columna) => (
                <td key={columna.id} className={cn(TD, "border-l p-0 text-center align-top")}>
                  <div className="flex flex-col divide-y divide-border">
                    {estudiante.filas.map((fila) => (
                      <div key={fila.periodoId} className="px-3 py-1.5">
                        <CeldaNota
                          asignatura={fila.asignaturas.find((a) => a.asignaturaId === columna.id)}
                          fila={fila}
                          onAbrirHomologada={onAbrirHomologada}
                        />
                      </div>
                    ))}
                  </div>
                </td>
              ))}
              <CeldasEspeciales especiales={especiales} estudiante={estudiante} onAbrirHomologada={onAbrirHomologada} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
