import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import type {
  ArchivoProceso,
  GravedadCargo,
  ProcesoDisciplinario,
  ReciboNotificacion,
} from "@/features/portal/seguimiento/procesos/api/types"

interface ArchivoRow {
  archivo_id: number
  archivo_nombre: string | null
  archivo_tamano: number | null
}

interface ReciboRow {
  notificacion_id: number | null
  confirmado_en: string | null
  recibido_el?: string | null
  puede_confirmar?: boolean | null
}

interface ProcesoRow {
  id: number
  numero: string
  fecha_apertura: string
  estado: ProcesoDisciplinario["estado"]
  cargos:
    | (ReciboRow & {
        comunicado_el: string | null
        plazo_descargos: string | null
        pruebas: Array<{ descripcion: string | null } & Partial<ArchivoRow>> | null
        items: Array<{
          orden: number
          codigo: string | null
          nombre: string | null
          gravedad: GravedadCargo
          norma: string | null
          descripcion: string | null
          pruebas: Array<{ descripcion: string | null } & Partial<ArchivoRow>> | null
        }> | null
      })
    | null
  decision:
    | (ReciboRow & {
        notificada_el: string | null
        decidida_el?: string | null
        limite_recursos?: string | null
        instancia: string | null
        fecha: string
        cargos_probados: number[] | null
        motivacion: string | null
        acto: ArchivoRow | null
        sanciones: Array<{
          nombre: string
          fecha_inicio: string | null
          fecha_fin: string | null
          detalle: string | null
        }> | null
        plazo_recursos_dias: number | null
      })
    | null
  recursos: Array<
    ReciboRow & {
      tipo: string
      fecha_presentacion: string
      resuelto_el: string | null
      resultado: string | null
      instancia: string | null
      motivacion: string | null
      acto: ArchivoRow | null
    }
  > | null
}

const toArchivo = (a: Partial<ArchivoRow> | null | undefined): ArchivoProceso | null =>
  a?.archivo_id != null
    ? { archivoId: a.archivo_id, nombre: a.archivo_nombre ?? "Archivo", tamano: a.archivo_tamano ?? null }
    : null

const diaOpcional = (fecha: string | null | undefined) => (fecha ? dia(fecha) : null)

/** Recibido por el portal (`confirmado_en`) o registrado por el establecimiento (`recibido_el`); el botón solo si el back lo permite. */
function toRecibo(r: ReciboRow): ReciboNotificacion {
  const recibidoEl = diaOpcional(r.recibido_el ?? r.confirmado_en)
  return {
    notificacionId: r.notificacion_id,
    recibidoEl,
    puedeConfirmar: r.puede_confirmar ?? (r.notificacion_id != null && recibidoEl == null),
  }
}

const toProceso = (r: ProcesoRow): ProcesoDisciplinario => ({
  id: r.id,
  numero: r.numero,
  fechaApertura: dia(r.fecha_apertura),
  estado: r.estado,
  cargos: r.cargos
    ? {
        ...toRecibo(r.cargos),
        comunicadoEl: diaOpcional(r.cargos.comunicado_el),
        plazoDescargos: diaOpcional(r.cargos.plazo_descargos),
        pruebas: (r.cargos.pruebas ?? []).map((p) => ({ descripcion: p.descripcion ?? "", archivo: toArchivo(p) })),
        items: (r.cargos.items ?? []).map((c) => ({
          orden: c.orden,
          codigo: c.codigo ?? "",
          nombre: c.nombre ?? "",
          gravedad: c.gravedad,
          norma: c.norma ?? "",
          descripcion: c.descripcion ?? "",
          pruebas: (c.pruebas ?? []).map((p) => ({ descripcion: p.descripcion ?? "", archivo: toArchivo(p) })),
        })),
      }
    : null,
  decision: r.decision
    ? {
        ...toRecibo(r.decision),
        notificadaEl: diaOpcional(r.decision.notificada_el),
        decididaEl: diaOpcional(r.decision.decidida_el),
        limiteRecursos: diaOpcional(r.decision.limite_recursos),
        instancia: r.decision.instancia ?? "",
        fecha: dia(r.decision.fecha),
        cargosProbados: r.decision.cargos_probados ?? [],
        motivacion: r.decision.motivacion ?? "",
        acto: toArchivo(r.decision.acto),
        sanciones: (r.decision.sanciones ?? []).map((s) => ({
          nombre: s.nombre,
          fechaInicio: diaOpcional(s.fecha_inicio),
          fechaFin: diaOpcional(s.fecha_fin),
          detalle: s.detalle ?? "",
        })),
        plazoRecursosDias: r.decision.plazo_recursos_dias,
      }
    : null,
  recursos: (r.recursos ?? []).map((x) => ({
    ...toRecibo(x),
    tipo: x.tipo,
    fechaPresentacion: dia(x.fecha_presentacion),
    resueltoEl: diaOpcional(x.resuelto_el),
    resultado: x.resultado ?? "",
    instancia: x.instancia ?? "",
    motivacion: x.motivacion ?? "",
    acto: toArchivo(x.acto),
  })),
})

/** Procesos disciplinarios de la matrícula elegida, del más reciente al más antiguo (W.12). */
export function useProcesosQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.procesos.lista(matriculaId ?? "none"),
    queryFn: async () =>
      (
        await evalCol.getRows<ProcesoRow>(
          conParametros("/portal/seguimiento/procesos", { MATRICULA: matriculaId }),
        )
      ).map(toProceso),
    enabled: matriculaId != null,
  })
}
