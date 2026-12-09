import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { prematriculaKeys } from "@/features/portal/prematricula/api/query-keys"
import type {
  DecisionPrematricula,
  DestinoTraslado,
  EstadoReserva,
  EstadoTraslado,
  OpcionCatalogo,
  Prematricula,
  ReservaPrematricula,
  UbicacionDestino,
} from "@/features/portal/prematricula/api/types"

export const PREMATRICULA_BASE = "/cobertura-academica/prematricula"

const datos = <T>(rows: { datos: T | null }[]): T | null => rows[0]?.datos ?? null

/** Traslado de `fn_reserva_obtener_interno` (sso V508), camelCase ya en el back. */
interface TrasladoJson {
  fkTestablecimientoDestino: number | null
  establecimientoDestino: string | null
  fueraPlataforma: boolean | null
  fkTlvMotivoTraslado: number | null
  motivoTraslado: string | null
  fkTsedePreferida: number | null
  sedePreferida: string | null
  fkTlvJornadaPreferida: number | null
  jornadaPreferida: string | null
  tieneHermano: boolean | null
  documentoHermano: string | null
  compartirSoportes: boolean | null
  observacion: string | null
  estado: EstadoTraslado | null
  estadoNombre: string | null
  solicitadoAt: string | null
  motivoRechazo: string | null
}

interface ReservaJson {
  id: number
  establecimiento: { id: number; nombre: string } | null
  decision: DecisionPrematricula | null
  fkTlvMotivoRetiro: number | null
  motivoRetiro: string | null
  grado: string | null
  sede: string | null
  jornada: string | null
  estado: EstadoReserva
  estadoNombre: string | null
  confirmadaAcudiente: boolean | null
  confirmadaAt: string | null
  motivoLiberacion: string | null
  motivoLiberacionNombre: string | null
  fechaLiberacion: string | null
  traslado: TrasladoJson | null
}

interface PrematriculaJson {
  fkTmatricula: number
  estudiante: string | null
  fkTestablecimiento: number
  gradoActual: string | null
  grupoActual: string | null
  jornadaActual: string | null
  gradoSiguiente: string | null
  noRenovacion: boolean | null
  enLinea: boolean | null
  plazo: string | null
  plazoVencido: boolean | null
  reserva: ReservaJson | null
}

const toReserva = (r: ReservaJson): ReservaPrematricula => ({
  id: r.id,
  establecimiento: r.establecimiento?.nombre ?? "",
  decision: r.decision,
  motivoRetiroId: r.fkTlvMotivoRetiro,
  motivoRetiro: r.motivoRetiro ?? "",
  grado: r.grado ?? "",
  sede: r.sede ?? "",
  jornada: r.jornada ?? "",
  estado: r.estado,
  estadoNombre: r.estadoNombre ?? "",
  confirmadaAcudiente: r.confirmadaAcudiente === true,
  confirmadaAt: r.confirmadaAt,
  motivoLiberacion: r.motivoLiberacion,
  motivoLiberacionNombre: r.motivoLiberacionNombre ?? "",
  fechaLiberacion: r.fechaLiberacion?.slice(0, 10) ?? null,
  traslado: r.traslado
    ? {
        destinoId: r.traslado.fkTestablecimientoDestino,
        destino: r.traslado.establecimientoDestino ?? "",
        fueraPlataforma: r.traslado.fueraPlataforma === true,
        motivoId: r.traslado.fkTlvMotivoTraslado,
        motivo: r.traslado.motivoTraslado ?? "",
        sedePreferidaId: r.traslado.fkTsedePreferida,
        sedePreferida: r.traslado.sedePreferida ?? "",
        jornadaPreferidaId: r.traslado.fkTlvJornadaPreferida,
        jornadaPreferida: r.traslado.jornadaPreferida ?? "",
        tieneHermano: r.traslado.tieneHermano === true,
        documentoHermano: r.traslado.documentoHermano ?? "",
        compartirSoportes: r.traslado.compartirSoportes === true,
        observacion: r.traslado.observacion ?? "",
        estado: r.traslado.estado,
        estadoNombre: r.traslado.estadoNombre ?? "",
        solicitadoAt: r.traslado.solicitadoAt,
        motivoRechazo: r.traslado.motivoRechazo ?? "",
      }
    : null,
})

export const toPrematricula = (p: PrematriculaJson): Prematricula => ({
  matriculaId: p.fkTmatricula,
  estudiante: p.estudiante ?? "",
  establecimientoId: p.fkTestablecimiento,
  gradoActual: p.gradoActual ?? "",
  grupoActual: p.grupoActual ?? "",
  jornadaActual: p.jornadaActual ?? "",
  gradoSiguiente: p.gradoSiguiente ?? "",
  noRenovacion: p.noRenovacion === true,
  enLinea: p.enLinea === true,
  plazo: p.plazo?.slice(0, 10) ?? null,
  plazoVencido: p.plazoVencido === true,
  reserva: p.reserva ? toReserva(p.reserva) : null,
})

