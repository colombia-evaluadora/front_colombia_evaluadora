"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable } from "@/components/data-table"
import { LockIcon, PencilIcon, TrashIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import type { SelectOption } from "@/lib/catalog-options"

import { ETIQUETA_ORIGEN_FIRMANTE, type Encargado, type Firmante } from "@/features/configuracion-reportes/api/types"
import { tieneEncargado } from "@/features/configuracion-reportes/lib/firmas"

const MOTIVO_CON_ENCARGADO = "Quite primero el firmante encargado de este cargo."

function FuncionarioDelFirmante({ firmante }: { firmante: Firmante }) {
  if (!firmante.funcionario) {
    const motivo = firmante.cargo === "RESPONSABLE_GRUPO" ? "El del grupo del estudiante" : "Sin funcionario: la firma se omite"
    return <span className="text-muted-foreground">{motivo}</span>
  }
  if (!firmante.protegido) return <span className="whitespace-normal [overflow-wrap:anywhere]">{firmante.funcionario}</span>
  return (
    <span className="flex min-w-48 items-center justify-between gap-3 rounded-sm border border-input bg-muted px-3 py-1.5 text-muted-foreground">
      <span className="whitespace-normal [overflow-wrap:anywhere]">{firmante.funcionario}</span>
      <LockIcon aria-label="Protegido: lo fija Establecimiento" className="size-4 shrink-0" />
    </span>
  )
}

/**
 * Firmantes del documento (R.1.FIR.1 y 4): Orden, Cargo, Funcionario (con candado si lo fija Establecimiento) y Cargo
 * que se muestra. Con `editable`, cada fila trae Modificar y Quitar; en las firmas fijas la tabla es solo lectura.
 */
export function TablaFirmantes({
  firmantes,
  encargados,
  editable,
  onModificar,
  onQuitar,
  origenes,
}: {
  /** En la plantilla base: en lugar del funcionario, de dónde sale el nombre de cada firmante. */
  origenes?: readonly SelectOption<string>[]
  firmantes: Firmante[]
  encargados: readonly Encargado[]
  editable: boolean
  onModificar: (f: Firmante) => void
  onQuitar: (f: Firmante) => void
}) {
  const columnas: ColumnDef<Firmante>[] = [
    {
      id: "orden",
      accessorKey: "orden",
      header: () => <span className="block text-center">Orden</span>,
      meta: { label: "Orden" },
      enableSorting: false,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.orden}</span>,
    },
    {
      id: "cargo",
      accessorFn: (f) => f.cargoNombre ?? ETIQUETA_ORIGEN_FIRMANTE[f.origen ?? ""] ?? "",
      header: "Cargo",
      meta: { label: "Cargo" },
      enableSorting: false,
    },
    origenes
      ? {
          id: "origen",
          accessorFn: (f) => origenes.find((o) => o.value === f.origen)?.label ?? "",
          header: "Origen",
          meta: { label: "Origen" },
          enableSorting: false,
        }
      : {
          id: "funcionario",
          accessorFn: (f) => f.funcionario ?? "",
          header: "Funcionario",
          meta: { label: "Funcionario" },
          enableSorting: false,
          cell: ({ row }) => <FuncionarioDelFirmante firmante={row.original} />,
        },
    {
      id: "cargoMostrado",
      accessorKey: "cargoMostrado",
      header: "Cargo que se muestra",
      meta: { label: "Cargo que se muestra" },
      enableSorting: false,
    },
    ...(editable
      ? [
          {
            id: "actions",
            header: () => <span className="sr-only">Acciones</span>,
            enableSorting: false,
            enableHiding: false,
            size: anchoAccionesFila(2),
            cell: ({ row }) => {
              const f = row.original
              const conEncargado = tieneEncargado(f.cargo, encargados)
              return (
                <AccionesFila
                  etiqueta={`Acciones del firmante ${f.cargoNombre ?? f.cargoMostrado}`}
                  acciones={[
                    {
                      id: "modificar",
                      label: "Modificar",
                      icon: <PencilIcon />,
                      onSelect: () => onModificar(f),
                    },
                    {
                      id: "quitar",
                      label: "Quitar",
                      icon: <TrashIcon />,
                      destructiva: true,
                      disabled: conEncargado,
                      motivo: conEncargado ? MOTIVO_CON_ENCARGADO : null,
                      onSelect: () => onQuitar(f),
                    },
                  ]}
                />
              )
            },
          } satisfies ColumnDef<Firmante>,
        ]
      : []),
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: firmantes,
    pageCount: 1,
    getRowId: (f) => `${f.cargo ?? f.origen}-${f.orden}`,
    pageIndex: 0,
    pageSize: Math.max(firmantes.length, 1),
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "configuracion-reportes-firmantes-column-visibility",
  })

  return (
    <DataTable table={table} isPending={false} isError={false} onRetry={() => {}} emptyMessage="Este documento aún no tiene firmantes. Agregue el primero." />
  )
}
