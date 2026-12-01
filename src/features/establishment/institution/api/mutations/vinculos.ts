import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { downloadReport } from "@/lib/report-client"
import type { MutationConfig } from "@/lib/react-query"

import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import {
  toVinculosFilters,
  VINCULOS_BASE,
} from "@/features/establishment/institution/api/query/use-vinculos"
import type {
  ExportFormat,
  ExportResult,
} from "@/features/establishment/institution/api/types/export"
import type {
  PersonaNuevaVinculo,
  VinculosParams,
} from "@/features/establishment/institution/api/types/vinculo"

/**
 * Paso 1 de cada soporte: file-service lo sube (campo SOPORTE) y devuelve su `pk_tarchivo`, que luego viaja
 * en ARCHIVOS. Son reservados: no se publican.
 */
async function subirSoporte(archivo: File): Promise<number> {
  const raw = await postMultipart<{ rows?: Record<string, unknown>[] } | Record<string, unknown>>(
    `/eval-col${VINCULOS_BASE}/soporte`,
    {},
    { SOPORTE: archivo },
  )
  // Como en los otros soportes: con o sin el sobre `{ rows }`.
  const fila = (raw && "rows" in raw && Array.isArray(raw.rows) ? raw.rows[0] : raw) as Record<
    string,
    unknown
  >
  const id = fila?.pk_tarchivo ?? Object.values(fila ?? {}).find((v) => typeof v === "number")
  if (typeof id !== "number") throw new Error(`No se pudo subir el soporte ${archivo.name}.`)
  return id
}

async function subirSoportes(archivos: File[]) {
  const ids: number[] = []
  for (const archivo of archivos) ids.push(await subirSoporte(archivo))
  return ids
}

export interface GuardarVinculoInput {
  /** Presente = modificar. */
  id?: number
  /** Sin él, el backend usa el único establecimiento que gestiona quien registra. */
  establecimientoId: number | undefined
  /** Persona existente; sin ella, `personaNueva`. Al modificar no cambia. */
  personaId: number | null
  personaNueva: PersonaNuevaVinculo | null
  tipoId: number
  condicion: string
  alcance: string
  /** Solo al crear (al modificar el estado cambia con Verificar o Rechazar). */
  estado: EstadoVinculo
  motivo: string
  /** Soportes ya guardados que se conservan. */
  soportesExistentes: number[]
  archivosNuevos: File[]
}

/** Crear o modificar: sube los soportes nuevos y manda la lista completa de soportes. */
export async function guardarVinculo(input: GuardarVinculoInput, req?: AxiosRequestConfig): Promise<number> {
  const nuevos = await subirSoportes(input.archivosNuevos)
  const archivos = [...input.soportesExistentes, ...nuevos]
  if (input.id) {
    await evalCol.patchRow(`${VINCULOS_BASE}/${input.id}`, {
      FK_TLV_TIPO: input.tipoId,
      CONDICION: input.condicion.trim(),
      ALCANCE: input.alcance.trim(),
      ARCHIVOS: archivos,
    }, req)
    return input.id
  }
  const p = input.personaNueva
  const row = await evalCol.postRow<{ id: number }>(VINCULOS_BASE, {
    FK_ESTABLECIMIENTO: input.establecimientoId ?? null,
    FK_TUSUARIO: input.personaId,
    // Un objeto en null rompe el validador de placeholders: la persona nueva solo viaja cuando la hay.
    ...(input.personaId == null && p
      ? {
          PERSONA: {
            TIPODOCUMENTO: p.tipoDocumento,
            DOCUMENTO: p.documento.trim(),
            PRIMERNOMBRE: p.primerNombre.trim(),
            SEGUNDONOMBRE: p.segundoNombre.trim() || null,
            PRIMERAPELLIDO: p.primerApellido.trim(),
            SEGUNDOAPELLIDO: p.segundoApellido.trim() || null,
            CORREO: p.correo.trim() || null,
            TELEFONO: p.telefono.trim() || null,
          },
        }
      : {}),
    FK_TLV_TIPO: input.tipoId,
    CONDICION: input.condicion.trim(),
    ALCANCE: input.alcance.trim(),
    ESTADO: input.estado,
    MOTIVO: input.estado === "RECHAZADO" ? input.motivo.trim() || null : null,
    ARCHIVOS: archivos,
  }, req)
  return row.id
}

export function useGuardarVinculo({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof guardarVinculoCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarVinculoCola,
    ...rest,
    onSuccess: (...args) => {
      // Lista, detalle y la búsqueda de personas (puede haber una nueva) cuelgan del mismo prefijo.
      queryClient.invalidateQueries({ queryKey: establishmentKeys.vinculos.all })
      onSuccess?.(...args)
    },
  })
}

export interface DecidirVinculoInput {
  id: number
  decision: "verificar" | "rechazar"
  motivo?: string
}

/** Verificar o Rechazar (Regla 111): el backend guarda quién y cuándo, y no deja hacerlo sobre el propio vínculo. */
export function decidirVinculo({ id, decision, motivo }: DecidirVinculoInput, req?: AxiosRequestConfig) {
  return evalCol.postRow<{ id: number }>(
    `${VINCULOS_BASE}/${id}/${decision}`,
    decision === "rechazar" ? { MOTIVO: motivo?.trim() || null } : {}, req)
}

export function useDecidirVinculo({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof decidirVinculoCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: decidirVinculoCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: establishmentKeys.vinculos.all })
      onSuccess?.(...args)
    },
  })
}

/** Exportar la lista con los filtros de la tabla (reporting-service, clave `vinculos-participacion`). */
export function exportVinculos(input: {
  format: ExportFormat
  filters: Omit<VinculosParams, "pageIndex" | "pageSize">
}): Promise<ExportResult> {
  return downloadReport("vinculos-participacion", {
    format: input.format,
    filters: toVinculosFilters(input.filters),
    sorting: { ID: input.filters.sortBy ?? null, DESC: input.filters.sortDesc ?? false },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const guardarVinculoCola = encolable({
  kind: "establecimiento.guardarVinculo",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Guardar vinculo", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.vinculos.all],
  send: guardarVinculo,
})

const decidirVinculoCola = encolable({
  kind: "establecimiento.decidirVinculo",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Decidir vinculo", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.vinculos.all],
  send: decidirVinculo,
})
