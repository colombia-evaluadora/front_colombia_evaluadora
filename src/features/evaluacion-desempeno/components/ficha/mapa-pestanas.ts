import type { ComponentType } from "react"

import type { PestanaFichaUrl } from "@/features/evaluacion-desempeno/api/schema"
import type { FichaEvaluacion, PestanaFicha } from "@/features/evaluacion-desempeno/api/types"
import { CompromisosTab } from "@/features/evaluacion-desempeno/components/ficha/compromisos-tab"
import { EvidenciasTab } from "@/features/evaluacion-desempeno/components/ficha/evidencias-tab"
import { NotificacionTab } from "@/features/evaluacion-desempeno/components/ficha/notificacion-tab"
import { AnterioresTab } from "@/features/evaluacion-desempeno/components/ficha/anteriores-tab"
import { PlanTab } from "@/features/evaluacion-desempeno/components/ficha/plan-tab"
import { ResumenTab } from "@/features/evaluacion-desempeno/components/ficha/resumen-tab"
import { SeguimientosTab } from "@/features/evaluacion-desempeno/components/ficha/seguimientos-tab"
import { ValoracionPreliminarTab } from "@/features/evaluacion-desempeno/components/ficha/valoracion-preliminar-tab"
import { ValoracionTab } from "@/features/evaluacion-desempeno/components/ficha/valoracion-tab"

/**
 * Lo que recibe cada pestaña: la ficha con la FUNCIÓN de quien consulta (evaluador, apoyo, superior o evaluado) y sus
 * banderas `puede`. Con eso cada pestaña muestra o deshabilita sus acciones; la misma pieza sirve a Evaluaciones
 * (D.2) y a Mi evaluación (D.6, fase 4), que llega con `funcion: "EVALUADO"`.
 */
export interface PestanaFichaProps {
  ficha: FichaEvaluacion
}

interface DefinicionPestana {
  /** Valor de `?pestana=` en la URL. */
  url: PestanaFichaUrl
  etiqueta: string
  Componente: ComponentType<PestanaFichaProps>
}

/**
 * Mapa pestaña → componente de la ficha (contrato §4.2). El back decide QUÉ pestañas recibe cada persona (`pestanas`
 * de `GET /evaluaciones/:id`, regla en `lib/ficha.ts`); este mapa dice CÓMO se dibuja cada una y en qué orden.
 * Evaluaciones anteriores (D.6.MIE.11) solo la recibe el evaluado.
 */
export const PESTANAS_FICHA: Record<PestanaFicha, DefinicionPestana> = {
  RESUMEN: { url: "resumen", etiqueta: "Resumen", Componente: ResumenTab },
  COMPROMISOS: { url: "compromisos", etiqueta: "Compromisos", Componente: CompromisosTab },
  EVIDENCIAS: { url: "evidencias", etiqueta: "Evidencias", Componente: EvidenciasTab },
  SEGUIMIENTOS: { url: "seguimientos", etiqueta: "Seguimientos", Componente: SeguimientosTab },
  VALORACION_PRELIMINAR: { url: "valoracion-preliminar", etiqueta: "Valoración preliminar", Componente: ValoracionPreliminarTab },
  VALORACION: { url: "valoracion", etiqueta: "Valoración", Componente: ValoracionTab },
  NOTIFICACION: { url: "notificacion", etiqueta: "Notificación y recursos", Componente: NotificacionTab },
  PLAN: { url: "plan", etiqueta: "Plan de desarrollo", Componente: PlanTab },
  ANTERIORES: { url: "anteriores", etiqueta: "Evaluaciones anteriores", Componente: AnterioresTab },
}

/** La pestaña de la URL, si la persona la recibe; si no, el Resumen. */
export function pestanaDeUrl(url: PestanaFichaUrl | undefined, disponibles: PestanaFicha[]): PestanaFicha {
  const codigo = (Object.keys(PESTANAS_FICHA) as PestanaFicha[]).find((p) => PESTANAS_FICHA[p].url === url)
  return codigo && disponibles.includes(codigo) ? codigo : "RESUMEN"
}
