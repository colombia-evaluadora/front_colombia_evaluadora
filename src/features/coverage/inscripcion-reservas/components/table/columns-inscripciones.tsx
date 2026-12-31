"use no memo"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import type { ComponentType } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  CheckCircleIcon,
  CheckSquareIcon,
  EyeIcon,
  PencilIcon,
  PlusCircleIcon,
  ProhibitIcon,
  XCircleIcon,
} from "@/components/ui/icons"

import type { OpcionInscripcion } from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"
import {
  ESTADO_OPCION_UI,
  SITUACION_EDAD_UI,
  etiquetaOpcion,
} from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"

export type AccionInscripcion =
  | "VER_DETALLE"
  | "EDITAR"
  | "ADMITIR"
  | "NO_ADMITIR"
  | "AMPLIAR"
  | "ANULAR"
  | "ELEGIR_OPCION"

export const ACCIONES_INSCRIPCION: Record<
  AccionInscripcion,
  { label: string; icon: ComponentType<{ className?: string }> }
> = {
  VER_DETALLE: { label: "Ver detalle", icon: EyeIcon },
  EDITAR: { label: "Editar", icon: PencilIcon },
  ADMITIR: { label: "Admitir", icon: CheckCircleIcon },
  NO_ADMITIR: { label: "No admitir", icon: XCircleIcon },
  AMPLIAR: { label: "Ampliar inscripción", icon: PlusCircleIcon },
  ANULAR: { label: "Anular", icon: ProhibitIcon },
  ELEGIR_OPCION: { label: "Elegir opción", icon: CheckSquareIcon },
}

export const admisible = (o: OpcionInscripcion) =>
  o.estadoOpcion === "PENDIENTE" || o.estadoOpcion === "EN_LISTA_ESPERA"

/** Acciones por fila según la Sección 3.3, "Acciones por fila". */
function accionesDe(o: OpcionInscripcion, inscripcionCerrada: boolean): AccionInscripcion[] {
  const activa = o.estadoInscripcion !== "ANULADA"
  const acciones: AccionInscripcion[] = ["VER_DETALLE"]
  if (activa) acciones.push("EDITAR")
  if (admisible(o)) acciones.push("ADMITIR", "NO_ADMITIR")
  // Regla 27: Inscrita o En lista de espera, menos de tres opciones, antes del cierre y del sorteo.
  if (
    !inscripcionCerrada &&
    o.totalOpciones < 3 &&
    (o.estadoInscripcion === "INSCRITA" || o.estadoInscripcion === "EN_LISTA_ESPERA")
  ) {
    acciones.push("AMPLIAR")
  }
  if (activa) acciones.push("ANULAR")
  if (o.estadoInscripcion === "POR_ELEGIR") acciones.push("ELEGIR_OPCION")
  return acciones
}

/** Etiqueta de estado: el Badge soft dibuja su punto de color (§13). `punto` ya no se usa: todas llevan punto. */
export function Marca({
  label,
  color,
}: {
  label: string
  color: "success" | "orange" | "info" | "muted" | "destructive" | "neutral"
  punto?: boolean
}) {
  return (
    <Badge variant="soft" color={color} className="text-xs font-medium tracking-normal">
      {/* La etiqueta ya viene con su forma (sedes, jornadas, siglas): Badge no la pasa a minúscula. */}
      <>{label}</>
    </Badge>
  )
}

const TOOLTIP_SIN_AUTORIZACION =
  "El acudiente no ha autorizado el tratamiento de datos: solo se ven número, grado y opciones."

const ACTIONS_SIZE = anchoAccionesFila(6)

