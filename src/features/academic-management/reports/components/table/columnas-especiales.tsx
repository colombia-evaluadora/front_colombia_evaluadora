import { InfoIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { AdscripcionNota } from "@/features/academic-management/reports/api/types/externa"
import { CeldaAdscripcion } from "@/features/academic-management/reports/components/adscripcion/celda-adscripcion"
import type { HomologadaSeleccionada } from "@/features/academic-management/reports/components/dialogs/dialog-homologada-origen"
import { CeldaExterna } from "@/features/academic-management/reports/components/externa/celda-externa"
import type { NotaExternaACorregir } from "@/features/academic-management/reports/components/externa/dialog-corregir-externa"
import type { EstudianteFilas } from "@/features/academic-management/reports/utils/agrupar-filas"
import {
  claveFilaExterna,
  notaAdscripcion,
  type GrupoAdscripcion,
  type GrupoExterno,
} from "@/features/academic-management/reports/utils/formato-externa"

/** Los dos grupos de columnas que cuelgan de la tabla Evaluativa: adscripción (matrícula complementaria) e instituciones externas. */
export interface ColumnasEspeciales {
  adscripcion: GrupoAdscripcion[]
  porMatricula: Map<number, AdscripcionNota[]>
  externas: GrupoExterno[]
  /** Estudiante × área que cursa en institución externa (`claveFilaExterna`). */
  cursaExterna: Set<string>
  puedeCorregirExterna: boolean
  onCorregirExterna: (objetivo: Omit<NotaExternaACorregir, "grupoId">) => void
}

const CLASE_TH = "border-l border-border px-3 py-3 text-center font-semibold uppercase"

export function EncabezadoGruposEspeciales({ especiales }: { especiales: ColumnasEspeciales }) {
  return (
    <>
      {especiales.adscripcion.map((grupo) => (
        <th key={`ads-${grupo.titulo}`} colSpan={grupo.columnas.length} className={`${CLASE_TH} normal-case`}>
          {grupo.titulo.replace("Áreas en adscripción —", "Adscripción —")}
        </th>
      ))}
      {especiales.externas.map((grupo) => (
        <th key={`ext-${grupo.institucion}`} colSpan={grupo.columnas.length} className={`${CLASE_TH} normal-case`}>
          Institución externa — {grupo.institucion}
        </th>
      ))}
    </>
  )
}

export function EncabezadoColumnasEspeciales({ especiales }: { especiales: ColumnasEspeciales }) {
  return (
    <>
      {especiales.adscripcion.flatMap((grupo) =>
        grupo.columnas.map((columna) => (
          <th key={`ads-${grupo.titulo}-${columna.asignaturaId}`} className={CLASE_TH}>
            {columna.nombre}
          </th>
        )),
      )}
      {especiales.externas.flatMap((grupo) =>
        grupo.columnas.map((columna) => (
          <th key={`ext-${grupo.institucion}-${columna.id}`} className={CLASE_TH}>
            <Tooltip>
              <TooltipTrigger className="inline-flex items-center gap-1 outline-none">
                {columna.abreviacion}
                <InfoIcon className="size-3 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>{columna.nombre}</TooltipContent>
            </Tooltip>
          </th>
        )),
      )}
    </>
  )
}

interface CeldasEspecialesProps {
  especiales: ColumnasEspeciales
  estudiante: EstudianteFilas
  onAbrirHomologada: (homologada: HomologadaSeleccionada) => void
}

export function CeldasEspeciales({ especiales, estudiante, onAbrirHomologada }: CeldasEspecialesProps) {
  const notas = especiales.porMatricula.get(estudiante.matriculaId)
  return (
    <>
      {especiales.adscripcion.flatMap((grupo) =>
        grupo.columnas.map((columna) => (
          <td key={`ads-${grupo.titulo}-${columna.asignaturaId}`} className="border-l border-border p-0 text-center align-top">
            <div className="flex flex-col divide-y divide-border">
              {estudiante.filas.map((fila) => (
                <div key={fila.periodoId} className="px-3 py-1.5">
                  <CeldaAdscripcion
                    nota={notaAdscripcion(notas, columna.asignaturaId, fila)}
                    esFinal={fila.modoPeriodo === "final"}
                  />
                </div>
              ))}
            </div>
          </td>
        )),
      )}
      {especiales.externas.flatMap((grupo) =>
        grupo.columnas.map((columna) => (
          <td key={`ext-${grupo.institucion}-${columna.id}`} className="border-l border-border p-0 text-center align-top">
            <div className="flex flex-col divide-y divide-border">
              {estudiante.filas.map((fila) => (
                <div key={fila.periodoId} className="px-3 py-1.5">
                  <CeldaExterna
                    asignatura={fila.asignaturas.find((a) => a.asignaturaId === columna.id)}
                    fila={fila}
                    sinRegistrar={especiales.cursaExterna.has(
                      claveFilaExterna({ matriculaId: fila.matriculaId, asignaturaId: columna.id }),
                    )}
                    puedeCorregir={especiales.puedeCorregirExterna}
                    onAbrirHomologada={onAbrirHomologada}
                    onCorregir={() =>
                      especiales.onCorregirExterna({
                        matriculaId: fila.matriculaId,
                        asignaturaId: columna.id,
                        periodoId: fila.periodoId,
                        estudiante: fila.nombreCompleto,
                        area: columna.nombre,
                        periodoNombre: fila.periodoNombre,
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </td>
        )),
      )}
    </>
  )
}
