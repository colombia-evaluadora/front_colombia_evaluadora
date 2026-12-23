import type { OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { outboxHeaders } from "@/lib/offline/outbox/headers"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import type { SendCtx } from "@/lib/offline/outbox/types"
import { downloadReport } from "@/lib/report-client"
import type { MutationConfig } from "@/lib/react-query"
import type { RowsEnvelope } from "@/lib/response-envelope"
import type { ExportFormat } from "@/features/establishment/institution/api/types/export"

import { observadorKeys } from "@/features/gestion-estudiantil/observador/api/query-keys"
import { clavesAfectadas, invalidarModulos } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"
import type {
  AnotacionActualizarInput,
  AnotacionCrearInput,
  AnotacionRow,
  CodigoAnotacion,
  ObservadorQueryFilters,
  TipoImpresion,
} from "@/features/gestion-estudiantil/observador/api/types"

/*
 * Fase 2 offline: crear, modificar y anular se encolan en la outbox sin red (cifrada con el PIN,
 * `Idempotency-Key` fija por op: el reintento no duplica) y se envían solos al volver la conexión.
 * Modificar y anular se superponen sobre el cache (detalle y listados) para que la pantalla muestre
 * el cambio; crear no, porque la fila completa (estudiante, grado, sede…) la arma el servidor: queda
 * en «Cambios sin conexión» hasta enviarse. Una anotación creada sin red no se puede modificar ni
 * anular hasta sincronizar (todavía no tiene id).
 */

type ConCola<R> = R & { queued?: boolean }

const BASE = "/gestion-estudiantil/observador"
const RUTA = "/app/gestion-estudiantil/observador"

export interface AnularAnotacionInput {
  id: number
  motivo: string
}

const conClave = (ctx?: SendCtx) => (ctx ? { headers: outboxHeaders(ctx) } : undefined)

/** Con varios estudiantes el backend crea una anotación por cada uno (Regla 6). */
async function enviarCrear(input: AnotacionCrearInput, ctx?: SendCtx): Promise<{ id: number }[]> {
  // POST de escritura (no `evalCol.postRows`, que viaja como lectura y sin Idempotency-Key).
  const body = await api.post<RowsEnvelope<{ id: number }> | { id: number }[]>(
    `/eval-col${BASE}`,
    {
      FK_MATRICULAS: input.matriculas,
      FECHA: input.fecha,
      FK_COMPORTAMIENTO: input.comportamientoId,
      OBSERVACION: input.observacion.trim(),
      PREOCUPA_PERMANENCIA: input.preocupaPermanencia,
      REQUIERE_MEDIACION: input.requiereMediacion,
    },
    conClave(ctx),
  )
  // Como `evalCol`: desenvuelve `{ rows }` siempre (el mock puede devolver el arreglo plano).
  return Array.isArray(body) ? body : (body?.rows ?? [])
}

function enviarActualizar(input: AnotacionActualizarInput, ctx?: SendCtx) {
  return evalCol.putRow(
    `${BASE}/${input.id}`,
    {
      FECHA: input.fecha,
      FK_COMPORTAMIENTO: input.comportamientoId,
      OBSERVACION: input.observacion.trim(),
      PREOCUPA_PERMANENCIA: input.preocupaPermanencia,
    },
    conClave(ctx),
  )
}

function enviarAnular(input: AnularAnotacionInput, ctx?: SendCtx) {
  return evalCol.postRow(`${BASE}/${input.id}/anular`, { MOTIVO: input.motivo.trim() }, conClave(ctx))
}

/** Aplica `cambio` a la anotación `id` en el detalle y en toda página de listado cargada. */
export function parcharAnotacion(queryClient: QueryClient, id: number, cambio: (a: AnotacionRow) => AnotacionRow) {
  queryClient.setQueryData<AnotacionRow>(observadorKeys.detalle(id), (a) => (a ? cambio(a) : a))
  queryClient.setQueriesData<{ rows: AnotacionRow[] }>({ queryKey: [...observadorKeys.all, "lista"] }, (data) =>
    data?.rows ? { ...data, rows: data.rows.map((r) => (r.id === id ? cambio(r) : r)) } : data,
  )
}

/** Código del catálogo ya cargado (de cualquier establecimiento), para mostrar el nuevo sin red. */
function codigoEnCache(queryClient: QueryClient, id: number): CodigoAnotacion | undefined {
  for (const [, data] of queryClient.getQueriesData<CodigoAnotacion[]>({ queryKey: [...observadorKeys.all, "codigos"] })) {
    const codigo = data?.find((c) => c.id === id)
    if (codigo) return codigo
  }
  return undefined
}

const resumen = (fecha: string, texto: string) => `${fecha} · ${texto.trim().slice(0, 80)}`

registerOutboxHandler<AnotacionCrearInput>({
  kind: "observador.crear",
  version: 1,
  // Cada alta es una entidad propia: la clave de la op la distingue de otra igual.
  entityKey: (p) => `observador:nueva:${p.matriculas.join(",")}:${p.fecha}:${p.comportamientoId}`,
  send: (p, ctx) => enviarCrear(p, ctx),
  invalidates: () => clavesAfectadas("observador"),
  describe: (p) => ({
    titulo: p.matriculas.length > 1 ? `Registrar ${p.matriculas.length} anotaciones` : "Registrar anotación",
    detalle: resumen(p.fecha, p.observacion),
    ruta: RUTA,
  }),
})

registerOutboxHandler<AnotacionActualizarInput>({
  kind: "observador.actualizar",
  version: 1,
  entityKey: (p) => `observador:${p.id}`,
  // Dos modificaciones seguidas sin red: vale la última.
  coalesce: (_prev, next) => next,
  send: (p, ctx) => enviarActualizar(p, ctx),
  invalidates: () => clavesAfectadas("observador"),
  applyOptimistic: (queryClient, p) => {
    const codigo = codigoEnCache(queryClient, p.comportamientoId)
    parcharAnotacion(queryClient, p.id, (a) => ({
      ...a,
      fecha: p.fecha,
      observacion: p.observacion.trim(),
      preocupa_permanencia: p.preocupaPermanencia,
      fk_tcomportamiento: p.comportamientoId,
      ...(codigo ? { codigo: codigo.codigo, descripcion: codigo.descripcion, tipo_nombre: codigo.tipo_nombre } : {}),
    }))
  },
  describe: (p) => ({ titulo: "Modificar anotación", detalle: resumen(p.fecha, p.observacion), ruta: RUTA }),
})

registerOutboxHandler<AnularAnotacionInput>({
  kind: "observador.anular",
  version: 1,
  // Misma entidad que Modificar: sale después de una modificación pendiente de la misma anotación.
  entityKey: (p) => `observador:${p.id}`,
  send: (p, ctx) => enviarAnular(p, ctx),
  invalidates: () => clavesAfectadas("observador"),
  applyOptimistic: (queryClient, p) =>
    parcharAnotacion(queryClient, p.id, (a) => ({
      ...a,
      anulada: true,
      motivo_anulacion: p.motivo.trim(),
      puede_modificar: false,
      puede_anular: false,
    })),
  describe: (p) => ({ titulo: "Anular anotación", detalle: p.motivo.trim().slice(0, 80), ruta: RUTA }),
})

async function crearAnotacion(input: AnotacionCrearInput): Promise<ConCola<{ rows: { id: number }[] }>> {
  const r = await runOrQueue<AnotacionCrearInput, { id: number }[]>("observador.crear", input)
  return r.queued ? { rows: [], queued: true } : { rows: r.result }
}

async function actualizarAnotacion(input: AnotacionActualizarInput): Promise<ConCola<object>> {
  const r = await runOrQueue("observador.actualizar", input)
  return r.queued ? { queued: true } : {}
}

async function anularAnotacion(input: AnularAnotacionInput): Promise<ConCola<object>> {
  const r = await runOrQueue("observador.anular", input)
  return r.queued ? { queued: true } : {}
}

/** Toda escritura invalida el feature entero: listado, detalle y códigos cuelgan de `observadorKeys.all`. */
function useInvalidarObservador() {
  const queryClient = useQueryClient()
  // Encolada: el cache ya tiene el cambio optimista; la outbox invalida al enviarla.
  return (queued?: boolean) => {
    if (!queued) invalidarModulos(queryClient, "observador")
  }
}

export function useCrearAnotacion({ mutationConfig }: { mutationConfig?: MutationConfig<typeof crearAnotacion> } = {}) {
  const invalidar = useInvalidarObservador()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: crearAnotacion,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      invalidar(args[0].queued)
      onSuccess?.(...args)
    },
  })
}

