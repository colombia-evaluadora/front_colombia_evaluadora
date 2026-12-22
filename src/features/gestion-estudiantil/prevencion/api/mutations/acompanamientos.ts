import { useMutation } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { downloadReport } from "@/lib/report-client"

import { BASE_ACOMPANAMIENTOS } from "@/features/gestion-estudiantil/prevencion/api/query/use-acompanamientos-query"
import { subirSoportePrevencion } from "@/features/gestion-estudiantil/prevencion/api/mutations/soporte-prevencion"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type {
  AccionAcompInput,
  AcompanamientosQueryFilters,
  AcompConsumoInput,
  AcompEmbarazoInput,
  CrearAcompConsumoInput,
  CrearAcompEmbarazoInput,
  ReportarConsumoInput,
  ResultadoAccionAcompInput,
  ResultadoEscritura,
  TipoAcompanamiento,
  VincularReporteInput,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `POST /acompanamientos/embarazo`: sin CREAR_DE_TODOS_MODOS, un abierto del estudiante responde el error de duplicado. */
const crearAcompEmbarazo = (input: CrearAcompEmbarazoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/embarazo`, input, req)

export const useCrearAcompEmbarazo = ({ mutationConfig }: MutationCfg<typeof crearAcompEmbarazoCola> = {}) =>
  usePrevencionMutation(crearAcompEmbarazoCola, mutationConfig)

/** `PUT /acompanamientos/embarazo/:ID`. */
const modificarAcompEmbarazo = ({ id, ...input }: AcompEmbarazoInput & { id: number }, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/embarazo/${id}`, input, req)

export const useModificarAcompEmbarazo = ({ mutationConfig }: MutationCfg<typeof modificarAcompEmbarazoCola> = {}) =>
  usePrevencionMutation(modificarAcompEmbarazoCola, mutationConfig)

/** `POST /acompanamientos/consumo`: mismo aviso de duplicado que embarazo. */
const crearAcompConsumo = (input: CrearAcompConsumoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/consumo`, input, req)

export const useCrearAcompConsumo = ({ mutationConfig }: MutationCfg<typeof crearAcompConsumoCola> = {}) =>
  usePrevencionMutation(crearAcompConsumoCola, mutationConfig)

/** `PUT /acompanamientos/consumo/:ID`. */
const modificarAcompConsumo = ({ id, ...input }: AcompConsumoInput & { id: number }, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/consumo/${id}`, input, req)

export const useModificarAcompConsumo = ({ mutationConfig }: MutationCfg<typeof modificarAcompConsumoCola> = {}) =>
  usePrevencionMutation(modificarAcompConsumoCola, mutationConfig)

/** `POST /acompanamientos/:ID/acciones`: crea (sin ACCION) o edita (con ACCION) una acción o remisión. */
const guardarAccionAcomp = ({ id, ...input }: AccionAcompInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/${id}/acciones`, input, req)

export const useGuardarAccionAcomp = ({ mutationConfig }: MutationCfg<typeof guardarAccionAcompCola> = {}) =>
  usePrevencionMutation(guardarAccionAcompCola, mutationConfig)

/** `POST /acompanamientos/acciones/:ID/resultado`: el Responsable de la acción u orientación. */
const resultadoAccionAcomp = ({ accionId, RESULTADO, SOPORTES }: ResultadoAccionAcompInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/acciones/${accionId}/resultado`, {
    RESULTADO: RESULTADO.trim(),
    SOPORTES,
  }, req)

export const useResultadoAccionAcomp = ({ mutationConfig }: MutationCfg<typeof resultadoAccionAcompCola> = {}) =>
  usePrevencionMutation(resultadoAccionAcompCola, mutationConfig)

/** `POST /acompanamientos/:ID/cerrar`: final, no se reabre. */
const cerrarAcomp = ({ id, RESUMEN }: { id: number; RESUMEN: string }, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/${id}/cerrar`, { RESUMEN: RESUMEN.trim() }, req)

export const useCerrarAcomp = ({ mutationConfig }: MutationCfg<typeof cerrarAcompCola> = {}) =>
  usePrevencionMutation(cerrarAcompCola, mutationConfig)

/** `POST /acompanamientos/:ID/anular`: Supervisor de sede o Administrador, con motivo. */
const anularAcomp = ({ id, MOTIVO }: { id: number; MOTIVO: string }, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/${id}/anular`, { MOTIVO: MOTIVO.trim() }, req)

export const useAnularAcomp = ({ mutationConfig }: MutationCfg<typeof anularAcompCola> = {}) =>
  usePrevencionMutation(anularAcompCola, mutationConfig)

/** `POST /acompanamientos/consumo/reportes/:ID/vincular`: a uno existente o a uno nuevo; el reporte queda Atendido. */
const vincularReporte = ({ id, ...input }: VincularReporteInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/consumo/reportes/${id}/vincular`, input, req)

export const useVincularReporte = ({ mutationConfig }: MutationCfg<typeof vincularReporteCola> = {}) =>
  usePrevencionMutation(vincularReporteCola, mutationConfig)

/** `POST /acompanamientos/consumo/reportes`: el Responsable de enseñanza reporta (G.1.REP.4); queda Pendiente de revisión. */
const reportarConsumo = (input: ReportarConsumoInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_ACOMPANAMIENTOS}/consumo/reportes`, {
    ...input,
    FUENTE: input.FUENTE.trim(),
    DESCRIPCION: input.DESCRIPCION.trim(),
  }, req)

export const useReportarConsumo = ({ mutationConfig }: MutationCfg<typeof reportarConsumoCola> = {}) =>
  usePrevencionMutation(reportarConsumoCola, mutationConfig)

/** `POST /acompanamientos/soporte` (file-service, campo `SOPORTE`): devuelve el pk del TARCHIVO para `SOPORTES`. */
export const subirSoporteAcomp = (file: File) => subirSoportePrevencion(file, `${BASE_ACOMPANAMIENTOS}/soporte`)

const CLAVE_SIUCE = { EMBARAZO: "prevencion-embarazo-siuce", CONSUMO: "prevencion-consumo-siuce" } as const

export interface ExportarSiuceAcompInput {
  tipo: TipoAcompanamiento
  /** Los filtros del listado (sin TIPO) y, para exportar seleccionados, IDS. */
  filters: Omit<AcompanamientosQueryFilters, "TIPO"> & { IDS?: number[] | null }
  columnas: string[]
}

/** Excel de apoyo al SIUCE (reporting-service): mismos filtros del listado bajo `BODY.FILTERS`. */
function exportarSiuceAcomp({ tipo, filters, columnas }: ExportarSiuceAcompInput) {
  return downloadReport(CLAVE_SIUCE[tipo], { format: "excel", columns: columnas, filters, omitirVacio: true })
}

export function useExportarSiuceAcomp({ mutationConfig }: { mutationConfig?: MutationConfig<typeof exportarSiuceAcomp> } = {}) {
  return useMutation({ mutationFn: exportarSiuceAcomp, ...mutationConfig })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const crearAcompEmbarazoCola = encolable({
  kind: "prevencion.crearAcompEmbarazo",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Crear acomp embarazo", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: crearAcompEmbarazo,
})

const modificarAcompEmbarazoCola = encolable({
  kind: "prevencion.modificarAcompEmbarazo",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Modificar acomp embarazo", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: modificarAcompEmbarazo,
})

const crearAcompConsumoCola = encolable({
  kind: "prevencion.crearAcompConsumo",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Crear acomp consumo", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: crearAcompConsumo,
})

const modificarAcompConsumoCola = encolable({
  kind: "prevencion.modificarAcompConsumo",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Modificar acomp consumo", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: modificarAcompConsumo,
})

const guardarAccionAcompCola = encolable({
  kind: "prevencion.guardarAccionAcomp",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Guardar acción acomp", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: guardarAccionAcomp,
})

const resultadoAccionAcompCola = encolable({
  kind: "prevencion.resultadoAccionAcomp",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Resultado acción acomp", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: resultadoAccionAcomp,
})

const cerrarAcompCola = encolable({
  kind: "prevencion.cerrarAcomp",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Cerrar acomp", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: cerrarAcomp,
})

const anularAcompCola = encolable({
  kind: "prevencion.anularAcomp",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Anular acomp", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: anularAcomp,
})

const vincularReporteCola = encolable({
  kind: "prevencion.vincularReporte",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Vincular reporte", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: vincularReporte,
})

const reportarConsumoCola = encolable({
  kind: "prevencion.reportarConsumo",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Reportar consumo", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  // Mis reportes y la pestaña unificada del Observador (remisiones + salud mental + consumo) cambian con el reporte.
  invalidates: () => clavesAfectadas("prevencion"),
  send: reportarConsumo,
})

