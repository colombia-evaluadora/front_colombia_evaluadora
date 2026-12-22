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
  AceptacionPresencialInput,
  AnularInput,
  CrearPlanInput,
  MarcarPlanInput,
  ModificarPlanInput,
  RegistrarAvanceInput,
  ResultadoEscritura,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `POST /planes`: `ACCIONES` viaja como JSONB (arreglo de objetos), no como texto. */
const crearPlan = (input: CrearPlanInput, req?: AxiosRequestConfig) => evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/planes`, input, req)

export const useCrearPlan = ({ mutationConfig }: MutationCfg<typeof crearPlanCola> = {}) =>
  usePrevencionMutation(crearPlanCola, mutationConfig)

/** `PUT /planes/:ID`: solo Propuesto o Activo. */
const modificarPlan = ({ id, ...body }: ModificarPlanInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_PREVENCION}/planes/${id}`, body, req)

export const useModificarPlan = ({ mutationConfig }: MutationCfg<typeof modificarPlanCola> = {}) =>
  usePrevencionMutation(modificarPlanCola, mutationConfig)

/** `POST /planes/:ID/aceptacion-presencial`: el soporte (pk de `subirSoportePrevencion`) es obligatorio. */
const aceptarPresencial = ({ id, ...body }: AceptacionPresencialInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/planes/${id}/aceptacion-presencial`, body, req)

export const useAceptarPresencial = ({ mutationConfig }: MutationCfg<typeof aceptarPresencialCola> = {}) =>
  usePrevencionMutation(aceptarPresencialCola, mutationConfig)

/** `POST /planes/:ID/marcar`: Superado o Incumplido (plan En seguimiento). */
const marcarPlan = ({ id, ESTADO }: MarcarPlanInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/planes/${id}/marcar`, { ESTADO }, req)

export const useMarcarPlan = ({ mutationConfig }: MutationCfg<typeof marcarPlanCola> = {}) =>
  usePrevencionMutation(marcarPlanCola, mutationConfig)

/** `POST /planes/:ID/anular`: con motivo. */
const anularPlan = ({ id, MOTIVO }: AnularInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/planes/${id}/anular`, { MOTIVO: MOTIVO.trim() }, req)

export const useAnularPlan = ({ mutationConfig }: MutationCfg<typeof anularPlanCola> = {}) =>
  usePrevencionMutation(anularPlanCola, mutationConfig)

/** `POST /acciones/:ID/avances`: `id` es la pk de la acción. */
const registrarAvance = ({ id, DESCRIPCION, ...body }: RegistrarAvanceInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/acciones/${id}/avances`, {
    ...body,
    DESCRIPCION: DESCRIPCION.trim(),
  }, req)

export const useRegistrarAvance = ({ mutationConfig }: MutationCfg<typeof registrarAvanceCola> = {}) =>
  usePrevencionMutation(registrarAvanceCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const crearPlanCola = encolable({
  kind: "prevencion.crearPlan",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Crear plan", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: crearPlan,
})

const modificarPlanCola = encolable({
  kind: "prevencion.modificarPlan",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Modificar plan", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: modificarPlan,
})

const aceptarPresencialCola = encolable({
  kind: "prevencion.aceptarPresencial",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Aceptar presencial", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: aceptarPresencial,
})

const marcarPlanCola = encolable({
  kind: "prevencion.marcarPlan",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Marcar plan", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: marcarPlan,
})

const anularPlanCola = encolable({
  kind: "prevencion.anularPlan",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Anular plan", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: anularPlan,
})

const registrarAvanceCola = encolable({
  kind: "prevencion.registrarAvance",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Registrar avance", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: registrarAvance,
})
