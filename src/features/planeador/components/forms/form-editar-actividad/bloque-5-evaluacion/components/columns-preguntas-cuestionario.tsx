"use no memo"

import { createContext, useContext, useState } from "react"
import type { ColumnDef, Row } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTableColumnHeader } from "@/components/data-table"
import { ArrowDownIcon, ArrowUpIcon, PencilIcon, TrashIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import type { CuestionarioBorradorPregunta } from "@/features/planeador/api/types/cuestionario"
import { parsePuntaje, validarPuntajeVersion } from "@/features/planeador/lib/cuestionario-validaciones"
import { formatoPuntaje } from "@/features/planeador/lib/instrumento-faltantes"

export interface VersionColumns {
  /** Puntaje de cada pregunta general, en el orden del cuestionario general. */
  puntajesGenerales: (number | undefined)[]
  onPuntaje: (indice: number, puntaje: number | undefined) => void
  bloqueado: boolean
}

/** Las celdas editables salen de un componente estable: así no se remontan (ni pierden el texto) cuando la tabla se redibuja. */
export const ContextoVersionPreguntas = createContext<VersionColumns | null>(null)

function CeldaPuntajeVersion({ row }: { row: Row<CuestionarioBorradorPregunta> }) {
  const version = useContext(ContextoVersionPreguntas)
  const puntaje = row.original.puntajeMax
  const [texto, setTexto] = useState(puntaje == null ? "" : formatoPuntaje(puntaje))
  // Un cambio de fuera (diálogo «Editar pregunta») reemplaza lo escrito; lo tecleado se conserva tal cual.
  if (puntaje !== parsePuntaje(texto)) setTexto(puntaje == null ? "" : formatoPuntaje(puntaje))
  const error = validarPuntajeVersion(texto)
  if (!version) return null
  return (
    <div className="flex flex-col items-center gap-1">
      <Input placeholder="Agregar"
        aria-label={`Puntaje de la pregunta ${row.index + 1} en esta versión`}
        inputMode="decimal"
        maxLength={7}
        className="w-20 text-center tabular-nums"
        disabled={version.bloqueado}
        value={texto}
        aria-invalid={!!error}
        onChange={(e) => {
          const nuevo = e.target.value.replace(/[^\d.,]/g, "")
          setTexto(nuevo)
          version.onPuntaje(row.index, parsePuntaje(nuevo))
        }}
      />
      {error && <span className="text-red text-xs whitespace-normal">{error}</span>}
    </div>
  )
}

interface PreguntasColumnsOptions {
  /** Solo lectura o sin permiso: las acciones se ven deshabilitadas. */
  bloqueado: boolean
  total: number
  /** Versión alternativa: «Gral.» (solo lectura) y «Esta versión» (editable) en lugar de «Puntaje». */
  version?: VersionColumns
  onEditar: (indice: number) => void
  onMover: (indice: number, delta: -1 | 1) => void
  onQuitar: (indice: number) => void
}

export function createPreguntasColumns({
  bloqueado,
  total,
  version,
  onEditar,
  onMover,
  onQuitar,
}: PreguntasColumnsOptions): ColumnDef<CuestionarioBorradorPregunta>[] {
  const numero: ColumnDef<CuestionarioBorradorPregunta> = {
    id: "numero",
    accessorFn: (_pregunta, indice) => indice + 1,
    enableSorting: false,
    enableHiding: false,
    meta: { label: "#" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="#" />,
    cell: ({ row }) => <span className="tabular-nums">{row.index + 1}</span>,
  }
  const tipo: ColumnDef<CuestionarioBorradorPregunta> = {
    id: "tipo",
    accessorFn: (pregunta) => pregunta.tipo,
    enableSorting: false,
    enableHiding: false,
    meta: { label: "Tipo" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
  }
  const puntaje: ColumnDef<CuestionarioBorradorPregunta> = {
    id: "puntaje",
    accessorFn: (pregunta) => formatoPuntaje(pregunta.puntajeMax ?? 0),
    enableSorting: false,
    enableHiding: false,
    meta: { label: "Puntaje" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Puntaje" />,
    cell: ({ row }) => <span className="block text-center tabular-nums">{formatoPuntaje(row.original.puntajeMax ?? 0)}</span>,
  }
  const enunciado: ColumnDef<CuestionarioBorradorPregunta> = {
    id: "enunciado",
    accessorFn: (pregunta) => pregunta.enunciado,
    enableSorting: false,
    enableHiding: false,
    meta: { label: "Enunciado" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Enunciado" />,
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.enunciado}</span>,
  }
  const columnasVersion = (v: VersionColumns): ColumnDef<CuestionarioBorradorPregunta>[] => [
    {
      id: "general",
      accessorFn: (_pregunta, indice) => v.puntajesGenerales[indice] ?? null,
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Gral." },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Gral." />,
      cell: ({ row }) => {
        const general = v.puntajesGenerales[row.index]
        return <span className="block text-center tabular-nums">{general == null ? "—" : formatoPuntaje(general)}</span>
      },
    },
    {
      id: "estaVersion",
      accessorFn: (pregunta) => pregunta.puntajeMax ?? null,
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Esta versión" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Esta versión" />,
      cell: CeldaPuntajeVersion,
    },
  ]
  const acciones: ColumnDef<CuestionarioBorradorPregunta> = {
    id: "actions",
    size: anchoAccionesFila(4),
    enableHiding: false,
    enableSorting: false,
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => {
      const indice = row.index
      const items: AccionFila[] = [
        { id: "editar", label: "Editar pregunta", icon: <PencilIcon />, disabled: bloqueado, onSelect: () => onEditar(indice) },
        {
          id: "subir",
          label: "Subir pregunta",
          icon: <ArrowUpIcon />,
          disabled: bloqueado || indice === 0,
          onSelect: () => onMover(indice, -1),
        },
        {
          id: "bajar",
          label: "Bajar pregunta",
          icon: <ArrowDownIcon />,
          disabled: bloqueado || indice === total - 1,
          onSelect: () => onMover(indice, 1),
        },
        {
          id: "quitar",
          label: "Quitar pregunta",
          icon: <TrashIcon />,
          destructiva: true,
          disabled: bloqueado,
          onSelect: () => onQuitar(indice),
        },
      ]
      return <AccionesFila etiqueta={`Acciones de la pregunta ${indice + 1}`} acciones={items} />
    },
  }

  return version
    ? [numero, tipo, enunciado, ...columnasVersion(version), acciones]
    : [numero, tipo, puntaje, enunciado, acciones]
}
