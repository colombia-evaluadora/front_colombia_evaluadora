import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { CasoAccion, CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"

/** El valor guardado sigue como opción aunque el catálogo ya no lo ofrezca (inactivo). */
export function conGuardado<O extends { value: string; label: string }>(
  opciones: O[],
  id: number | null | undefined,
  nombre: string | null | undefined,
) {
  const lista: { value: string; label: string }[] = opciones
  return id && nombre && opciones.length && !opciones.some((o) => o.value === String(id))
    ? [...lista, { value: String(id), label: nombre }]
    : lista
}

/** Lo mismo para Tipo de daño: los nombres que sobran del catálogo son los de los ids que ya no ofrece. */
export function conDanosGuardados(
  opciones: { value: string; label: string }[],
  ids: number[] | null | undefined,
  nombres: string[] | null | undefined,
) {
  if (!opciones.length) return opciones
  const faltan = (ids ?? []).filter((id) => !opciones.some((o) => o.value === String(id)))
  const sobran = (nombres ?? []).filter((n) => !opciones.some((o) => o.label === n))
  return [...opciones, ...faltan.map((id) => ({ value: String(id), label: faltan.length === 1 && sobran[0] ? sobran[0] : sobran.join(" / ") }))]
}

/** «Sí» / «No», o vacío si no se respondió. */
export const siNoTexto = (b: boolean | null | undefined) => (b == null ? "" : b ? "Sí" : "No")

type CodigoSiuce = CasoAccion["codigos_siuce"][number]

/** Nombre del afectado de un código SIUCE: estudiante por matrícula o funcionario. */
export const nombreAfectado = (caso: CasoDetalle, c: Pick<CodigoSiuce, "fk_matricula" | "fk_funcionario">) =>
  c.fk_matricula
    ? caso.estudiantes?.find((e) => e.fk_matricula === c.fk_matricula)?.nombre
    : caso.otros_involucrados?.find((i) => i.fk_funcionario === c.fk_funcionario)?.nombre

/** «Código X · Nombre (Afectado)» por cada código SIUCE de las acciones de Reporte al SIUCE. */
export function codigosReportados(caso: CasoDetalle, codigoAccion: string) {
  return (caso.acciones ?? [])
    .filter((a) => a.accion_codigo === codigoAccion)
    .flatMap((a) => a.codigos_siuce)
    .map((c) => `Código ${c.codigo} · ${c.afectado_nombre ?? nombreAfectado(caso, c) ?? "Afectado"} (Afectado)`)
}

/** Etiqueta del paso de cierre: en Tipo II/III se hace después de la sesión del Comité. */
export const etiquetaPasoCierre = (grave: boolean) => (grave ? "Paso de cierre · después de la sesión del Comité" : "de cierre")

/**
 * Subtexto de un paso del protocolo: «fecha · detalle del back · descripción de la última acción».
 * La fecha es la del paso (o, sin ella, la de su última acción); las partes vacías se omiten.
 */
export function subtextoPaso(
  p: { fecha_hora?: string | null; detalle?: string | null; registrado: boolean; no_aplica: boolean },
  ultimaAccion?: { fecha_hora: string; descripcion: string },
): string {
  const hecho = p.registrado || p.no_aplica
  const fecha = p.fecha_hora ?? (hecho ? ultimaAccion?.fecha_hora : null)
  return [fecha && formatFecha(fecha), p.detalle, hecho ? ultimaAccion?.descripcion : null].filter(Boolean).join(" · ")
}
