import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { unwrapRows, type RowsEnvelope } from "@/lib/response-envelope"

import { estadoMock } from "@/features/bitacora/api/mock-bitacora"
import { bitacoraKeys } from "@/features/bitacora/api/query-keys"
import type {
  BitacoraCambio,
  BitacoraEstado,
  EventoOriginal,
  ValidacionesPrevias,
} from "@/features/bitacora/api/types/bitacora"

/** Fila de `POST /sso-admin/audit/bitacora/estado`. */
interface EstadoRow {
  pk_tbitacora: string
  cambios: BitacoraCambio[] | null
  vista: string | null
  restauracion: {
    puede: "S" | "N"
    motivo_bloqueo: string | null
    validaciones?: {
      dependencias: { ok: "S" | "N"; mensaje: string }
      reglas: { ok: "S" | "N"; motivo: string | null }
    } | null
  } | null
  creado?: { fecha: string; por: string } | null
  acceso?: { documento: string; tipo_cuenta: string; evento: string; ip: string | null; navegador: string | null } | null
  registro?: string | null
  evento_original?: EventoOriginal | null
}

const toEstado = (row: EstadoRow): BitacoraEstado => ({
  id: row.pk_tbitacora,
  cambios: row.cambios ?? [],
  vista: row.vista,
  puede: row.restauracion?.puede === "S",
  motivoBloqueo: row.restauracion?.motivo_bloqueo ?? null,
  creado: row.creado ?? null,
  acceso: row.acceso
    ? {
        documento: row.acceso.documento,
        tipoCuenta: row.acceso.tipo_cuenta,
        evento: row.acceso.evento,
        ip: row.acceso.ip,
        navegador: row.acceso.navegador,
      }
    : null,
  registro: row.registro ?? null,
  eventoOriginal: row.evento_original ?? null,
  validaciones: toValidaciones(row.restauracion?.validaciones),
})

function toValidaciones(v: NonNullable<EstadoRow["restauracion"]>["validaciones"]): ValidacionesPrevias | null {
  if (!v) return null
  return {
    dependencias: { ok: v.dependencias?.ok !== "N", mensaje: v.dependencias?.mensaje ?? "" },
    reglas: { ok: v.reglas?.ok !== "N", motivo: v.reglas?.motivo ?? null },
  }
}

// Las exportaciones van en el listado con un id propio: no son filas auditadas y /estado no las admite.
const esEventoAuditado = (id: string) => /^\d+-\d+$/.test(id)

export async function fetchEstado(ids: string[], establecimiento: string): Promise<BitacoraEstado[]> {
  if (env.ENABLE_API_MOCKING) return estadoMock(ids)
  const response = await api.query<RowsEnvelope<EstadoRow>>("/sso-admin/audit/bitacora/estado", {
    IDS: ids,
    FK_ESTABLECIMIENTO: establecimiento || undefined,
  })
  return unwrapRows(response).map(toEstado)
}

/**
 * Lo que el listado de ClickHouse no trae, para los eventos de la página:
 * campos legibles con su valor actual, la vista dueña y si se puede restaurar.
 */
export function useBitacoraEstadoQuery(idsDeLaPagina: string[], establecimiento: string) {
  const ids = idsDeLaPagina.filter(esEventoAuditado)
  return useQuery({
    queryKey: bitacoraKeys.estado(ids),
    queryFn: () => fetchEstado(ids, establecimiento),
    enabled: ids.length > 0,
    select: (rows) => new Map(rows.map((r) => [r.id, r])),
  })
}
