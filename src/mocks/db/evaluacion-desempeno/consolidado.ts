/**
 * Datos del Consolidado (D.4; contrato §6). Las cantidades no se guardan: el handler las cuenta en las evaluaciones
 * (`evaluaciones.ts`, la entidad central), así cuadran con Ciclos y Evaluaciones. Aquí va lo que las evaluaciones no
 * traen:
 *
 * - La sede de cada evaluado, para «Agrupar por: Sede» (el back la toma de la ficha del funcionario).
 * - Una distribución de niveles más repartida en el ciclo 2025 de IE Central (cerrado, 36 en firme): con los puntajes
 *   generados casi todos quedan Satisfactorio y todas las filas tendrían celdas reservadas. Uno de cada seis docentes
 *   generados queda Sobresaliente y otro No satisfactorio, así ese ciclo (y IE Central con todos los ciclos) muestra
 *   una fila sin reservas. Las personas con nombre del prototipo no cambian (sus «Evaluaciones anteriores» siguen
 *   igual). Como completa con `completarEvaluaciones`, `reiniciarEvaluaciones()` lo restaura.
 */
import { completarEvaluaciones, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { valoracionesDe } from "@/mocks/db/evaluacion-desempeno/valoracion"

/** Sedes de cada establecimiento: la principal y una más (IE Central, la de El Bosque). */
const SEDES: Record<number, [string, string]> = {
  12: ["Sede principal", "Sede El Bosque"],
  13: ["Sede principal", "Sede La Pradera"],
  14: ["Sede principal", "Sede rural San Isidro"],
}

/** Sede del evaluado (una de cada tres personas en la segunda sede). */
export function sedeDe(e: EvaluacionMock): string {
  const [principal, otra] = SEDES[e.establecimientoId] ?? ["Sede principal", "Sede rural"]
  return e.funcionario.id % 3 === 0 ? otra : principal
}

/** Ciclo 2025 de IE Central (`ciclos.ts`). */
const CICLO_IE_CENTRAL_2025 = 2
/** Funcionarios con nombre del prototipo (201 a 208, `evaluaciones.ts`). */
const conNombre = (e: EvaluacionMock) => e.funcionario.id >= 201 && e.funcionario.id <= 208

let k = 0
completarEvaluaciones((e) => {
  if (e.cicloId !== CICLO_IE_CENTRAL_2025 || e.estado !== "EN_FIRME" || conNombre(e)) return
  const puntaje = k % 6 === 0 ? 95 : k % 6 === 1 ? 48 : null
  k++
  if (puntaje == null) return
  for (const v of valoracionesDe(e)) v.competencias.forEach((c, i) => (c.puntaje = puntaje + (i % 3)))
})
