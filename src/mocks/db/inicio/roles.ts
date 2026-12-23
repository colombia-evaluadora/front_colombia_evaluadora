import { CLAVE_ROL_MOCK } from "@/features/inicio/lib/rol-mock"
import { ROL_ACU, ROL_ACU_4 } from "@/mocks/db/inicio/tarjetas-acu"
import { ROL_ADM } from "@/mocks/db/inicio/tarjetas-adm"
import { ROL_ADM_EVALUADOR } from "@/mocks/db/inicio/tarjetas-adm-evaluador"
import { ROL_ADM_ESCALAS, ROL_ADM_PRUEBA, ROL_ADM_VACIO } from "@/mocks/db/inicio/tarjetas-adm-variantes"
import { ROL_ATE, ROL_ATE_EVALUADOR, ROL_ATE_SIN_DATOS } from "@/mocks/db/inicio/tarjetas-ate"
import { ROL_EST, ROL_EST_MEDIA } from "@/mocks/db/inicio/tarjetas-est"
import { ROL_GES, ROL_GES_SIN_TARJETAS } from "@/mocks/db/inicio/tarjetas-ges"
import { ROL_ORI, ROL_ORI_EVALUADO } from "@/mocks/db/inicio/tarjetas-ori"
import { ROL_RES, ROL_RES_EVALUADO, ROL_RES_REFERENTES } from "@/mocks/db/inicio/tarjetas-res"
import { ROL_RGR, ROL_RGR_EVALUADO } from "@/mocks/db/inicio/tarjetas-rgr"
import { ROL_SSE, ROL_SSE_APOYO, ROL_SSE_COORDINADOR } from "@/mocks/db/inicio/tarjetas-sse"
import { ROL_STE, ROL_STE_SIN_DATOS } from "@/mocks/db/inicio/tarjetas-ste"
import { ROL_SUP } from "@/mocks/db/inicio/tarjetas-sup"
import { ROL_TSO } from "@/mocks/db/inicio/tarjetas-tso"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

/**
 * Inicios de rol disponibles en los mocks, en el orden del prototipo (H.1.SUP … H.1.TSO). El selector «Ver como»
 * (solo con mocks) guarda la clave elegida en `localStorage` (`inicio-mock-rol`); sin elegir, el del
 * Administrador del establecimiento.
 */
export const ROLES_INICIO_MOCK: RolInicioMock[] = [
  ROL_SUP,
  ROL_ATE,
  ROL_ATE_EVALUADOR,
  ROL_ATE_SIN_DATOS,
  ROL_STE,
  ROL_STE_SIN_DATOS,
  ROL_ADM,
  ROL_ADM_ESCALAS,
  ROL_ADM_VACIO,
  ROL_ADM_EVALUADOR,
  ROL_ADM_PRUEBA,
  ROL_GES,
  ROL_GES_SIN_TARJETAS,
  ROL_SSE,
  ROL_SSE_APOYO,
  ROL_SSE_COORDINADOR,
  ROL_RES,
  ROL_RES_EVALUADO,
  ROL_RES_REFERENTES,
  ROL_RGR,
  ROL_RGR_EVALUADO,
  ROL_ORI,
  ROL_ORI_EVALUADO,
  ROL_TSO,
  ROL_ACU,
  ROL_ACU_4,
  ROL_EST,
  ROL_EST_MEDIA,
]

export { CLAVE_ROL_MOCK }

/** Rol elegido para las pruebas (en node no hay `localStorage`). */
let rolForzado: string | null = null
export function forzarRolMock(clave: string | null) {
  rolForzado = clave
}

export function rolActivo(): RolInicioMock {
  let clave = rolForzado
  if (clave == null) {
    try {
      clave = globalThis.localStorage?.getItem(CLAVE_ROL_MOCK) ?? null
    } catch {
      clave = null
    }
  }
  return ROLES_INICIO_MOCK.find((r) => r.clave === clave) ?? ROL_ADM
}
