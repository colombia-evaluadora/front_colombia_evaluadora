import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { AxiosRequestConfig } from "axios"
import { evalCol } from "@/lib/eval-col-client"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { convivenciaKeys, procesosKeys } from "@/features/gestion-estudiantil/convivencia/api/query-keys"
import { configuracionKeys } from "@/features/gestion-estudiantil/configuracion/api/query-keys"
import { BASE_PROCESO } from "@/features/gestion-estudiantil/configuracion/api/query/use-proceso-query"
import type { ClasificacionInput, SancionInput } from "@/features/gestion-estudiantil/configuracion/api/types"

/** Toda escritura refresca los catálogos y las opciones que usan los procesos de Convivencia. */
function useEscritura<T>(fn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    onSuccess: (r) => {
      avisarSiEncolado(r)
      queryClient.invalidateQueries({ queryKey: configuracionKeys.proceso })
      queryClient.invalidateQueries({ queryKey: convivenciaKeys.all })
      queryClient.invalidateQueries({ queryKey: procesosKeys.all })
    },
  })
}

export type Catalogo = "clasificaciones" | "sanciones"

const guardarPlazos = encolable({
  kind: "configuracion.guardarPlazos",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Guardar plazos", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: { establecimiento: number; descargos: number; recursos: number }, req?: AxiosRequestConfig) =>
    evalCol.putRow(`${BASE_PROCESO}/plazos`, {
      FK_ESTABLECIMIENTO: i.establecimiento,
      DIAS_DESCARGOS: i.descargos,
      DIAS_RECURSOS: i.recursos,
    }, req),
})

export const useGuardarPlazos = () => useEscritura(guardarPlazos)

const cuerpoClasificacion = (i: ClasificacionInput) => ({ NOMBRE: i.nombre, DESCRIPCION: i.descripcion })
const cuerpoSancion = (i: SancionInput) => ({
  NOMBRE: i.nombre,
  DESCRIPCION: i.descripcion,
  FK_INSTANCIA: i.instancia,
  TIENE_DURACION: i.tieneDuracion,
  FK_EFECTO: i.efecto,
})

const crearClasificacion = encolable({
  kind: "configuracion.crearClasificacion",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Crear clasificación", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: ClasificacionInput & { establecimiento: number }, req?: AxiosRequestConfig) =>
    evalCol.postRow(`${BASE_PROCESO}/clasificaciones`, {
      ...cuerpoClasificacion(i),
      FK_ESTABLECIMIENTO: i.establecimiento,
      HABILITADO: i.habilitado,
    }, req),
})

export const useCrearClasificacion = () => useEscritura(crearClasificacion)

const actualizarClasificacion = encolable({
  kind: "configuracion.actualizarClasificacion",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Actualizar clasificación", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: ClasificacionInput & { id: number }, req?: AxiosRequestConfig) =>
    evalCol.putRow(`${BASE_PROCESO}/clasificaciones/${i.id}`, cuerpoClasificacion(i), req),
})

export const useActualizarClasificacion = () => useEscritura(actualizarClasificacion)

const crearSancion = encolable({
  kind: "configuracion.crearSancion",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Crear sanción", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: SancionInput & { establecimiento: number }, req?: AxiosRequestConfig) =>
    evalCol.postRow(`${BASE_PROCESO}/sanciones`, { ...cuerpoSancion(i), FK_ESTABLECIMIENTO: i.establecimiento, HABILITADO: i.habilitado }, req),
})

export const useCrearSancion = () => useEscritura(crearSancion)

const actualizarSancion = encolable({
  kind: "configuracion.actualizarSancion",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Actualizar sanción", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: SancionInput & { id: number }, req?: AxiosRequestConfig) =>
    evalCol.putRow(`${BASE_PROCESO}/sanciones/${i.id}`, cuerpoSancion(i), req),
})

export const useActualizarSancion = () => useEscritura(actualizarSancion)

/** `PATCH .../:ID/estado` de cualquiera de los dos catálogos. */
const cambiarEstadoProceso = encolable({
  kind: "configuracion.cambiarEstadoProceso",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Cambiar estado proceso", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: { catalogo: Catalogo; id: number; habilitado: boolean }, req?: AxiosRequestConfig) =>
    evalCol.patchRow(`${BASE_PROCESO}/${i.catalogo}/${i.id}/estado`, { HABILITADO: i.habilitado }, req),
})

export const useCambiarEstadoProceso = () => useEscritura(cambiarEstadoProceso)

/** `PATCH .../:ID/eliminar`: el backend bloquea lo que ya se usó (Regla 4). */
const eliminarProceso = encolable({
  kind: "configuracion.eliminarProceso",
  entityKey: porId("configuracion-proceso"),
  describe: () => ({ titulo: "Eliminar proceso", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.proceso, convivenciaKeys.all, procesosKeys.all],
  send: (i: { catalogo: Catalogo; id: number }, req?: AxiosRequestConfig) =>
    evalCol.patchRow(`${BASE_PROCESO}/${i.catalogo}/${i.id}/eliminar`, {}, req),
})

export const useEliminarProceso = () => useEscritura(eliminarProceso)
