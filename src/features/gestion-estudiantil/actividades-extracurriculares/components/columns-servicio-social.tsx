import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { EyeIcon, FileTextIcon } from "@/components/ui/icons"

import { columnaOrden } from "@/features/gestion-estudiantil/commons/components/encabezado-orden"
import type { MapaOrden } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { formatNumero } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { ServicioSocialRow } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import {
  ESTADO_SERVICIO_SOCIAL_COLOR,
  ESTADO_SERVICIO_SOCIAL_ETIQUETA,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/ui-mappings"

interface ColumnasOpciones {
  onVer: (fila: ServicioSocialRow) => void
  /** G.5.SOC.LIS.3: el certificado, solo con el servicio social cumplido (el backend igual lo valida). */
  onCertificado?: (fila: ServicioSocialRow) => void
}

/** Columnas que el backend ordena (`QUERY.ORDEN`/`BODY.ORDEN`): id de columna → valor de ORDEN. */
export const ORDEN_SERVICIO_SOCIAL: MapaOrden = {
  estudiante: "estudiante",
  grado_grupo: "grupo",
  horas: "horas",
  estado: "estado",
}

const columna = (id: string, titulo: string) => columnaOrden<ServicioSocialRow>(ORDEN_SERVICIO_SOCIAL, id, titulo)

/** Columnas del listado de servicio social (G.5.SOC.LIS): Estudiante · Grado/Grupo · Horas · Estado; Sede y Jornada ocultas. */
export function buildColumnsServicioSocial({ onVer, onCertificado }: ColumnasOpciones): ColumnDef<ServicioSocialRow>[] {
  return [
    {
      ...columna("estudiante", "Estudiante"),
      accessorFn: (f) => f.estudiante_nombre,
      cell: ({ row }) => (
        <div className="flex flex-col items-start">
          <span>{row.original.estudiante_nombre}</span>
          <span className="text-xs text-muted-foreground">{row.original.estudiante_documento}</span>
        </div>
      ),
    },
    { ...columna("grado_grupo", "Grado/Grupo"), accessorKey: "grado_grupo" },
    { ...columna("sede", "Sede"), accessorKey: "sede_nombre" },
    { ...columna("jornada", "Jornada"), accessorKey: "jornada_nombre" },
    {
      ...columna("horas", "Horas"),
      accessorFn: (f) => `${formatNumero(f.horas)} de ${formatNumero(f.horas_requeridas)}`,
      cell: ({ row }) => {
        const { horas, horas_requeridas: requeridas } = row.original
        return (
          <Progress
            value={Math.min(horas, requeridas)}
            max={requeridas || 1}
            // En la tabla la barra se encogía hasta una rayita: lleva su propio ancho.
            className="flex-nowrap items-center gap-3 [&>[data-slot=progress-track]]:w-20 [&>[data-slot=progress-track]]:shrink-0 [&>[data-slot=progress-track]]:h-1.5 [&>[data-slot=progress-track]]:rounded-full [&_[data-slot=progress-indicator]]:rounded-full"
          >
            <span className="order-last text-sm tabular-nums">
              {formatNumero(horas)} de {formatNumero(requeridas)}
            </span>
          </Progress>
        )
      },
    },
    {
      ...columna("estado", "Estado"),
      accessorFn: (f) => ESTADO_SERVICIO_SOCIAL_ETIQUETA[f.estado],
      cell: ({ row }) => (
        <Badge variant="soft" color={ESTADO_SERVICIO_SOCIAL_COLOR[row.original.estado]}>
          {ESTADO_SERVICIO_SOCIAL_ETIQUETA[row.original.estado]}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(onCertificado ? 2 : 1),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.estudiante_nombre}`}
          acciones={[
            { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onVer(row.original) },
            ...(onCertificado
              ? [
                  {
                    id: "certificado",
                    label: "Certificado de servicio social",
                    icon: <FileTextIcon />,
                    // Las que no aplican se deshabilitan, no se ocultan (CLAUDE.md §13).
                    disabled: row.original.estado !== "CUMPLIDO" || !row.original.puede_certificar,
                    onSelect: () => onCertificado(row.original),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ]
}
