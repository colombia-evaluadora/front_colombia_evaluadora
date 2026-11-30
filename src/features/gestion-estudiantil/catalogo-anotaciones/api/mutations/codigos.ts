import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { AxiosRequestConfig } from "axios"
import { evalCol } from "@/lib/eval-col-client"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { observadorKeys } from "@/features/gestion-estudiantil/observador/api/query-keys"
import type { CodigoInput } from "@/features/gestion-estudiantil/catalogo-anotaciones/api/types"

const BASE = "/gestion-estudiantil/catalogo-anotaciones"

/** Toda escritura invalida también el selector de códigos del Observador. */
function useEscritura<T>(fn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: observadorKeys.all })
      avisarSiEncolado(r)
    },
  })
}

const crearCodigo = encolable({
  kind: "catalogo-anotaciones.crearCodigo",
  entityKey: porId("catalogo-anotaciones"),
  describe: () => ({ titulo: "Crear código de anotación", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [observadorKeys.all],
  send: (input: CodigoInput & { establecimiento: number }, req?: AxiosRequestConfig) =>
    evalCol.postRow(BASE, {
      FK_ESTABLECIMIENTO: input.establecimiento,
      CODIGO: input.codigo,
      DESCRIPCION: input.descripcion,
      FK_TLV_TIPO: input.tipo,
      FK_TLV_SITUACION: input.situacion,
      HABILITADO: input.habilitado,
    }, req),
})

export const useCrearCodigo = () => useEscritura(crearCodigo)

const actualizarCodigo = encolable({
  kind: "catalogo-anotaciones.actualizarCodigo",
  entityKey: porId("catalogo-anotaciones"),
  describe: () => ({ titulo: "Modificar código de anotación", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [observadorKeys.all],
  send: (input: CodigoInput & { id: number }, req?: AxiosRequestConfig) =>
    evalCol.putRow(`${BASE}/${input.id}`, {
      CODIGO: input.codigo,
      DESCRIPCION: input.descripcion,
      FK_TLV_TIPO: input.tipo,
      FK_TLV_SITUACION: input.situacion,
    }, req),
})

export const useActualizarCodigo = () => useEscritura(actualizarCodigo)

const cambiarEstadoCodigo = encolable({
  kind: "catalogo-anotaciones.cambiarEstadoCodigo",
  entityKey: porId("catalogo-anotaciones"),
  describe: () => ({ titulo: "Habilitar o inhabilitar código", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [observadorKeys.all],
  send: (input: { id: number; habilitado: boolean }, req?: AxiosRequestConfig) =>
    evalCol.patchRow(`${BASE}/${input.id}/estado`, { HABILITADO: input.habilitado }, req),
})

export const useCambiarEstadoCodigo = () => useEscritura(cambiarEstadoCodigo)

const eliminarCodigo = encolable({
  kind: "catalogo-anotaciones.eliminarCodigo",
  entityKey: (id: number) => `catalogo-anotaciones:${id}`,
  describe: () => ({ titulo: "Eliminar código de anotación", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [observadorKeys.all],
  send: (id: number, req?: AxiosRequestConfig) =>
    evalCol.patchRow(`${BASE}/${id}/eliminar`, {}, req),
})

export const useEliminarCodigo = () => useEscritura(eliminarCodigo)
