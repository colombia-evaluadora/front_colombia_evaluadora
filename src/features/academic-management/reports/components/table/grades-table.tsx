import { Checkbox } from "@/components/ui/checkbox"
import { CaretDownIcon, CaretUpIcon, InfoIcon, WarningIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { RatingSymbolView } from "@/features/establishment/academic-period/components/fields/rating-symbol"

import type {
  AsignaturaInforme,
  FilaInforme,
} from "@/features/academic-management/reports/api/types"
import type {
  ColumnaAsignatura,
  EstudianteFilas,
} from "@/features/academic-management/reports/utils/agrupar-filas"
import type { MarcasPeriodo } from "@/features/academic-management/reports/utils/periodos-marcados"
import { EtiquetaPeriodoMarcable } from "@/features/academic-management/reports/components/marca-periodo"
import { NotaRecuperada } from "@/features/academic-management/reports/components/table/nota-recuperada"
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
}

function formatNota(valor: number | null): string {
  return valor != null ? valor.toLocaleString("es-CO", { minimumFractionDigits: 1 }) : "—"
}

function ValorCualitativo({
  simbolo,
  valoracion,
  nombre,
}: {
  simbolo: string | null
  valoracion: string | null
  nombre: string
}) {
  // El símbolo de una escala cualitativa suele ser una IMAGEN (las caritas
  // de `TESCALA`), no un carácter: `RatingSymbolView` la resuelve y cae al
  // texto sola cuando el valor no es una imagen o no carga.
  if (simbolo) {
    return <RatingSymbolView value={simbolo} label={valoracion ?? nombre} className="mx-auto" />
  }
  return <span>{valoracion ?? "—"}</span>
}

/** Habilitación/Nivelación (Regla 68): R, la nota vigente que promedia y
 *  aprueba, encima; C, la original antes de recuperar, debajo. Si el docente
 *  recalificó después de consolidar, lo que se mueve es la C: al guardar, el
 *  backend recombina la R con la base nueva. */
function CeldaRecuperada({ asignatura }: { asignatura: AsignaturaInforme }) {
  const propone = asignatura.estado === "cambio_propuesto"
  const valor = (nota: number | null, valoracion: string | null, simbolo: string | null) =>
    asignatura.esNumerico ? (
      formatNota(nota)
    ) : (
      <ValorCualitativo simbolo={simbolo} valoracion={valoracion} nombre={asignatura.nombre} />
    )

  return (
    <NotaRecuperada
      vigente={valor(asignatura.nota, asignatura.valoracion, asignatura.simbolo)}
      original={valor(asignatura.notaOriginal, asignatura.valoracionOriginal, asignatura.simboloOriginal)}
      etiquetaVigente="R"
      etiquetaOriginal="C"
      extraOriginal={
        propone &&
        asignatura.esNumerico && (
          <span className="italic">
            → {asignatura.notaPropuesta != null ? formatNota(asignatura.notaPropuesta) : "sin nota"}
          </span>
        )
      }
      tooltip={
        propone
          ? "Nota recuperada (R) y original (C). El docente cambió la nota después de consolidar: al guardar, la recuperación se vuelve a aplicar sobre la nueva original."
          : "Nota recuperada (R) y nota original antes de la recuperación (C). El promedio usa la R."
      }
    />
  )
}

/** Regla 70 (fila Final): la final original junto a la de nivelación del área pendiente
 *  («5,2 → 7,0 Nivelada»), o «Pendiente» mientras no se nivele. No cambia el promedio. */
function CeldaNivelacion({
  asignatura,
  n,
}: {
  asignatura: AsignaturaInforme
  n: NonNullable<AsignaturaInforme["nivelacion"]>
}) {
  const texto = (nota: number | null, valoracion: string | null) =>
    asignatura.esNumerico ? formatNota(nota) : (valoracion ?? "—")
  const original = texto(asignatura.nota, asignatura.valoracion)
  return (
    <span className="inline-flex flex-col items-center leading-tight">
      <span className="tabular-nums">
        {n.estado === "NIVELADA" ? `${original} → ${texto(n.nota, n.valoracion)}` : original}
      </span>
      <span className={n.estado === "NIVELADA" ? "text-[10px] text-green" : "text-[10px] text-yellow"}>
        {n.estado === "NIVELADA" ? "Nivelada" : "Pendiente"}
      </span>
    </span>
  )
}

