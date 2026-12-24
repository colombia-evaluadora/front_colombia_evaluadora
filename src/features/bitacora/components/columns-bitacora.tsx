"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { CaretDownIcon, CaretRightIcon, LockIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { BitacoraEstado, BitacoraEvento } from "@/features/bitacora/api/types/bitacora"
import { AccionBadge } from "@/features/bitacora/components/accion-badge"
import { esModeracion, fechaHora, resumenCambio } from "@/features/bitacora/lib/textos"

export function createBitacoraColumns({
  conSedeJornada,
  expandidoId,
  estados,
  onToggle,
}: {
  /** Administración del Sistema es global: no tiene sede ni jornada. */
  conSedeJornada: boolean
  expandidoId: string | null
  /** Campos legibles de cada evento; mientras cargan se muestran los nombres crudos. */
  estados: Map<string, BitacoraEstado> | undefined
  onToggle: (evento: BitacoraEvento) => void
}): ColumnDef<BitacoraEvento>[] {
  const columnas: ColumnDef<BitacoraEvento>[] = [
    {
      id: "expand",
      // Solo la flecha: menos relleno para que la tabla quepa sin cortar Cambio.
      meta: { className: "w-0 pr-0 pl-3" },
      header: () => <span className="sr-only">Ver detalle</span>,
      cell: ({ row }) => {
        const abierto = expandidoId === row.original.id
        const label = abierto ? "Ocultar detalle" : "Ver detalle"
        return (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  aria-label={label}
                  aria-expanded={abierto}
                  onClick={() => onToggle(row.original)}
                />
              }
            >
              {abierto ? <CaretDownIcon weight="bold" /> : <CaretRightIcon weight="bold" />}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        )
      },
      enableSorting: false,
      enableHiding: false,
      size: 40,
    },
    {
      id: "fecha",
      accessorFn: (e) => e.fecha.getTime(),
      meta: { label: "Fecha y hora" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha y hora" />,
      cell: ({ row }) => (
        <span className="whitespace-nowrap tabular-nums">{fechaHora(row.original.fecha)}</span>
      ),
      size: 120,
    },
    {
      id: "usuario",
      accessorFn: (e) => e.usuario.nombre,
      meta: { label: "Usuario · rol", className: "whitespace-normal" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario · rol" />,
      cell: ({ row }) => (
        <span className="flex flex-col">
          <span className="font-medium">{row.original.usuario.nombre}</span>
          {row.original.usuario.rol && (
            <span className="text-xs text-muted-foreground">{row.original.usuario.rol}</span>
          )}
        </span>
      ),
    },
  ]

  if (conSedeJornada)
    columnas.push({
      id: "sede",
      accessorFn: (e) => `${e.sede} ${e.jornada}`,
      meta: { label: "Sede · jornada", className: "whitespace-normal" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Sede · jornada" />,
      cell: ({ row }) => (
        <span>{[row.original.sede ?? "Todas", row.original.jornada].filter(Boolean).join(" · ")}</span>
      ),
    })

  columnas.push(
    {
      id: "entidad",
      accessorFn: (e) => e.entidad,
      meta: { label: "Entidad · registro", className: "whitespace-normal" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Entidad · registro" />,
      cell: ({ row }) => (
        <span className="flex flex-col">
          <span>{row.original.entidad}</span>
          <span className="text-xs text-muted-foreground">{row.original.registro}</span>
        </span>
      ),
    },
    {
      id: "accion",
      accessorFn: (e) => e.accion,
      meta: { label: "Acción" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Acción" />,
      // La descripción (app.etiqueta) dice qué se hizo en palabras: "Agregar a Ana al grupo Feria".
      cell: ({ row }) => (
        <span className="flex flex-col items-start gap-1">
          <AccionBadge accion={row.original.accion} />
          {/* Sin campos (Consulta, Exportar) la descripción va en la columna Cambio, no aquí. */}
          {row.original.descripcion && Boolean(estados?.get(row.original.id)?.cambios.length) && !row.original.reservado && !esModeracion(row.original.accion) && (
            <span className="max-w-64 text-xs whitespace-normal text-muted-foreground">{row.original.descripcion}</span>
          )}
        </span>
      ),
      size: 220,
    },
    {
      id: "cambio",
      meta: { label: "Cambio", className: "min-w-52 whitespace-normal" },
      header: () => "Cambio",
      cell: ({ row }) => {
        // Información reservada (B.4.LIS.1): la bitácora no guarda los valores.
        if (row.original.reservado)
          return (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <LockIcon aria-hidden className="size-4" />
              {row.original.anonimizado ? "Información anonimizada" : "Información reservada"}
            </span>
          )
        const cambios = estados?.get(row.original.id)?.cambios
        if (!cambios)
          return <span className="text-muted-foreground">{row.original.campos.join(", ") || row.original.descripcion || "—"}</span>
        return <span className="block break-words">{resumenCambio(row.original, cambios)}</span>
      },
      enableSorting: false,
      size: 320,
    },
  )

  return columnas
}
