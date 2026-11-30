import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { outboxHeaders } from "@/lib/offline/outbox/headers"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import type { MutationConfig } from "@/lib/react-query"

import { queryString } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { observadorKeys } from "@/features/gestion-estudiantil/observador/api/query-keys"

const BASE = "/gestion-estudiantil/observador"

/** Fila de `GET /observador/firmados?FK_MATRICULA=` (histórico de firmados del estudiante). */
export interface ObservadorFirmadoRow {
  id: number
  fk_tmatricula: number
  fk_tperiodo_evaluacion: number | null
  periodo_nombre: string | null
  fecha_firma: string
  fk_tarchivo: number
  archivo_nombre: string
  cargado_por: string
  cargado_en: string
}

export interface CargarFirmadoInput {
  FK_MATRICULA: number
  FK_PERIODO_EVALUACION: number | null
  FECHA_FIRMA: string
  archivo: File
}

/** Paso 1 (file-service, campo `SOPORTE`): reserva el TARCHIVO y devuelve su pk. */
async function subirFirmado(archivo: File, background = false): Promise<number> {
  const raw = await postMultipart<{ rows?: Record<string, unknown>[] } | Record<string, unknown>>(
    `/eval-col${BASE}/firmado/soporte`,
    {},
    { SOPORTE: archivo },
    { background },
  )
  const fila = (raw && "rows" in raw && Array.isArray(raw.rows) ? raw.rows[0] : raw) as Record<string, unknown>
  const pk = fila?.pk_tarchivo ?? Object.values(fila ?? {}).find((v) => typeof v === "number")
  if (typeof pk !== "number") throw new Error("No se pudo cargar el observador firmado.")
  return pk
}

type FirmadoPayload = Omit<CargarFirmadoInput, "archivo"> & { archivo: string; archivoNombre: string }

/**
 * Fase 2 offline: sin red el PDF se guarda cifrado en la cola (store `blobs`) y los dos pasos
 * (subir el archivo, registrar el firmado con su pk) se hacen al volver la conexión. La subida se
 * memoriza por op: un reintento del paso 2 no vuelve a subir el archivo.
 */
registerOutboxHandler<FirmadoPayload>({
  kind: "observador.firmado",
  version: 1,
  entityKey: (p) => `observador-firmado:${p.FK_MATRICULA}:${p.FK_PERIODO_EVALUACION ?? "-"}:${p.FECHA_FIRMA}`,
  upload: (file, background) => subirFirmado(file, background),
  async send({ archivo, archivoNombre: _nombre, ...datos }, ctx) {
    const pk = await ctx.resolveFile(archivo)
    return evalCol.postRow<{ id: number }>(`${BASE}/firmado`, { ...datos, FK_ARCHIVO: pk }, { headers: outboxHeaders(ctx) })
  },
  invalidates: () => [[...observadorKeys.all, "firmados"]],
  describe: (p) => ({ titulo: "Cargar observador firmado", detalle: `${p.archivoNombre} · ${p.FECHA_FIRMA}`, ruta: "/app/gestion-estudiantil/observador" }),
})

async function cargarFirmado({ archivo, ...datos }: CargarFirmadoInput): Promise<{ queued?: boolean }> {
  const r = await runOrQueue<FirmadoPayload>(
    "observador.firmado",
    { ...datos, archivo: "firmado", archivoNombre: archivo.name },
    { files: { firmado: archivo } },
  )
  return r.queued ? { queued: true } : {}
}

export function useCargarFirmado({ mutationConfig }: { mutationConfig?: MutationConfig<typeof cargarFirmado> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: cargarFirmado,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: [...observadorKeys.all, "firmados"] })
      onSuccess?.(...args)
    },
  })
}

export function useObservadorFirmadosQuery(matricula: number | undefined) {
  return useQuery({
    queryKey: [...observadorKeys.all, "firmados", matricula ?? "none"],
    queryFn: () => evalCol.getRows<ObservadorFirmadoRow>(`${BASE}/firmados${queryString({ FK_MATRICULA: matricula })}`),
    enabled: matricula != null,
    retry: false,
  })
}
