import type { ContextoAcademico, InformePortal } from "@/features/portal/academico/api/types"
import { rotuloPeriodo } from "@/features/portal/academico/utils/fechas"

export const tituloInforme = (i: Pick<InformePortal, "tipo">) =>
  i.tipo === "FINAL" ? "Informe final" : "Informe de período"

/** Columna Período: el `nombre` del back («Año 2027» en el final) y, en un período, sus fechas. */
export function periodoInforme(i: InformePortal) {
  if (i.tipo === "FINAL") return i.nombre
  return i.desde && i.hasta ? rotuloPeriodo({ nombre: i.nombre, desde: i.desde, hasta: i.hasta }) : i.nombre
}

/** Qué falta para que el informe esté disponible (Regla 83). */
export function ayudaNoDisponible(i: Pick<InformePortal, "tipo">, formativo: boolean) {
  if (i.tipo === "FINAL") return "Al cierre del año escolar."
  return formativo ? "Cuando se definan las observaciones del período." : "Cuando se guarden las definitivas."
}

/** Argumentos de `downloadReport` para ver o descargar el informe del estudiante (contrato §5). */
export function argumentosInforme(i: InformePortal, contexto: Pick<ContextoAcademico, "grupoId">, matriculaId: number) {
  return {
    key: i.reporte,
    params: i.nivel ? { nivel: i.nivel } : undefined,
    filters: {
      FK_TGRUPO: contexto.grupoId,
      FK_TPERIODO_EVALUACION: i.periodoId,
      FK_TMATRICULAS: [matriculaId],
    },
  }
}
