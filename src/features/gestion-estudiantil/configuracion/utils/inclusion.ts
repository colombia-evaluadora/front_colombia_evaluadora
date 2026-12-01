// Validación de G.10.INC.1 y G.10.INC.2; replica los rangos de V740.3 (el back responde 22023 fuera de rango).
import type { PlazosInclusion } from "@/features/gestion-estudiantil/configuracion/api/inclusion-types"

export type CampoInclusion = keyof PlazosInclusion
export type ValoresInclusion = Record<CampoInclusion, string>
export type ErroresInclusion = Partial<Record<CampoInclusion, string>>

export const CAMPOS_INCLUSION: { campo: CampoInclusion; label: string; min: number; max: number; ayuda: string }[] = [
  {
    campo: "diasAvisoPiar",
    label: "Días hábiles de anticipación del aviso de PIAR próximo a vencer",
    min: 1,
    max: 60,
    ayuda: "Antes del fin del Período Académico.",
  },
  {
    campo: "diasAtencionEscalado",
    label: "Días hábiles para atender un ajuste escalado",
    min: 1,
    max: 30,
    ayuda: "Desde la decisión Escalar del seguimiento.",
  },
  {
    campo: "diasHistoriaSinActualizar",
    label: "Días hábiles sin actualizar la historia escolar",
    min: 10,
    max: 180,
    ayuda: "Con el PIAR Vigente; rige la alerta del establecimiento.",
  },
  {
    campo: "diasConfirmarRecepcion",
    label: "Días hábiles para confirmar la recepción de la historia escolar",
    min: 1,
    max: 30,
    ayuda: "Desde que se crea la matrícula del estudiante trasladado.",
  },
]

export const valoresInclusion = (p: PlazosInclusion): ValoresInclusion => ({
  diasAvisoPiar: String(p.diasAvisoPiar),
  diasAtencionEscalado: String(p.diasAtencionEscalado),
  diasHistoriaSinActualizar: String(p.diasHistoriaSinActualizar),
  diasConfirmarRecepcion: String(p.diasConfirmarRecepcion),
})

export const plazosDeValores = (v: ValoresInclusion): PlazosInclusion => ({
  diasAvisoPiar: Number(v.diasAvisoPiar),
  diasAtencionEscalado: Number(v.diasAtencionEscalado),
  diasHistoriaSinActualizar: Number(v.diasHistoriaSinActualizar),
  diasConfirmarRecepcion: Number(v.diasConfirmarRecepcion),
})

export function validarInclusion(v: ValoresInclusion): ErroresInclusion {
  const e: ErroresInclusion = {}
  for (const { campo, min, max } of CAMPOS_INCLUSION) {
    const vacio = v[campo].trim() === ""
    const n = Number(v[campo])
    if (vacio) e[campo] = "Este campo es obligatorio."
    else if (!Number.isInteger(n) || n < min || n > max) e[campo] = `Debe ser un número entero entre ${min} y ${max}.`
  }
  return e
}
