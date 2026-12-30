import type { ActividadFamiliar, Ajuste, Cobertura, Participante, PiarDetalle } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import type { CampoPiar } from "@/features/gestion-estudiantil/inclusion/piar/components/form-dialog-piar"

export type Dialogo =
  | { tipo: "cobertura"; fila: Cobertura }
  | { tipo: "ajuste"; ajuste?: Ajuste }
  | { tipo: "quitarAjuste"; ajuste: Ajuste }
  /** AJU.6: modificar un ajuste de un PIAR Vigente (crea una versión). */
  | { tipo: "versionAjuste"; ajuste: Ajuste }
  | { tipo: "asignar"; ajuste: Ajuste; indice: number }
  | { tipo: "seguimiento"; ajuste: Ajuste }
  | { tipo: "evidencia"; ajuste?: Ajuste }
  | { tipo: "actividad"; actividad?: ActividadFamiliar }
  | { tipo: "resultado"; actividad: ActividadFamiliar }
  | { tipo: "quitarActividad"; actividad: ActividadFamiliar }
  | { tipo: "participante"; fila?: Participante; /** Versión a la que se firma, si no es la actual (historial). */ version?: number; /** Abre con el estado de firma en Firmó. */ firmando?: boolean }
  | { tipo: "red" }
  | { tipo: "informes" }
  | { tipo: "antecedente" }
  | { tipo: "externo" }
  | { tipo: "acta" }
  | { tipo: "bloqueos" }
  | { tipo: "cerrar" }
  | { tipo: "anular" }
  | { tipo: "concluir" }
  | { tipo: "nuevaVersion" }
  | { tipo: "actualizar" }
  /** Sin firmante, registra la entrega a todos los que faltan. */
  | { tipo: "copia"; firmante?: Participante }
  | { tipo: "emitir" }

/** Lo escrito en la ficha y aún sin guardar: activar no debe perderlo. */
export interface PendienteFicha {
  datos: Record<string, unknown> | null
  acta: { fecha_acuerdo: string; compromisos_establecimiento: string; compromisos_familia: string }
}

export interface DialogoProps {
  piar: PiarDetalle
  dialogo: Dialogo
  onClose: () => void
  pendiente?: () => PendienteFicha
}

export const nulo = (v: string | undefined) => v || null
export const texto = (name: string, label: string, max: number, extra: Partial<CampoPiar> = {}): CampoPiar => ({ name, label, kind: "area", max, ...extra })
