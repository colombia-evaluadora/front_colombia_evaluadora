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
  { key: "promedio", label: "PR", descripcion: "Promedio general del período" },
  { key: "puesto", label: "PU", descripcion: "Puesto dentro del grupo" },
  { key: "aprobadas", label: "AP", descripcion: "Asignaturas aprobadas" },
  { key: "reprobadas", label: "RE", descripcion: "Asignaturas reprobadas" },
] as const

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
    <div className="overflow-auto rounded-md border border-input">
      <table className="w-full min-w-max text-sm">
        <thead className="border-b bg-muted/10">
          <tr>
            <th rowSpan={rowSpan} className="w-10 px-4 py-3 align-bottom">
              <Checkbox
                aria-label="Seleccionar todos"
                checked={todosSeleccionados}
                onCheckedChange={onToggleTodos}
              />
            </th>
            <th rowSpan={rowSpan} className="px-4 py-3 text-left align-bottom font-semibold uppercase">
              Apellidos y nombres
            </th>
            <th rowSpan={rowSpan} className="border-l border-border px-2 py-3 text-center align-bottom font-semibold uppercase">
              Pe
              <InfoIcon className="ml-1 inline size-3 text-muted-foreground" />
            </th>
            <EncabezadoUltimaActualizacion className="align-bottom" rowSpan={rowSpan} />
            {COLUMNAS_RESUMEN.map((columna) => (
              <th
                key={columna.key}
                rowSpan={rowSpan}
                className="border-l border-border px-3 py-3 text-center font-semibold uppercase"
              >
                <Tooltip>
                  <TooltipTrigger className="inline-flex items-center gap-1 outline-none">
                    {columna.label}
                    <InfoIcon className="size-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>{columna.descripcion.replace("Asignaturas", areas)}</TooltipContent>
                </Tooltip>
              </th>
            ))}
            {columnas.map((columna) => (
              <th
                key={columna.id}
                rowSpan={rowSpan}
                className="border-l border-border px-3 py-3 text-center font-semibold uppercase"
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
        <tbody className="divide-y divide-border">
          {estudiantes.map((estudiante) => (
            <tr
              key={estudiante.matriculaId}
              className={cn(seleccionados.has(estudiante.matriculaId) && "bg-primary/5")}
            >
              <td className="px-4 py-3 align-middle">
                <Checkbox
                  aria-label={`Seleccionar ${estudiante.nombreCompleto}`}
                  checked={seleccionados.has(estudiante.matriculaId)}
                  onCheckedChange={() => onToggleEstudiante(estudiante.matriculaId)}
                />
              </td>
              <td className="px-4 py-3 align-middle font-medium whitespace-nowrap">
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
              <td className="border-l border-border p-0 text-center align-top text-muted-foreground">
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
              <td className="border-l border-border p-0 text-center align-top">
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
              {COLUMNAS_RESUMEN.map((columna) => (
                <td
                  key={columna.key}
                  className="border-l border-border p-0 text-center align-top"
                >
                  <div className="flex flex-col divide-y divide-border">
                    {estudiante.filas.map((fila) => (
                      <div key={fila.periodoId} className="px-3 py-1.5">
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
              {columnas.map((columna) => (
                <td key={columna.id} className="border-l border-border p-0 text-center align-top">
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