export function createInscripcionesColumns({
  opera,
  inscripcionCerrada,
  admisionAbierta,
  sinOrden,
  fechaSorteo,
  onAction,
}: {
  /** Falso: solo consulta (Ver detalle, sin selección). */
  opera: boolean
  /** Antes del sorteo no hay orden de admisión (C.3.INS.11). */
  sinOrden: boolean
  /** Ya llegó la fecha de cierre o se hizo el sorteo: no se amplía (Regla 27). */
  inscripcionCerrada: boolean
  admisionAbierta: boolean
  fechaSorteo: string
  onAction: (accion: AccionInscripcion, opcion: OpcionInscripcion) => void
}): ColumnDef<OpcionInscripcion>[] {
  const columnas: ColumnDef<OpcionInscripcion>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Seleccionar página"
          className="translate-y-0.5"
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={!table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Seleccionar la opción de ${row.original.aspirante}`}
          className="translate-y-0.5"
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 32,
    },
    {
      id: "posicion",
      accessorKey: "posicion",
      meta: { label: "Pos." },
      header: "Pos.",
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{sinOrden ? "—" : row.original.posicion}</span>,
    },
    {
      id: "numeroInscripcion",
      accessorKey: "numeroInscripcion",
      meta: { label: "Insc.", tarjeta: "titulo" },
      header: "Insc.",
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{row.original.numeroInscripcion}</span>,
    },
    {
      id: "aspirante",
      accessorKey: "aspirante",
      meta: { label: "Aspirante" },
      header: "Aspirante",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span>{row.original.sinAutorizacion ? "—" : row.original.aspirante}</span>
          {/* C.3.INS.1d (Regla 81): sin autorización el back oculta lo sensible. */}
          {row.original.sinAutorizacion && (
            <Tooltip>
              <TooltipTrigger render={<span />}>
                <Marca label="Sin autorización" color="muted" punto />
              </TooltipTrigger>
              <TooltipContent>{TOOLTIP_SIN_AUTORIZACION}</TooltipContent>
            </Tooltip>
          )}
          {row.original.documentosIncompletos && (
            <Tooltip>
              <TooltipTrigger render={<span />}>
                <Marca label="Documentos incompletos" color="orange" punto />
              </TooltipTrigger>
              <TooltipContent>Falta: {row.original.documentosFaltantes.join(", ")}.</TooltipContent>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      id: "prioridad",
      accessorKey: "prioridad",
      meta: { label: "Prioridad" },
      header: "Prioridad",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block max-w-28 whitespace-normal">{row.original.prioridad ?? "—"}</span>
      ),
    },
    {
      id: "numeroSorteo",
      accessorKey: "numeroSorteo",
      meta: { label: "Sorteo" },
      header: "Sorteo",
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{row.original.numeroSorteo ?? "—"}</span>,
    },
    {
      id: "opcion",
      meta: { label: "Opción" },
      header: "Opción",
      enableSorting: false,
      cell: ({ row }) => {
        const ui = ESTADO_OPCION_UI[row.original.estadoOpcion]
        return (
          <div className="flex flex-wrap items-center gap-1">
            <Marca {...ui} label={`${row.original.preferencia} · ${etiquetaOpcion(row.original)}`} />
            {row.original.desdeListaEspera ? (
              <Badge variant="soft" color="info" className="text-xs">Desde lista de espera</Badge>
            ) : null}
            {row.original.otroEstablecimiento && row.original.estadoOpcion !== "DESCARTADA" ? (
              <Badge variant="soft" color="info" className="text-xs">Admitida en otro establecimiento</Badge>
            ) : null}
          </div>
        )
      },
    },
    {
      id: "situacionEdad",
      meta: { label: "Situación de edad" },
      header: "Situación de edad",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.sinAutorizacion ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <Marca {...SITUACION_EDAD_UI[row.original.situacionEdad]} />
        ),
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: ACTIONS_SIZE,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.aspirante}`}
          acciones={accionesDe(row.original, inscripcionCerrada).filter((a) => opera || a === "VER_DETALLE").map((accion) => {
            const { label, icon: Icon } = ACCIONES_INSCRIPCION[accion]
            const bloqueada = accion === "ADMITIR" && !admisionAbierta
            return {
              id: accion,
              label,
              icon: <Icon />,
              disabled: bloqueada,
              motivo: bloqueada ? `El sorteo se ejecuta el ${fechaSorteo}; desde ese momento se habilita Admitir.` : undefined,
              onSelect: () => onAction(accion, row.original),
            }
          })}
        />
      ),
    },
  ]
  return opera ? columnas : columnas.filter((c) => c.id !== "select")
}
