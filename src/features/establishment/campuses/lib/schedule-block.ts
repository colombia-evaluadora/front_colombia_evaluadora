/**
 * Bloqueo «No se puede quitar la jornada» (E.2.ESP.3; Regla 84). El SSO lo manda como un solo mensaje (sso V446,
 * `fn_sed_validar_quitar_jornada`): «No se puede quitar la jornada Tarde de Sede 2 porque tiene: <dependencia>;
 * <dependencia>. Los roles automáticos…». Se separa para mostrar una dependencia por línea en el modal.
 */
export interface ScheduleBlock {
  /** Nombre de la jornada, para el título. */
  schedule: string
  /** Nombre de la sede, en negrita en el modal. */
  campus: string
  /** «No se puede quitar la jornada Tarde de Sede 2 porque tiene:» */
  intro: string
  /** Una línea por dependencia (períodos, grados de continuidad, funcionarios con su rol). */
  items: string[]
  /** La aclaración final sobre los roles automáticos. */
  closing: string
}

const PATRON =
  /^No se puede quitar la jornada (.+?) de (.+?) porque tiene: ([\s\S]+?)\.\s+(Los roles automáticos[\s\S]*)$/

export function parseScheduleBlock(message: string): ScheduleBlock | null {
  const m = PATRON.exec(message.trim())
  if (!m) return null
  const [, schedule, campus, detail, closing] = m
  return {
    schedule,
    campus,
    intro: `No se puede quitar la jornada ${schedule} de ${campus} porque tiene:`,
    items: detail
      .split("; ")
      .map((s) => s.trim())
      .filter(Boolean),
    closing: closing.trim(),
  }
}
