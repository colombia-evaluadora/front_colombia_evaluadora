import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"

/** Cada cuánto se vuelve a leer la unidad mientras el backend recalcula los pesos (Regla 28). */
export const INTERVALO_RECALCULO_MS = 3000

/** Intervalo de refresco del detalle: solo mientras la unidad se está recalculando. */
export function intervaloRecalculo(recalculando: boolean | undefined): number | false {
  return recalculando ? INTERVALO_RECALCULO_MS : false
}

/** Aviso de solo lectura (A.2.UNI.ACV.3); el rótulo y la forma de cálculo son dinámicos. */
export function avisoRecalculo(rotulo: string, formaCalculo: string): string {
  return `Se están recalculando los pesos de las ${pluralizarRotulo(rotulo).toLowerCase()} porque la forma de cálculo cambió a ${formaCalculo}. Esta pestaña queda en solo lectura hasta que termine.`
}
