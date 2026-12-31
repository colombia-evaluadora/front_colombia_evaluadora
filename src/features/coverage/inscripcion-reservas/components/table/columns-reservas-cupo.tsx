"use no memo"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import type { ComponentType } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { DataTableColumnHeader } from "@/components/data-table"
import {
  ArrowCounterClockwiseIcon,
  ArrowsLeftRightIcon,
  ArmchairIcon,
  CheckIcon,
  EyeIcon,
  FileTextIcon,
  LockIcon,
  PaperPlaneTiltIcon,
  PersonAddIcon,
  PersonRemoveIcon,
  XCircleIcon,
  XIcon,
} from "@/components/ui/icons"

import { ESTADO_RESERVA_UI } from "@/features/coverage/inscripcion-reservas/api/ui-mappings"
import type { ReservaCupo } from "@/features/coverage/inscripcion-reservas/api/types/reserva-cupo"

export type AccionReserva =
  | "VER_DETALLE"
  | "RESERVAR_CUPO"
  | "ASIGNAR_GRUPO"
  | "CAMBIAR_JORNADA_SEDE"
  | "SOLICITAR_TRASLADO"
  | "CANCELAR_TRASLADO"
  | "GENERAR_CONSTANCIA"
  | "LIBERAR"
  | "REGISTRAR_RETIRO"
  | "RESTITUIR"
  | "ACEPTAR_TRASLADO"
  | "RECHAZAR_TRASLADO"

const ACCIONES: Record<
  AccionReserva,
  { label: string; icon: ComponentType<{ className?: string }>; destructiva?: boolean }
> = {
  VER_DETALLE: { label: "Ver detalle", icon: EyeIcon },
  RESERVAR_CUPO: { label: "Reservar cupo", icon: ArmchairIcon },
  ASIGNAR_GRUPO: { label: "Asignar grupo", icon: PersonAddIcon },
  CAMBIAR_JORNADA_SEDE: { label: "Cambiar jornada o sede", icon: ArrowsLeftRightIcon },
  SOLICITAR_TRASLADO: { label: "Solicitar traslado", icon: PaperPlaneTiltIcon },
  CANCELAR_TRASLADO: { label: "Cancelar traslado", icon: XCircleIcon },
  GENERAR_CONSTANCIA: { label: "Generar constancia", icon: FileTextIcon },
  REGISTRAR_RETIRO: { label: "Registrar retiro", icon: PersonRemoveIcon },
  LIBERAR: { label: "Liberar manualmente", icon: LockIcon },
  RESTITUIR: { label: "Restituir", icon: ArrowCounterClockwiseIcon },
  ACEPTAR_TRASLADO: { label: "Aceptar traslado", icon: CheckIcon },
  RECHAZAR_TRASLADO: { label: "Rechazar traslado", icon: XIcon, destructiva: true },
}

/**
 * Acciones según el estado (Cobertura, Regla 33), en el orden del prototipo.
 * La reserva de origen Redistribución es protegida (3.5, C.3.RES.3a): solo se
 * le asigna grupo o, si el cupo es Oficial, se cambia de jornada o sede.
 */
export function accionesDeReserva(r: ReservaCupo): AccionReserva[] {
  if (r.trasladoEntrante) return ["VER_DETALLE", "ACEPTAR_TRASLADO", "RECHAZAR_TRASLADO"]
  const trasladoPendiente = r.estadoTraslado === "PENDIENTE"
  switch (r.estado) {
    case "RESERVADA":
      if (r.origen === "REDISTRIBUCION") {
        return [
          "VER_DETALLE",
          "ASIGNAR_GRUPO",
          ...(r.tipoCupo === "OFICIAL" ? (["CAMBIAR_JORNADA_SEDE"] as const) : []),
        ]
      }
      return [
        "VER_DETALLE",
        "ASIGNAR_GRUPO",
        "CAMBIAR_JORNADA_SEDE",
        "GENERAR_CONSTANCIA",
        trasladoPendiente ? "CANCELAR_TRASLADO" : "SOLICITAR_TRASLADO",
        "REGISTRAR_RETIRO",
        "LIBERAR",
      ]
    case "SIN_CONTINUIDAD":
      return ["VER_DETALLE", "RESERVAR_CUPO", "REGISTRAR_RETIRO", "LIBERAR"]
    case "LIBERADA":
      return ["VER_DETALLE", "RESTITUIR"]
    default:
      return ["VER_DETALLE"]
  }
}

function Marcas({ r }: { r: ReservaCupo }) {
  const marcas: { label: string; color: "orange" | "info" | "muted" }[] = []
  if (r.estado === "RESERVADA" && !r.trasladoEntrante && !r.confirmadaPorAcudiente) {
    marcas.push({ label: "Por confirmar", color: "orange" })
  }
  if (!r.trasladoEntrante && r.estadoTraslado === "PENDIENTE" && r.destinoTraslado) {
    marcas.push({ label: `Traslado pendiente hacia ${r.destinoTraslado}`, color: "orange" })
  }
  if (r.origen === "REDISTRIBUCION" && r.estado === "RESERVADA") {
    marcas.push({ label: "Ubicado por la entidad territorial", color: "info" })
  }
  if (r.estado === "LIBERADA" && r.motivoLiberacion) {
    marcas.push({ label: r.motivoLiberacion, color: "muted" })
  }
  if (!marcas.length) return <span className="text-muted-foreground">—</span>
  return (
    <div className="flex flex-wrap gap-1">
      {/* Fragmento y no string: el Badge no cambia mayúsculas (nombres propios) y sigue dibujando su punto. */}
      {marcas.map((m) => (
        <Badge key={m.label} variant="soft" color={m.color}>
          <>{m.label}</>
        </Badge>
      ))}
    </div>
  )
}

