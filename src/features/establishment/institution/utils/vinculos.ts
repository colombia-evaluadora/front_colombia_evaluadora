import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"
import type { AntecedenteMatricula } from "@/features/establishment/institution/api/types/vinculo"

/** Pendiente (amarillo), Verificado (verde) y Rechazado (rojo), como en el prototipo (E.1.VIN.1). */
export const ESTADO_VINCULO_UI: Record<
  EstadoVinculo,
  { label: string; color: "warning" | "success" | "destructive" }
> = {
  PENDIENTE: { label: "Pendiente", color: "warning" },
  VERIFICADO: { label: "Verificado", color: "success" },
  RECHAZADO: { label: "Rechazado", color: "destructive" },
}

/** Los mismos límites que valida el backend (sso V572). */
export const CONDICION_MIN = 10
export const CONDICION_MAX = 500
export const ALCANCE_MIN = 3
export const ALCANCE_MAX = 250
export const MOTIVO_MAX = 500
export const SOPORTES_MAX = 5
export const SOPORTES_ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png"

export const AYUDA_CONDICION =
  "Para exalumnos, indique si es egreso, graduación o estudios cursados, según lo exija la convocatoria."
export const AYUDA_ALCANCE =
  "Qué procesos o convocatorias cubre: verificar uno no habilita los siguientes."
export const AYUDA_SOPORTES =
  "PDF, DOC, DOCX, JPG o PNG; hasta 5 de 10 MB cada uno. Son reservados: no se publican."

/** `yyyy-MM-ddTHH:mm[:ss]` → `dd/MM/yyyy HH:mm`; vacío → «—». */
export function fechaHoraVinculo(value: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(value ?? "")
  if (!m) return "—"
  return m[4] ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : `${m[3]}/${m[2]}/${m[1]}`
}

/** «CC 1.098.456.321»: el número con puntos de miles cuando es solo dígitos. */
export function documentoVinculo(
  tipo: string | null | undefined,
  numero: string | null | undefined,
): string {
  if (!numero) return ""
  const conPuntos = /^\d+$/.test(numero) ? numero.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : numero
  return tipo ? `${tipo} ${conPuntos}` : conPuntos
}

/** «2 matrículas; la última en Once (2019)». */
export function antecedenteTexto(a: AntecedenteMatricula | null | undefined): string {
  if (!a) return "Sin matrícula histórica en el establecimiento"
  const ultima = [a.ultimoGrado, a.ultimoAnio ? `(${a.ultimoAnio})` : null]
    .filter(Boolean)
    .join(" ")
  const cuantas = `${a.matriculas} ${a.matriculas === 1 ? "matrícula" : "matrículas"}`
  return ultima ? `${cuantas}; la última en ${ultima}` : cuantas
}

/**
 * Verificar exige al menos un soporte, salvo al exalumno con matrícula histórica en el establecimiento
 * (informe, 2.4). El backend lo vuelve a exigir (fn_vinculo_validar_verificable).
 */
export function exigeSoporteParaVerificar(
  tipoValor: string | undefined,
  antecedente: AntecedenteMatricula | null | undefined,
) {
  return !(tipoValor === "EXALUMNO" && antecedente)
}