/** La prematrícula de la matrícula del estudiante elegido en la cabecera. */
export function usePrematriculaQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: prematriculaKeys.detalle(matriculaId ?? "none"),
    queryFn: async () => {
      const p = datos(
        await evalCol.getRows<{ datos: PrematriculaJson | null }>(
          `${PREMATRICULA_BASE}/${matriculaId}`,
        ),
      )
      return p ? toPrematricula(p) : null
    },
    enabled: matriculaId != null,
  })
}

/** Establecimientos de destino del traslado (Regla 78), sin el actual. */
export function useDestinosQuery(matriculaId: number | null, enabled: boolean) {
  return useQuery({
    queryKey: prematriculaKeys.destinos(matriculaId ?? "none"),
    queryFn: async (): Promise<DestinoTraslado[]> =>
      (
        datos(
          await evalCol.getRows<{ datos: { pk_establecimiento: number; nombre: string }[] | null }>(
            `${PREMATRICULA_BASE}/${matriculaId}/destinos`,
          ),
        ) ?? []
      ).map((d) => ({ id: d.pk_establecimiento, nombre: d.nombre })),
    enabled: enabled && matriculaId != null,
    staleTime: 5 * 60_000,
  })
}

/** Jornada y sede preferidas: las del destino que ofrecen el grado siguiente. */
export function useUbicacionesDestinoQuery(matriculaId: number | null, destinoId: number | null) {
  return useQuery({
    queryKey: prematriculaKeys.ubicaciones(matriculaId ?? "none", destinoId ?? "none"),
    queryFn: async (): Promise<UbicacionDestino[]> =>
      (
        datos(
          await evalCol.getRows<{
            datos: { fkTsede: number; sede: string; fkTlvJornada: number; jornada: string }[] | null
          }>(`${PREMATRICULA_BASE}/${matriculaId}/destino-ubicaciones?DESTINO=${destinoId}`),
        ) ?? []
      ).map((u) => ({
        sedeId: u.fkTsede,
        sede: u.sede,
        jornadaId: u.fkTlvJornada,
        jornada: u.jornada,
      })),
    enabled: matriculaId != null && destinoId != null,
  })
}

/**
 * Regla 31 (W.5.EXC.2): ¿el documento es de un estudiante con matrícula vigente en el destino? Solo con un
 * documento con forma válida; mientras no responde, `undefined`.
 */
export function useVerificarHermanoQuery(
  matriculaId: number | null,
  destinoId: number | null,
  documento: string,
) {
  return useQuery({
    queryKey: prematriculaKeys.hermano(matriculaId ?? "none", destinoId ?? "none", documento),
    queryFn: async () => {
      const [fila] = await evalCol.postRows<{ verificado: boolean }>(
        `${PREMATRICULA_BASE}/${matriculaId}/verificar-hermano`,
        {
          DOCUMENTO: documento,
          FK_TESTABLECIMIENTO_DESTINO: destinoId,
        },
      )
      return fila?.verificado === true
    },
    enabled: matriculaId != null && destinoId != null && DOCUMENTO_HERMANO_PATTERN.test(documento),
    staleTime: 60_000,
  })
}

export const DOCUMENTO_HERMANO_PATTERN = /^[A-Za-z0-9]{5,20}$/

/**
 * Motivos de retiro de la prematrícula: la lista del retiro de matrícula sin Traslado a otro establecimiento
 * (para eso está Solicita traslado) ni Decisión disciplinaria, que solo la registra el sistema (sso V503).
 */
export const MOTIVOS_RETIRO_EXCLUIDOS = ["TRASLADO_OTRO_EE", "DECISION_DISCIPLINARIA"]

const toOpciones = (
  rows: { pk_lista_valor: number; valor: string; nombre: string }[],
): OpcionCatalogo[] => rows.map((r) => ({ id: r.pk_lista_valor, valor: r.valor, nombre: r.nombre }))

export function useCatalogoQuery(
  categoria: "DECISION_PREMATRICULA" | "MOTIVO_TRASLADO" | "TIPO_MOTIVO_RETIRO",
) {
  return useQuery({
    ...selectCategoryQueryOptions(categoria),
    select: (rows) => {
      const opciones = toOpciones(rows)
      return categoria === "TIPO_MOTIVO_RETIRO"
        ? opciones.filter((o) => !MOTIVOS_RETIRO_EXCLUIDOS.includes(o.valor))
        : opciones
    },
  })
}
