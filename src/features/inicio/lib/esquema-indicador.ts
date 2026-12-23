import { z } from "zod"

import type { ConfiguracionIndicador } from "@/features/inicio/api/types/inicio"

export const aNumero = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")))
export const aTexto = (n: number | null) => (n == null ? "" : String(n).replace(".", ","))

interface RangosNivel {
  medio: readonly [min: number, max: number]
  alto: readonly [min: number, max: number]
}

const RANGOS_NIVEL: RangosNivel = { medio: [0, 100], alto: [0, 100] }
/** Sus umbrales son los del parámetro de convivencia (Gestión Estudiantil 3.6), con límites propios. */
const RANGOS_NIVEL_POR_INDICADOR: Record<string, RangosNivel> = {
  GE_CONVIVENCIA_TIPO: { medio: [0.1, 99.9], alto: [0.2, 100] },
}

export function esquema(config: Pick<ConfiguracionIndicador, "plazo" | "umbrales">, codigo: string) {
  const rangos = RANGOS_NIVEL_POR_INDICADOR[codigo] ?? RANGOS_NIVEL
  return z
    .object({ plazo: z.string(), medio: z.string(), alto: z.string() })
    .superRefine((v, ctx) => {
      const plazo = config.plazo
      if (plazo?.editable) {
        const n = Number(v.plazo)
        if (v.plazo.trim() === "") ctx.addIssue({ code: "custom", path: ["plazo"], message: `${plazo.rotulo} es obligatorio.` })
        else if (!Number.isInteger(n) || n < plazo.min || n > plazo.max)
          ctx.addIssue({ code: "custom", path: ["plazo"], message: `Debe estar entre ${plazo.min} y ${plazo.max} días hábiles.` })
      }
      if (!config.umbrales) return
      const medio = aNumero(v.medio)
      const alto = aNumero(v.alto)
      if ((medio == null) !== (alto == null)) {
        const path = medio == null ? "medio" : "alto"
        ctx.addIssue({ code: "custom", path: [path], message: "Complete los dos niveles o ninguno." })
        return
      }
      for (const [k, n] of [["medio", medio], ["alto", alto]] as const) {
        const [min, max] = rangos[k]
        if (n != null && (n < min || n > max))
          ctx.addIssue({ code: "custom", path: [k], message: `Debe estar entre ${aTexto(min)} y ${aTexto(max)}.` })
      }
      if (medio != null && alto != null && medio >= alto) {
        ctx.addIssue({ code: "custom", path: ["medio"], message: "Nivel Medio desde debe ser menor que Nivel Alto desde" })
      }
    })
}