function CeldaAsignatura({ asignatura }: { asignatura: AsignaturaInforme | undefined }) {
  if (!asignatura || asignatura.estado === "sin_nota") {
    return <span className="text-muted-foreground">—</span>
  }

  // Configuración incompleta (sin criterio, escala…): no hay nota confiable
  // que mostrar ni consolidar; se explica el motivo.
  if (asignatura.errorConfiguracion) {
    return (
      <Tooltip>
        <TooltipTrigger
          className="inline-flex text-yellow outline-none"
          aria-label={`Error de configuración: ${asignatura.errorConfiguracion}`}
        >
          <WarningIcon className="size-4" />
        </TooltipTrigger>
        <TooltipContent>No se consolida: {asignatura.errorConfiguracion}</TooltipContent>
      </Tooltip>
    )
  }

  if (asignatura.estado === "final" && asignatura.nivelacion) {
    return <CeldaNivelacion asignatura={asignatura} n={asignatura.nivelacion} />
  }

  if (asignatura.conRecuperacion && asignatura.estado !== "requerido") {
    return <CeldaRecuperada asignatura={asignatura} />
  }

  if (!asignatura.esNumerico) {
    return (
      <ValorCualitativo
        simbolo={asignatura.simbolo}
        valoracion={asignatura.valoracion}
        nombre={asignatura.nombre}
      />
    )
  }

  if (asignatura.estado === "requerido") {
    const texto = asignatura.yaAsegurado
      ? "✓"
      : asignatura.alcanzable
        ? formatNota(asignatura.nota)
        : "*"
    const detalle = asignatura.yaAsegurado
      ? `Ya tiene asegurada ${asignatura.nombre}: no necesita nota en este período.`
      : asignatura.alcanzable
        ? `Nota mínima que debe sacar en este período para no perder ${asignatura.nombre}.`
        : `Ni sacando la nota máxima alcanzaría a aprobar ${asignatura.nombre} este año.`
    return (
      <Tooltip>
        <TooltipTrigger className="text-amber-600 italic outline-none dark:text-amber-500">
          {texto}
        </TooltipTrigger>
        <TooltipContent>{detalle}</TooltipContent>
      </Tooltip>
    )
  }

  if (asignatura.estado === "cambio_propuesto") {
    const subio =
      asignatura.notaPropuesta != null &&
      asignatura.nota != null &&
      asignatura.notaPropuesta > asignatura.nota
    return (
      <Tooltip>
        <TooltipTrigger className="inline-flex items-center gap-1 outline-none">
          <span className="font-medium">{formatNota(asignatura.nota)}</span>
          <span className="text-muted-foreground italic">
            {asignatura.notaPropuesta != null ? formatNota(asignatura.notaPropuesta) : "sin nota"}
          </span>
          {asignatura.notaPropuesta != null &&
            (subio ? (
              <CaretUpIcon className="size-3 text-green" />
            ) : (
              <CaretDownIcon className="size-3 text-red" />
            ))}
        </TooltipTrigger>
        <TooltipContent>
          {asignatura.notaPropuesta != null
            ? "El docente cambió la nota después de consolidar: primero la guardada, luego la propuesta."
            : "El docente dio de baja las actividades que sustentaban esta nota."}
        </TooltipContent>
      </Tooltip>
    )
  }

  const proyectada = asignatura.estado === "proyectada"
  return (
    <span
      className={cn(proyectada && "text-muted-foreground italic")}
      title={proyectada ? "Nota proyectada, sin consolidar" : undefined}
    >
      {formatNota(asignatura.nota)}
    </span>
  )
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
}: GradesTableProps) {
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
            <th className="w-10 px-4 py-3 align-bottom">
              <Checkbox
                aria-label="Seleccionar todos"
                checked={todosSeleccionados}
                onCheckedChange={onToggleTodos}
              />
            </th>
            <th className="px-4 py-3 text-left align-bottom font-semibold uppercase">
              Apellidos y nombres
            </th>
            <th className="border-l border-border px-2 py-3 text-center align-bottom font-semibold uppercase">
              Pe
              <InfoIcon className="ml-1 inline size-3 text-muted-foreground" />
            </th>
            <EncabezadoUltimaActualizacion className="align-bottom" />
            {COLUMNAS_RESUMEN.map((columna) => (
              <th
                key={columna.key}
                className="border-l border-border px-3 py-3 text-center font-semibold uppercase"
              >
                <Tooltip>
                  <TooltipTrigger className="inline-flex items-center gap-1 outline-none">
                    {columna.label}
                    <InfoIcon className="size-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>{columna.descripcion}</TooltipContent>
                </Tooltip>
              </th>
            ))}
            {columnas.map((columna) => (
              <th
                key={columna.id}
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
          </tr>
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
                        <CeldaAsignatura
                          asignatura={fila.asignaturas.find((a) => a.asignaturaId === columna.id)}
                        />
                      </div>
                    ))}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
