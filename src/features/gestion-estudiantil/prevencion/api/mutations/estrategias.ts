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
  AgregarBeneficiariosInput,
  BeneficiarioAgregado,
  CopiarEstrategiaInput,
  CrearEstrategiaInput,
  FinalizarEstrategiaInput,
  ModificarEstrategiaInput,
  ResultadoEscritura,
  RetirarBeneficiarioInput,
} from "@/features/gestion-estudiantil/prevencion/api/types"

const BASE = `${BASE_PREVENCION}/estrategias`

/** `POST /estrategias`: devuelve el id; 409 «Ya existe la estrategia [Nombre] en esas fechas.» si cruza otra. */
const crearEstrategia = (input: CrearEstrategiaInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(BASE, { ...input, NOMBRE: input.NOMBRE.trim() }, req)

export const useCrearEstrategia = ({ mutationConfig }: MutationCfg<typeof crearEstrategiaCola> = {}) =>
  usePrevencionMutation(crearEstrategiaCola, mutationConfig)

/** `PUT /estrategias/:ID`: el Período Académico no cambia; 400 si está Finalizada. */
const modificarEstrategia = ({ id, ...cuerpo }: ModificarEstrategiaInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE}/${id}`, { ...cuerpo, NOMBRE: cuerpo.NOMBRE.trim() }, req)

export const useModificarEstrategia = ({ mutationConfig }: MutationCfg<typeof modificarEstrategiaCola> = {}) =>
  usePrevencionMutation(modificarEstrategiaCola, mutationConfig)

/** `POST /estrategias/:ID/copiar`: devuelve el id de la nueva. */
const copiarEstrategia = ({ id, ...cuerpo }: CopiarEstrategiaInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE}/${id}/copiar`, cuerpo, req)

export const useCopiarEstrategia = ({ mutationConfig }: MutationCfg<typeof copiarEstrategiaCola> = {}) =>
  usePrevencionMutation(copiarEstrategiaCola, mutationConfig)

/** `POST /estrategias/:ID/beneficiarios`: una fila por beneficiario, con la advertencia de la Regla 43 si aplica. */
const agregarBeneficiarios = ({ id, ...cuerpo }: AgregarBeneficiariosInput, req?: AxiosRequestConfig) =>
  evalCol.postWriteRows<BeneficiarioAgregado>(`${BASE}/${id}/beneficiarios`, cuerpo, req)

export const useAgregarBeneficiarios = ({ mutationConfig }: MutationCfg<typeof agregarBeneficiariosCola> = {}) =>
  usePrevencionMutation(agregarBeneficiariosCola, mutationConfig)

/** `POST /estrategias/beneficiarios/:ID/retirar`: el id es el del beneficiario. */
const retirarBeneficiario = ({ id, ...cuerpo }: RetirarBeneficiarioInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE}/beneficiarios/${id}/retirar`, cuerpo, req)

export const useRetirarBeneficiario = ({ mutationConfig }: MutationCfg<typeof retirarBeneficiarioCola> = {}) =>
  usePrevencionMutation(retirarBeneficiarioCola, mutationConfig)

/** `POST /estrategias/:ID/finalizar`: final; cierra a los beneficiarios abiertos. */
const finalizarEstrategia = ({ id, RESULTADO }: FinalizarEstrategiaInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE}/${id}/finalizar`, { RESULTADO: RESULTADO.trim() }, req)

export const useFinalizarEstrategia = ({ mutationConfig }: MutationCfg<typeof finalizarEstrategiaCola> = {}) =>
  usePrevencionMutation(finalizarEstrategiaCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const crearEstrategiaCola = encolable({
  kind: "prevencion.crearEstrategia",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Crear estrategia", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: crearEstrategia,
})

const modificarEstrategiaCola = encolable({
  kind: "prevencion.modificarEstrategia",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Modificar estrategia", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: modificarEstrategia,
})

const copiarEstrategiaCola = encolable({
  kind: "prevencion.copiarEstrategia",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Copiar estrategia", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: copiarEstrategia,
})

const agregarBeneficiariosCola = encolable({
  kind: "prevencion.agregarBeneficiarios",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Agregar beneficiarios", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: agregarBeneficiarios,
})

const retirarBeneficiarioCola = encolable({
  kind: "prevencion.retirarBeneficiario",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Retirar beneficiario", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: retirarBeneficiario,
})

const finalizarEstrategiaCola = encolable({
  kind: "prevencion.finalizarEstrategia",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Finalizar estrategia", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: finalizarEstrategia,
})
