import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { subirSoporteConvivencia } from "@/features/gestion-estudiantil/convivencia/api/mutations/casos"
import type { CasoDatosInput, EstudianteInput, InvolucradoInput } from "@/features/gestion-estudiantil/convivencia/api/types"
import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type { ResultadoEscritura } from "@/features/gestion-estudiantil/prevencion/api/types"

export interface AbrirCasoInput {
  planId: number
  /** Los mismos datos que `POST /convivencia/casos` (sin estudiantes). */
  datos: CasoDatosInput
  tipoId: number
  /** pk de `ROL_SITUACION` del estudiante del plan. */
  rolId: number
  /** Estudiantes adicionales al del plan (`ESTUDIANTES`); el del plan va por `rolId`. */
  estudiantes: EstudianteInput[]
  involucrados: InvolucradoInput[]
  soporte: File | null
}

/** `POST /planes/:ID/caso-convivencia` (Regla 24): el soporte, si hay, se sube primero y viaja como `FK_ARCHIVO_SOPORTE`. */
async function abrirCaso({ planId, datos, tipoId, rolId, estudiantes, involucrados, soporte }: AbrirCasoInput, req?: AxiosRequestConfig) {
  const archivo = soporte ? await subirSoporteConvivencia(soporte) : datos.FK_ARCHIVO_SOPORTE
  return evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/planes/${planId}/caso-convivencia`, {
    ...datos,
    FK_ARCHIVO_SOPORTE: archivo,
    FK_TLV_TIPO: tipoId,
    FK_TLV_ROL: rolId,
    ESTUDIANTES: estudiantes,
    INVOLUCRADOS: involucrados,
  }, req)
}

export const useAbrirCasoConvivencia = ({ mutationConfig }: MutationCfg<typeof abrirCasoCola> = {}) =>
  usePrevencionMutation(abrirCasoCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const abrirCasoCola = encolable({
  kind: "prevencion.abrirCaso",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Abrir caso", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: abrirCaso,
})
