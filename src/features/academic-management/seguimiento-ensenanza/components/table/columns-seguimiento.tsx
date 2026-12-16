"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { ArrowDownIcon, CalendarIcon } from "@/components/ui/icons"
import { Progress } from "@/components/ui/progress"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { SeguimientoRow } from "@/features/academic-management/seguimiento-ensenanza/api/types"
import {
  ayudaResultados,
  type RotuloEjecucion,
} from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

const AYUDA_RETRASADAS = "Ordenadas de más a menos retrasadas y, después, por asistencias pendientes."

// El encabezado de `TableHead` no parte línea por sí solo: sin esto, la tabla desborda con el menú abierto.
const PARTE = "whitespace-normal"
const NUMERO = `${PARTE} text-center tabular-nums`
const BARRA =
  "flex-nowrap items-center gap-2 [&>[data-slot=progress-track]]:h-1.5 [&>[data-slot=progress-track]]:w-14 [&>[data-slot=progress-track]]:shrink-0 [&>[data-slot=progress-track]]:rounded-full [&_[data-slot=progress-indicator]]:rounded-full"

/** Mayor que cero va como Badge de su color (Regla 93); cero, como número. */
function Conteo({ valor, color }: { valor: number; color?: "warning" | "destructive" }) {
  if (!color || valor <= 0) return <span>{valor}</span>
  return (
    <Badge variant="soft" color={color} data-sin-punto>
      {valor}
    </Badge>
  )
}

const numero = (
  id: keyof SeguimientoRow & string,
  label: string,
  color?: "warning" | "destructive",
  header: ColumnDef<SeguimientoRow>["header"] = label,
): ColumnDef<SeguimientoRow> => ({
  id,
  accessorKey: id,
  meta: { label, className: NUMERO },
  header,
  enableSorting: false,
  cell: ({ row }) => <Conteo valor={Number(row.original[id as keyof SeguimientoRow])} color={color} />,
})

interface ColumnasOpciones {
  onVerAgenda: (row: SeguimientoRow) => void
  /** Rótulo que comparten todas las filas de la página; sin él, el texto no nombra la ejecución. */
  rotulo?: RotuloEjecucion
}

export function buildColumnsSeguimiento({ onVerAgenda, rotulo }: ColumnasOpciones): ColumnDef<SeguimientoRow>[] {
  return [
    {
      id: "docente",
      accessorKey: "docenteNombre",
      meta: { label: "Responsable de enseñanza", className: PARTE },
      header: "Responsable de enseñanza",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => <span className="font-bold whitespace-normal">{row.original.docenteNombre}</span>,
    },
    {
      id: "sede",
      accessorFn: (f) => `${f.sedeNombre} ${f.jornadaNombre}`,
      meta: { label: "Sede y Jornada", className: PARTE },
      header: "Sede y Jornada",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span>{row.original.sedeNombre}</span>
          <span className="text-xs text-muted-foreground">{row.original.jornadaNombre}</span>
        </div>
      ),
    },
    {
      id: "carga",
      accessorFn: (f) => `${f.gruposTexto} ${f.areas.join(" ")}`,
      meta: { label: "Carga académica", className: PARTE },
      header: "Carga académica",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col whitespace-normal [overflow-wrap:anywhere]">
          <span>{row.original.gruposTexto}</span>
          <span className="text-xs text-muted-foreground">{row.original.areas.join(", ")}</span>
        </div>
      ),
    },
    numero("programadas", "Programadas"),
    numero("enCurso", "En curso"),
    numero("porCalificar", "Por calificar", "warning"),
    numero("retrasadas", "Retrasadas", "destructive", () => (
      <span className="flex justify-center">
        <TituloConAyuda titulo="Retrasadas" ayuda={AYUDA_RETRASADAS}>
          Retrasadas
          <ArrowDownIcon className="size-3.5" aria-label="Orden de mayor a menor" />
        </TituloConAyuda>
      </span>
    )),
    {
      id: "resultados",
      accessorFn: (f) => f.resultadosPct ?? -1,
      meta: { label: "Resultados registrados", className: PARTE },
      header: () => <TituloConAyuda titulo="Resultados registrados" ayuda={ayudaResultados(rotulo)} />,
      enableSorting: false,
      cell: ({ row }) => {
        const pct = row.original.resultadosPct
        if (pct == null) return <span className="text-muted-foreground">—</span>
        return (
          <Progress value={pct} aria-label={`Resultados registrados de ${row.original.docenteNombre}`} className={BARRA}>
            <span className="order-last text-sm tabular-nums">{Math.round(pct)}%</span>
          </Progress>
        )
      },
    },
    numero("asistenciasPendientes", "Asistencias pendientes", "warning"),
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(1),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.docenteNombre}`}
          acciones={[
            { id: "agenda", label: "Ver agenda", icon: <CalendarIcon />, onSelect: () => onVerAgenda(row.original) },
          ]}
        />
      ),
    },
  ]
}
