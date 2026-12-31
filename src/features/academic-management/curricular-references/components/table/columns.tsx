import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Link } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { CheckCircleIcon, FileTextIcon, PencilIcon, ProhibitIcon } from "@/components/ui/icons"
import { DataTableColumnHeader } from "@/components/data-table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useTruncated } from "@/hooks/use-truncated"
import { paths } from "@/config/paths"
import { formatPersonShort } from "@/features/academic-management/commons/utils/persona"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"

import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { CurricularReference } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import {
  curricularReferenceStatusBadge,
  curricularReferenceStatusLabel,
  formatLastModifiedDate,
  toSentenceCase,
} from "@/features/academic-management/curricular-references/api/ui-mappings"

interface CurricularReferenceColumnsOptions {
  /** Escritura en el menú REFERENTES_CURRICULARES; sin ella Editar e Inactivar/Activar van deshabilitadas. */
  puedeEditar: boolean
  /** Sin red no se abre el formulario (escribe). */
  editarBloqueado: boolean
  onEdit: (curricularReference: CurricularReference) => void
  onManage: (curricularReference: CurricularReference) => void
  onToggle: (curricularReference: CurricularReference) => void
  /** Hay un cambio de estado en curso. */
  isBusy: boolean
  /** Motivo por el que no se puede cambiar el estado de la fila (sin red), si lo hay. */
  blockedReason: (curricularReference: CurricularReference) => string | undefined
}

const MAX_LINES_CLASS = "line-clamp-5"

// Editar, Gestionar contenido, Inactivar/Activar (no se eliminan).
const ACCIONES_REFERENTE = 3

function enfoqueBadgeColor(code: string) {
  return code === "FORMATIVO" ? "warning" : code === "EVALUATIVO" ? "info" : "neutral"
}

function CatalogBadge({ item, color }: { item: CatalogItem | null; color: "info" | "warning" | "neutral" }) {
  if (!item) return <span className="text-sm">—</span>
  return (
    <Badge variant="soft" color={color} className="normal-case tracking-normal">
      {toSentenceCase(item.name)}
    </Badge>
  )
}

/** El nombre lleva al detalle (Gestor de contenido) del referente. */
function NameLinkCell({ id, name }: { id: number; name: string }) {
  const { ref, isTruncated } = useTruncated<HTMLAnchorElement>()
  const [open, setOpen] = useState(false)

  const content = (
    <Link
      ref={ref}
      to={paths.app.gestionAcademicaReferentesCurricularesDetalle.getHref(id)}
      search={(prev) => prev}
      className={`block max-w-[14rem] whitespace-normal font-bold text-primary hover:underline ${MAX_LINES_CLASS}`}
    >
      {name}
    </Link>
  )

  return (
    <Tooltip open={isTruncated && open} onOpenChange={setOpen}>
      <TooltipTrigger render={content} />
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  )
}

function LastModifiedCell({ reference }: { reference: CurricularReference }) {
  const date = formatLastModifiedDate(reference.lastModifiedAt)
  if (!date && !reference.lastModifiedBy) return <span className="text-sm">—</span>

  const text = [date, formatPersonShort(reference.lastModifiedBy)].filter(Boolean).join(" · ")
  // En la tarjeta del celular puede partirse; en la tabla va en una línea.
  return <span className="text-sm md:whitespace-nowrap">{text}</span>
}

export function createColumns({
  puedeEditar,
  editarBloqueado,
  onEdit,
  onManage,
  onToggle,
  isBusy,
  blockedReason,
}: CurricularReferenceColumnsOptions): ColumnDef<CurricularReference>[] {
  return [
    {
      accessorKey: "name",
      id: "name",
      meta: { label: "Nombre" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />,
      cell: ({ row }) => (
        <NameLinkCell id={row.original.id} name={row.original.name} />
      ),
      enableHiding: false,
    },
    {
      accessorKey: "educationLevel",
      id: "educationLevel",
      meta: { label: "Nivel educativo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nivel educativo" />,
      cell: ({ row }) => (
        row.original.educationLevels.length === 0 ? (
          <span className="text-sm">—</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {row.original.educationLevels.map((level) => (
              <Badge key={level.id} variant="soft" color="muted" className="normal-case tracking-normal">
                {toSentenceCase(level.name)}
              </Badge>
            ))}
          </div>
        )
      ),
    },
    {
      accessorKey: "pedagogicalApproach",
      id: "pedagogicalApproach",
      meta: { label: "Enfoque" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Enfoque" />,
      cell: ({ row }) => (
        <CatalogBadge
          item={row.original.pedagogicalApproach}
          color={enfoqueBadgeColor(row.original.pedagogicalApproach?.code ?? "")}
        />
      ),
    },
    {
      accessorKey: "evaluationType",
      id: "evaluationType",
      meta: { label: "Tipo de evaluación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo de evaluación" />,
      cell: ({ row }) => <CatalogBadge item={row.original.evaluationType} color="neutral" />,
    },
    {
      accessorKey: "totalGradosVinculados",
      id: "totalGradosVinculados",
      meta: { label: "Grados vinculados" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Grados vinculados" className="justify-center [&_button]:whitespace-nowrap! [&_span]:whitespace-nowrap!" />
      ),
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.totalGradosVinculados}</span>,
      // El listado del backend no ordena por esta columna.
      enableSorting: false,
    },
    {
      accessorKey: "active",
      id: "active",
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <Badge {...curricularReferenceStatusBadge(row.original.active)} className="normal-case tracking-normal">
          {curricularReferenceStatusLabel(row.original.active)}
        </Badge>
      ),
    },
    {
      accessorKey: "lastModifiedAt",
      id: "lastModifiedAt",
      meta: { label: "Última modificación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Última modificación" className="[&_button]:whitespace-nowrap! [&_span]:whitespace-nowrap!" />,
      cell: ({ row }) => <LastModifiedCell reference={row.original} />,
      // El listado del backend no ordena por esta columna.
      enableSorting: false,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const reference = row.original
        const nombre = reference.name || "referente"
        return (
          <AccionesFila
            etiqueta={`Acciones del referente ${nombre}`}
            acciones={[
              {
                id: "editar",
                label: "Editar",
                icon: <PencilIcon />,
                onSelect: () => onEdit(reference),
                disabled: !puedeEditar || editarBloqueado,
              },
              {
                id: "gestionar",
                label: "Gestionar contenido",
                icon: <FileTextIcon />,
                onSelect: () => onManage(reference),
              },
              {
                id: "estado",
                label: reference.active ? "Inactivar" : "Activar",
                icon: reference.active ? <ProhibitIcon /> : <CheckCircleIcon />,
                onSelect: () => onToggle(reference),
                disabled: !puedeEditar || isBusy || blockedReason(reference) != null,
              },
            ]}
          />
        )
      },
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_REFERENTE),
    },
  ]
}