const texto = (valor: string) => valor || <span className="text-muted-foreground">—</span>

/**
 * Por qué una fila no se puede marcar para Asignar grupo por lote (3.6), o null.
 * Un grupo es de un solo grado, sede y jornada: con la primera marca, las de
 * otro grado, sede, jornada o período quedan bloqueadas; y solo las Reservadas.
 */
export function bloqueoLote(r: ReservaCupo, base: ReservaCupo | undefined): string | null {
  if (r.trasladoEntrante || r.estado !== "RESERVADA") return "Solo se asigna grupo a reservas Reservadas."
  if (!base) return null
  if (r.codigoGrado !== base.codigoGrado || r.fkTsede !== base.fkTsede || r.fkTlvJornada !== base.fkTlvJornada || r.periodoId !== base.periodoId) {
    return `Solo se marcan reservas de ${base.grado} · ${base.sede} · ${base.jornada}: un grupo es de un solo grado, sede y jornada.`
  }
  return null
}

export function createColumns({
  opera,
  territorial,
  onAction,
  baseLote,
}: {
  /** Falso: solo consulta; un rol territorial además solicita el traslado a nombre del origen (3.2.1). */
  opera: boolean
  territorial: boolean
  onAction: (accion: AccionReserva, reserva: ReservaCupo) => void
  /** Primera reserva marcada: fija el grado, la sede y la jornada del lote. */
  baseLote?: ReservaCupo
}): ColumnDef<ReservaCupo>[] {
  const permitida = (a: AccionReserva) => opera || a === "VER_DETALLE" || (territorial && a === "SOLICITAR_TRASLADO")
  const columnas: ColumnDef<ReservaCupo>[] = [
    {
      id: "select",
      enableHiding: false,
      enableSorting: false,
      size: 32,
      header: () => <span className="sr-only">Seleccionar para asignar grupo</span>,
      cell: ({ row }) => {
        const marcada = row.getIsSelected()
        const motivo = marcada ? null : bloqueoLote(row.original, baseLote)
        const casilla = (
          <Checkbox
            aria-label={`Seleccionar la reserva de ${row.original.estudiante}`}
            className="translate-y-0.5"
            checked={marcada}
            disabled={Boolean(motivo)}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
          />
        )
        if (!motivo) return casilla
        return (
          <Tooltip>
            {/* Una casilla deshabilitada no recibe el hover: el tooltip va en un span. */}
            <TooltipTrigger render={<span className="inline-flex" />}>{casilla}</TooltipTrigger>
            <TooltipContent className="max-w-xs">{motivo}</TooltipContent>
          </Tooltip>
        )
      },
    },
    {
      id: "estudiante",
      accessorKey: "estudiante",
      meta: { label: "Estudiante" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
      cell: ({ row }) => (
        <span>
          {row.original.estudiante}
          {row.original.establecimientoOrigen ? (
            <span className="text-muted-foreground"> ({row.original.establecimientoOrigen})</span>
          ) : null}
        </span>
      ),
    },
    {
      id: "grado",
      accessorKey: "grado",
      meta: { label: "Grado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Grado" />,
      cell: ({ row }) => texto(row.original.grado),
    },
    {
      id: "sede",
      accessorKey: "sede",
      meta: { label: "Sede" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" />,
      cell: ({ row }) => texto(row.original.sede),
    },
    {
      id: "jornada",
      accessorKey: "jornada",
      meta: { label: "Jornada" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Jornada" />,
      cell: ({ row }) => texto(row.original.jornada),
    },
    {
      id: "estado",
      accessorKey: "estado",
      meta: { label: "Estado" },
      header: "Estado",
      enableSorting: false,
      cell: ({ row }) => {
        // El entrante no es una reserva de aquí: se muestra el estado de su traslado.
        if (row.original.trasladoEntrante) {
          return (
            <Badge variant="soft" color="orange">
              Traslado entrante · Pendiente
            </Badge>
          )
        }
        const ui = ESTADO_RESERVA_UI[row.original.estado]
        return (
          <Badge variant="soft" color={ui.color}>
            {ui.label}
          </Badge>
        )
      },
    },
    {
      id: "marcas",
      meta: { label: "Marcas" },
      header: "Marcas",
      enableSorting: false,
      cell: ({ row }) => <Marcas r={row.original} />,
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: anchoAccionesFila(6),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la reserva de ${row.original.estudiante}`}
          acciones={accionesDeReserva(row.original).filter(permitida).map((accion) => {
            const { label, icon: Icon, destructiva } = ACCIONES[accion]
            return { id: accion, label, icon: <Icon />, destructiva, onSelect: () => onAction(accion, row.original) }
          })}
        />
      ),
    },
  ]
  return opera ? columnas : columnas.filter((c) => c.id !== "select")
}

export { ACCIONES }