export function useActualizarAnotacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof actualizarAnotacion> } = {}) {
  const invalidar = useInvalidarObservador()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: actualizarAnotacion,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      invalidar(args[0].queued)
      onSuccess?.(...args)
    },
  })
}

export function useAnularAnotacion({ mutationConfig }: { mutationConfig?: MutationConfig<typeof anularAnotacion> } = {}) {
  const invalidar = useInvalidarObservador()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: anularAnotacion,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      invalidar(args[0].queued)
      onSuccess?.(...args)
    },
  })
}

/** Exportar del listado: el mismo `FILTERS` y el mismo orden de la tabla, sin paginar (clave `observador-anotaciones`). */
function exportarAnotaciones(input: { filters: ObservadorQueryFilters; orden?: OrdenServidor; format: ExportFormat }) {
  return downloadReport("observador-anotaciones", { format: input.format, filters: input.filters, sorting: input.orden?.ORDEN ? { id: input.orden.ORDEN, desc: input.orden.DIR === "desc" } : undefined })
}

export function useExportarAnotaciones({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportarAnotaciones> } = {}) {
  return useMutation({ mutationFn: exportarAnotaciones, ...mutationConfig })
}

/** Imprimir observador (2.3): el PDF para firmar de un estudiante (clave `observador`). */
function imprimirObservador(input: { matriculaId: number; periodoId: number | null; tipo: TipoImpresion }) {
  return downloadReport("observador", {
    format: "pdf",
    filters: {
      FK_MATRICULA: input.matriculaId,
      FK_PERIODO_EVALUACION: input.periodoId,
      TIPO: input.tipo,
    },
  })
}

export function useImprimirObservador({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof imprimirObservador> } = {}) {
  return useMutation({ mutationFn: imprimirObservador, ...mutationConfig })
}
