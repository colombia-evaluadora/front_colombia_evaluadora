"use no memo"

import { useState } from "react"
import type { ColumnDef, SortingState } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { useNotify } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { Button } from "@/components/ui/button"
import { CheckIcon, PencilIcon, SpinnerIcon, TrashIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import { useGuardarColumnaReporte } from "@/features/configuracion-reportes/api/mutations/reportes-externos"
import { columnaSchema } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import {
  LIMITES_REPORTE,
  type ColumnaReporte,
  type ColumnaValores,
  type DatoOpcion,
} from "@/features/configuracion-reportes/api/types-reportes-externos"
import { ordenarColumnas, textoEquivalencias } from "@/features/configuracion-reportes/lib/reportes-externos"

const ACCIONES_POR_FILA = 2

const valoresDe = (c: ColumnaReporte): ColumnaValores => ({
  orden: String(c.orden),
  encabezado: c.encabezado,
  dato: String(c.datoId),
  formato: c.formato,
  obligatorio: c.obligatorio,
})

/**
 * Columnas de un reporte (R.3.CFG.1 a 3): Modificar edita la fila en su sitio con Cancelar (Cerrar sin cambios) y Guardar; Eliminar pide confirmación
 * (`onEliminar`). Sin permiso de edición (reporte no Borrador) las acciones quedan deshabilitadas.
 */
export function TablaColumnasReporte({
  reporteId,
  columnas,
  datos,
  puedeModificar,
  onEquivalencias,
  onEliminar,
}: {
  reporteId: number
  columnas: ColumnaReporte[]
  datos: DatoOpcion[]
  puedeModificar: boolean
  onEquivalencias: (c: ColumnaReporte) => void
  onEliminar: (c: ColumnaReporte) => void
}) {
  const { notify } = useNotify()
  const guardar = useGuardarColumnaReporte()
  const [editando, setEditando] = useState<{ id: number; valores: ColumnaValores } | null>(null)
  const [sorting, setSorting] = useState<SortingState>([])

  const cambiar = (cambio: Partial<ColumnaValores>) => setEditando((e) => (e ? { ...e, valores: { ...e.valores, ...cambio } } : e))
  const guardarFila = () => {
    if (!editando) return
    const otros = columnas.filter((c) => c.id !== editando.id).map((c) => c.orden)
    const resultado = columnaSchema(otros).safeParse(editando.valores)
    if (!resultado.success) {
      notify(resultado.error.issues[0]?.message ?? "Revise la columna.", { variant: "error" })
      return
    }
    guardar.mutate(
      { id: reporteId, columna: editando.id, valores: editando.valores },
      {
        onSuccess: () => {
          notify("La columna se guardó.", { variant: "success" })
          setEditando(null)
        },
        onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
      },
    )
  }

  const opcionesDato = datos.map((d) => ({ value: String(d.id), label: d.nombre }))
  const enEdicion = (c: ColumnaReporte) => editando?.id === c.id
  // Guardar sin cambios = deshabilitado: se compara la fila en edición con la columna tal como se abrió.
  const filaEditada = editando ? columnas.find((c) => c.id === editando.id) : undefined
  const hayCambiosFila = editando != null && filaEditada != null && JSON.stringify(editando.valores) !== JSON.stringify(valoresDe(filaEditada))

  const accionesDe = (c: ColumnaReporte): AccionFila[] => [
    {
      id: "modificar",
      label: "Modificar",
      icon: <PencilIcon />,
      disabled: !puedeModificar,
      motivo: puedeModificar ? null : "Solo un reporte en Borrador se modifica.",
      onSelect: () => setEditando({ id: c.id, valores: valoresDe(c) }),
    },
    {
      id: "eliminar",
      label: "Eliminar",
      icon: <TrashIcon />,
      destructiva: true,
      disabled: !puedeModificar || columnas.length <= 1,
      motivo: !puedeModificar ? "Solo un reporte en Borrador se modifica." : columnas.length <= 1 ? "El reporte debe tener al menos una columna." : null,
      onSelect: () => onEliminar(c),
    },
  ]

  const tabla: ColumnDef<ColumnaReporte>[] = [
    {
      id: "orden",
      accessorKey: "orden",
      header: ({ column }) => <DataTableColumnHeader column={column} title="#" className="justify-center" />,
      meta: { label: "Orden" },
      cell: ({ row }) =>
        enEdicion(row.original) && editando ? (
          <Input
            aria-label="Orden"
            inputMode="numeric"
            className="w-16"
            value={editando.valores.orden}
            onChange={(e) => cambiar({ orden: e.target.value.replace(/\D/g, "") })}
          />
        ) : (
          <span className="block text-center tabular-nums">{row.original.orden}</span>
        ),
    },
    {
      id: "encabezado",
      accessorKey: "encabezado",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Encabezado" />,
      meta: { label: "Encabezado" },
      cell: ({ row }) =>
        enEdicion(row.original) && editando ? (
          <Input
            aria-label="Encabezado"
            maxLength={LIMITES_REPORTE.encabezadoMax}
            value={editando.valores.encabezado}
            onChange={(e) => cambiar({ encabezado: e.target.value })}
          />
        ) : (
          <span className="font-semibold">{row.original.encabezado}</span>
        ),
    },
    {
      id: "datoNombre",
      accessorKey: "datoNombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Dato de la plataforma" />,
      meta: { label: "Dato de la plataforma" },
      cell: ({ row }) =>
        enEdicion(row.original) && editando ? (
          <SelectOpciones
            aria-label="Dato de la plataforma"
            size="sm"
            opciones={opcionesDato}
            value={editando.valores.dato}
            onValueChange={(v) => cambiar({ dato: v })}
          />
        ) : (
          row.original.datoNombre
        ),
    },
    {
      id: "formato",
      accessorFn: (c) => c.formato || "—",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Formato" />,
      meta: { label: "Formato" },
      cell: ({ row }) =>
        enEdicion(row.original) && editando ? (
          <Input
            aria-label="Formato"
            maxLength={LIMITES_REPORTE.formatoColumnaMax}
            value={editando.valores.formato}
            onChange={(e) => cambiar({ formato: e.target.value })}
          />
        ) : (
          row.original.formato || "—"
        ),
    },
    {
      id: "obligatorio",
      accessorFn: (c) => (c.obligatorio ? "Sí" : "No"),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Oblig." />,
      meta: { label: "Obligatorio" },
      cell: ({ row }) =>
        enEdicion(row.original) && editando ? (
          <Switch aria-label="Obligatorio en el sistema externo" checked={editando.valores.obligatorio} onCheckedChange={(v) => cambiar({ obligatorio: v })} />
        ) : row.original.obligatorio ? (
          "Sí"
        ) : (
          "No"
        ),
    },
    {
      id: "equivalencias",
      accessorFn: (c) => textoEquivalencias(c),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Equiv." />,
      meta: { label: "Equivalencias" },
      cell: ({ row }) => {
        const c = row.original
        if (!c.esLista) return "—"
        return (
          <Button type="button" variant="link" size="sm" aria-label={`Equivalencias de ${c.encabezado}`} onClick={() => onEquivalencias(c)}>
            {c.sinEquivalencia > 0 && <WarningIcon data-icon="inline-start" className="text-yellow" aria-hidden />}
            {textoEquivalencias(c)}
          </Button>
        )
      },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: Math.max(anchoAccionesFila(ACCIONES_POR_FILA), 220),
      cell: ({ row }) =>
        enEdicion(row.original) ? (
          <div className="flex items-center justify-end gap-2">
            <Button type="button" size="sm" variant="outline" color="neutral" disabled={guardar.isPending} onClick={() => setEditando(null)}>
              <XIcon data-icon="inline-start" />
              {hayCambiosFila ? "Cancelar" : "Cerrar"}
            </Button>
            <Button type="button" size="sm" disabled={!hayCambiosFila || guardar.isPending} onClick={guardarFila}>
              {guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
              Guardar
            </Button>
          </div>
        ) : (
          <AccionesFila etiqueta={`Acciones de la columna ${row.original.encabezado}`} acciones={accionesDe(row.original)} />
        ),
    },
  ]

  const { table } = useDataTable({
    columns: tabla,
    data: ordenarColumnas(columnas, sorting),
    pageCount: 1,
    getRowId: (c) => String(c.id),
    pageIndex: 0,
    pageSize: 100,
    goToPage: () => {},
    setPageSize: () => {},
    sorting,
    setSorting,
  })

  return <DataTable table={table} isPending={false} isError={false} onRetry={() => {}} emptyMessage="El reporte aún no tiene columnas." />
}
