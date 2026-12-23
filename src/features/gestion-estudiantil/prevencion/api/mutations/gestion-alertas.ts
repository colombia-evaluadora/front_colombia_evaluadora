import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_GESTION_ALERTAS } from "@/features/gestion-estudiantil/prevencion/api/query/use-gestion-alertas-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type {
  ContactoGestionInput,
  GuardarGestionInput,
  ResolverGestionInput,
  ResultadoEscritura,
  RutaProteccionInput,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `PUT /gestion-alertas/:ID`: causas (con su estado en paralelo), medidas y fecha prevista; NULL no toca. */
const guardarGestion = ({ id, ...input }: GuardarGestionInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}`, input, req)

export const useGuardarGestion = ({ mutationConfig }: MutationCfg<typeof guardarGestionCola> = {}) =>
  usePrevencionMutation(guardarGestionCola, mutationConfig)

/** `POST /:ID/contactos`. */
const registrarContacto = ({ id, ...input }: ContactoGestionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}/contactos`, input, req)

export const useRegistrarContactoGestion = ({ mutationConfig }: MutationCfg<typeof registrarContactoCola> = {}) =>
  usePrevencionMutation(registrarContactoCola, mutationConfig)

/** `POST /:ID/tomar`: el Supervisor de sede asume una gestión Sin responsable (Regla 44). */
const tomarGestion = ({ id }: { id: number }, req?: AxiosRequestConfig) => evalCol.postRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}/tomar`, {}, req)

export const useTomarGestion = ({ mutationConfig }: MutationCfg<typeof tomarGestionCola> = {}) =>
  usePrevencionMutation(tomarGestionCola, mutationConfig)

/** `POST /:ID/apoyo-orientacion`. */
const apoyoOrientacion = ({ id }: { id: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}/apoyo-orientacion`, {}, req)

export const useApoyoOrientacionGestion = ({ mutationConfig }: MutationCfg<typeof apoyoOrientacionCola> = {}) =>
  usePrevencionMutation(apoyoOrientacionCola, mutationConfig)

/** `POST /:ID/escalar`: a la entidad territorial. */
const escalarGestion = ({ id }: { id: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}/escalar`, {}, req)

export const useEscalarGestion = ({ mutationConfig }: MutationCfg<typeof escalarGestionCola> = {}) =>
  usePrevencionMutation(escalarGestionCola, mutationConfig)

/** `POST /:ID/resolver`: FECHA_VERIFICACION no posterior a hoy. */
const resolverGestion = ({ id, ...input }: ResolverGestionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}/resolver`, input, req)

export const useResolverGestion = ({ mutationConfig }: MutationCfg<typeof resolverGestionCola> = {}) =>
  usePrevencionMutation(resolverGestionCola, mutationConfig)

/** `POST /:ID/ruta-proteccion`: activa la ruta (remisión externa con fecha esperada y recordatorios). */
const activarRuta = ({ id, ...input }: RutaProteccionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_GESTION_ALERTAS}/${id}/ruta-proteccion`, input, req)

export const useActivarRutaProteccion = ({ mutationConfig }: MutationCfg<typeof activarRutaCola> = {}) =>
  usePrevencionMutation(activarRutaCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const guardarGestionCola = encolable({
  kind: "prevencion.guardarGestion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Guardar gestión", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: guardarGestion,
})

const registrarContactoCola = encolable({
  kind: "prevencion.registrarContacto",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Registrar contacto", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: registrarContacto,
})

const tomarGestionCola = encolable({
  kind: "prevencion.tomarGestion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Tomar gestión", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: tomarGestion,
})

const apoyoOrientacionCola = encolable({
  kind: "prevencion.apoyoOrientacion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Apoyo orientación", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: apoyoOrientacion,
})

const escalarGestionCola = encolable({
  kind: "prevencion.escalarGestion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Escalar gestión", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: escalarGestion,
})

const resolverGestionCola = encolable({
  kind: "prevencion.resolverGestion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Resolver gestión", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: resolverGestion,
})

const activarRutaCola = encolable({
  kind: "prevencion.activarRuta",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Activar ruta", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: activarRuta,
})
