import type { CapacidadesGe } from "@/features/gestion-estudiantil/commons/api/use-capacidades-ge"

/**
 * Banderas por caso (fila del listado y detalle): las decide el backend con la misma regla que los gates
 * (`fn_convivencia_caso_puede_acciones`). En un caso Cerrado solo puede seguir en TRUE `puede_reportar_siuce`.
 */
export interface BanderasCaso {
  puede_modificar: boolean
  puede_corregir_fechas: boolean
  puede_registrar_accion: boolean
  puede_asignar_gestor: boolean
  puede_reasignar: boolean
  puede_cambiar_tipo: boolean
  puede_cerrar: boolean
  puede_anular: boolean
  puede_abrir_proceso: boolean
  /** También el responsable que fijó el Comité, aunque no gestione el caso (Regla 38). */
  puede_registrar_seguimiento: boolean
  /** Tipo II o III no anulado: el código del SIUCE se registra también con el caso Cerrado (3.4). */
  puede_reportar_siuce: boolean
}

export const SIN_BANDERAS: BanderasCaso = {
  puede_modificar: false,
  puede_corregir_fechas: false,
  puede_registrar_accion: false,
  puede_asignar_gestor: false,
  puede_reasignar: false,
  puede_cambiar_tipo: false,
  puede_cerrar: false,
  puede_anular: false,
  puede_abrir_proceso: false,
  puede_registrar_seguimiento: false,
  puede_reportar_siuce: false,
}

/** Banderas de una fila o del detalle; lo que el backend no trae se toma como «no puede». */
export function banderasDe(origen: Partial<BanderasCaso> | null | undefined): BanderasCaso {
  return {
    puede_modificar: origen?.puede_modificar === true,
    puede_corregir_fechas: origen?.puede_corregir_fechas === true,
    puede_registrar_accion: origen?.puede_registrar_accion === true,
    puede_asignar_gestor: origen?.puede_asignar_gestor === true,
    puede_reasignar: origen?.puede_reasignar === true,
    puede_cambiar_tipo: origen?.puede_cambiar_tipo === true,
    puede_cerrar: origen?.puede_cerrar === true,
    puede_anular: origen?.puede_anular === true,
    puede_abrir_proceso: origen?.puede_abrir_proceso === true,
    puede_registrar_seguimiento: origen?.puede_registrar_seguimiento === true,
    puede_reportar_siuce: origen?.puede_reportar_siuce === true,
  }
}

/** Banderas de quien ve un Tipo II/III sin su expediente (Regla 1): solo le queda el seguimiento a su cargo. */
export function banderasRestringidas(origen: Partial<BanderasCaso> | null | undefined): BanderasCaso {
  return { ...SIN_BANDERAS, puede_registrar_seguimiento: origen?.puede_registrar_seguimiento === true }
}

export type AccionUnica = "SEGUIMIENTO" | "REPORTE_SIUCE"

/** La única acción del protocolo que el backend acepta en este caso a este usuario; `null` si no está limitado. */
export function accionUnica(estadoCodigo: string, b: BanderasCaso): AccionUnica | null {
  if (estadoCodigo === "CERRADO") return "REPORTE_SIUCE"
  return !b.puede_registrar_accion && b.puede_registrar_seguimiento ? "SEGUIMIENTO" : null
}

export const puedeRegistrarAlgunaAccion = (b: BanderasCaso) => b.puede_registrar_accion || b.puede_registrar_seguimiento

/** Caso ya cerrado al que le falta el código del SIUCE de algún afectado. */
export const puedeReportarSiuceCerrado = (estadoCodigo: string, b: BanderasCaso, afectadosPendientes: number | null | undefined) =>
  estadoCodigo === "CERRADO" && b.puede_reportar_siuce && (afectadosPendientes ?? 0) > 0

interface PermisoMenu {
  puedeVer: boolean
  puedeCrear: boolean
  puedeEditar: boolean
}

/**
 * Acciones de página de Convivencia: las capacidades las decide el backend (`GET /capacidades`) y se combinan con
 * el permiso del menú. Sin capacidades (cargando o con error) todo queda deshabilitado.
 */
export function accesoConvivencia(cap: Partial<CapacidadesGe> | undefined, permiso: PermisoMenu) {
  return {
    puedeCrear: permiso.puedeCrear && cap?.convivencia_puede_crear_caso === true,
    puedeExportarSiuce: permiso.puedeVer && cap?.convivencia_puede_exportar_siuce === true,
    puedeAbrirProceso: permiso.puedeCrear && cap?.convivencia_puede_abrir_proceso === true,
    puedeVerComite: permiso.puedeVer && cap?.comite_puede_ver === true,
    puedeGestionarComite: permiso.puedeEditar && cap?.comite_puede_gestionar === true,
  }
}
