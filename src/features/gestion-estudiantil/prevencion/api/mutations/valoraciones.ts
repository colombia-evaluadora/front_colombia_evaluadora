import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type {
  AnularInput,
  CrearValoracionInput,
  ResultadoEscritura,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `POST /valoraciones`: valorar el riesgo (nivel y análisis son obligatorios). */
const crearValoracion = (input: CrearValoracionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/valoraciones`, { ...input, ANALISIS: input.ANALISIS.trim() }, req)

export const useCrearValoracion = ({ mutationConfig }: MutationCfg<typeof crearValoracionCola> = {}) =>
  usePrevencionMutation(crearValoracionCola, mutationConfig)

/** `POST /valoraciones/:ID/anular`: se anula con motivo, no se elimina. */
const anularValoracion = ({ id, MOTIVO }: AnularInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/valoraciones/${id}/anular`, { MOTIVO: MOTIVO.trim() }, req)

export const useAnularValoracion = ({ mutationConfig }: MutationCfg<typeof anularValoracionCola> = {}) =>
  usePrevencionMutation(anularValoracionCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const crearValoracionCola = encolable({
  kind: "prevencion.crearValoracion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Crear valoración", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: crearValoracion,
})

const anularValoracionCola = encolable({
  kind: "prevencion.anularValoracion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Anular valoración", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: anularValoracion,
})
