import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"

import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type {
  AcordarAlternativaInput,
  CancelarAlternativaInput,
  IniciarAlternativaInput,
  ResultadoEscritura,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `POST /valoraciones/:ID/alternativa/iniciar`: fecha de inicio (hoy o anterior) y evidencia de 10 a 500 caracteres. */
const iniciarAlternativa = ({ id, ...body }: IniciarAlternativaInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/valoraciones/${id}/alternativa/iniciar`, { ...body, EVIDENCIA: body.EVIDENCIA.trim() }, req)

export const useIniciarAlternativa = ({ mutationConfig }: MutationCfg<typeof iniciarAlternativa> = {}) =>
  usePrevencionMutation(iniciarAlternativa, mutationConfig)

/** `POST /valoraciones/:ID/alternativa/cancelar`: motivo de 5 a 200 caracteres. */
const cancelarAlternativa = ({ id, MOTIVO }: CancelarAlternativaInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/valoraciones/${id}/alternativa/cancelar`, { MOTIVO: MOTIVO.trim() }, req)

export const useCancelarAlternativa = ({ mutationConfig }: MutationCfg<typeof cancelarAlternativa> = {}) =>
  usePrevencionMutation(cancelarAlternativa, mutationConfig)

/** `POST /valoraciones/:ID/alternativa`: acordar otra (3 a 200 caracteres) con fecha acordada, que puede ser futura. */
const acordarAlternativa = ({ id, ...body }: AcordarAlternativaInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(
    `${BASE_PREVENCION}/valoraciones/${id}/alternativa`,
    { ...body, ALTERNATIVA_EDUCATIVA: body.ALTERNATIVA_EDUCATIVA.trim() },
    req,
  )

export const useAcordarAlternativa = ({ mutationConfig }: MutationCfg<typeof acordarAlternativa> = {}) =>
  usePrevencionMutation(acordarAlternativa, mutationConfig)
