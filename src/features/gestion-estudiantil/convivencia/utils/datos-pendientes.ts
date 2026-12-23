import { esGrave } from "@/features/gestion-estudiantil/convivencia/api/ui-mappings"
import type { CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"

/**
 * Datos del caso sin los que el backend no deja registrar acciones del protocolo ni cerrar
 * (`fn_convivencia_validar_caso_completo`). Pasa en los casos que se crean solos (p. ej. desde una
 * anotación Tipo II o III).
 */
export function datosPendientesCaso(caso: CasoDetalle): string[] {
  const grave = esGrave(caso.tipo_codigo)
  return [
    !caso.fk_tlv_manifestacion && "la manifestación",
    !caso.fk_tlv_lugar && "el lugar",
    !caso.descripcion?.trim() && "la descripción",
    grave && !caso.tipos_dano?.length && "el tipo de daño",
    grave && !caso.fk_tlv_tipo_agresion && "el tipo de agresión",
    grave && caso.situacion_repetitiva == null && "si la situación es repetitiva",
  ].filter((x): x is string => Boolean(x))
}
