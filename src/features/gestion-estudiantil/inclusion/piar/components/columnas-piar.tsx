import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { EyeIcon, FileUploadOutlinedIcon, LockIcon, PencilIcon, PersonAddIcon, PersonCheckIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { PiarRow } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { COLOR_ESTADO } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"
import type { MapaOrden } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"

/** Columnas que el backend ordena (`BODY.ORDEN`): id de columna → clave de ORDEN. */
export const ORDEN_PIAR: MapaOrden = {
  estudiante: "estudiante",
  grado_grupo: "grupo",
  condicion: "condicion",
  estado: "estado",
  ajustes: "ajustes",
  pendientes: "pendientes",
}

interface Opciones {
  access: { veAvisoSinPiar: boolean }
  prefetch: (id: number) => void
  irFicha: (row: PiarRow, accion?: "acta" | "cerrar") => void
  asignarProfesional: (row: PiarRow) => void
  tomarACargo: (row: PiarRow) => void
  hayAsignables: boolean
}

/** ASG.4: quien puede registrar en el PIAR y no asigna toma a cargo al estudiante sin profesional. */
export const puedeTomarACargo = (r: PiarRow) => r.fk_tfuncionario_cargo == null && !r.puede_asignar_profesional && Boolean(r.puede_modificar)

export function buildColumnasPiar({ access, prefetch, irFicha, asignarProfesional, tomarACargo, hayAsignables }: Opciones): ColumnDef<PiarRow>[] {
  const columnas: ColumnDef<PiarRow>[] = [
    {
      // ASG.3: la selección alimenta «Asignar a varios»; solo se marcan las filas que `puede_asignar_profesional`.
      id: "select",
      enableHiding: false,
      enableSorting: false,
      size: 32,
      header: ({ table }) => (
        <Checkbox
          aria-label="Seleccionar página"
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={!table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
        />
      ),
      cell: ({ row }) =>
        row.original.puede_asignar_profesional ? (
          <Checkbox
            aria-label={`Seleccionar ${row.original.estudiante_nombre}`}
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
          />
        ) : null,
    },
    {
      id: "estudiante",
      accessorKey: "estudiante_nombre",
      enableSorting: false,
      header: "Estudiante",
      cell: ({ row }) => (
        <Link className="text-primary hover:underline" to={paths.app.piarFicha.getHref(row.original.id)} onMouseEnter={() => prefetch(row.original.id)}>
          {row.original.estudiante_nombre}
        </Link>
      ),
    },
    { id: "grado_grupo", accessorKey: "grado_grupo", enableSorting: false, header: "Grado/Grupo" },
    {
      id: "condicion",
      accessorKey: "condicion",
      enableSorting: false,
      header: "Condición",
      cell: ({ row }) => row.original.condicion ?? "—",
    },
    {
      id: "estado",
      accessorKey: "estado_nombre",
      enableSorting: false,
      header: "Estado",
      cell: ({ row }) => (
        <Badge variant="soft" color={COLOR_ESTADO[row.original.estado_codigo] ?? "muted"}>
          <span>{row.original.estado_nombre}</span>
        </Badge>
      ),
    },
    {
      id: "ajustes",
      accessorKey: "ajustes",
      enableSorting: false,
      header: () => <span className="block text-center">Ajustes</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.ajustes}</span>,
    },
    {
      id: "pendientes",
      accessorKey: "seguimientos_pendientes",
      enableSorting: false,
      header: () => <span className="block text-center">Seguimientos pendientes</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.seguimientos_pendientes}</span>,
    },
    {
      id: "profesional",
      accessorKey: "profesional_cargo",
      enableSorting: false,
      header: "Profesional a cargo",
      cell: ({ row }) =>
        row.original.profesional_cargo ? (
          row.original.profesional_cargo
        ) : (
          <Badge variant="soft" color="muted">
            <span>Sin profesional a cargo</span>
          </Badge>
        ),
    },
    {
      id: "actions",
      enableHiding: false,
      header: () => null,
      size: anchoAccionesFila(6),
      cell: ({ row }) => {
        const r = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de ${r.estudiante_nombre}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => irFicha(r) },
              { id: "modificar", label: "Modificar", icon: <PencilIcon />, disabled: !r.puede_modificar, onSelect: () => irFicha(r) },
              {
                id: "acta",
                label: "Cargar acta",
                icon: <FileUploadOutlinedIcon />,
                disabled: !r.puede_cargar_acta,
                onSelect: () => irFicha(r, "acta"),
              },
              { id: "cerrar", label: "Cerrar", icon: <LockIcon />, disabled: !r.puede_cerrar, onSelect: () => irFicha(r, "cerrar") },
              {
                id: "asignar-profesional",
                label: r.fk_tfuncionario_cargo != null ? "Reasignar profesional a cargo" : "Asignar profesional a cargo",
                icon: <PersonAddIcon />,
                disabled: !r.puede_asignar_profesional,
                onSelect: () => asignarProfesional(r),
              },
              { id: "tomar", label: "Tomar a cargo", icon: <PersonCheckIcon />, disabled: !puedeTomarACargo(r), onSelect: () => tomarACargo(r) },
            ]}
          />
        )
      },
    },
  ]
  // Las cifras cuentan todo el PIAR y el docente solo ve lo de sus asignaturas (Regla 1).
  const sinCifras = (c: ColumnDef<PiarRow>) => access.veAvisoSinPiar || (c.id !== "ajustes" && c.id !== "pendientes")
  // La casilla solo existe para quien puede asignar a alguna fila de la página.
  const conCasilla = (c: ColumnDef<PiarRow>) => hayAsignables || c.id !== "select"
  return columnas.filter((c) => sinCifras(c) && conCasilla(c))
}
