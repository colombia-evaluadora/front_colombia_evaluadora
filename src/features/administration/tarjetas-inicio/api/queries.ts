import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type {
  CatalogosTarjeta,
  EstadoTarjeta,
  Resultado,
  Tarjeta,
  TarjetaConfig,
} from "@/features/administration/tarjetas-inicio/api/types"

/**
 * Contrato propuesto para el back (aún no existe; hoy responde MSW): `{ rows: [{ resultado }] }` como
 * Conservación de datos. 400 validación, 404 inexistente, 409 título repetido.
 */
export const TARJETAS_BASE = "/tarjetas-inicio"

const all = ["tarjetas-inicio"] as const
export const tarjetasKeys = {
  all,
  lista: [...all, "lista"] as const,
  catalogos: [...all, "catalogos"] as const,
  detalle: (id: number | "none") => [...all, "detalle", id] as const,
} as const

async function resultado<T>(url: string, vacio: T) {
  const [row] = await evalCol.getRows<Resultado<T>>(`${TARJETAS_BASE}${url}`)
  return row?.resultado ?? vacio
}

export function useTarjetasQuery() {
  return useQuery({ queryKey: tarjetasKeys.lista, queryFn: () => resultado<Tarjeta[]>("", []) })
}

export function useTarjetaQuery(id: number | null) {
  return useQuery({
    queryKey: tarjetasKeys.detalle(id ?? "none"),
    queryFn: async () => (await evalCol.getRow<Resultado<Tarjeta>>(`${TARJETAS_BASE}/${id}`)).resultado,
    enabled: id != null,
  })
}

/** Indicadores del Anexo B, listados elegibles (Regla 54) y roles con cuántas personas los tienen. */
export function useCatalogosTarjetaQuery() {
  return useQuery({
    queryKey: tarjetasKeys.catalogos,
    queryFn: () => resultado<CatalogosTarjeta>("/catalogos", { indicadores: [], listados: [], roles: [] }),
    staleTime: Infinity,
  })
}

/** Las escrituras invalidan todo el feature: la lista, el detalle y los conteos se alimentan entre sí. */
function useTarjetaMutation<TVars, TData>(
  mutationFn: (vars: TVars) => Promise<TData>,
  mutationConfig?: MutationConfig<(vars: TVars) => Promise<TData>>,
) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    ...rest,
    mutationFn: mutationFn as (vars: TVars) => Promise<Awaited<TData>>,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: tarjetasKeys.all })
      onSuccess?.(...args)
    },
  })
}

/** Body UPPER_SNAKE plano, como los bindings de los endpoints vecinos. */
function toBody(c: TarjetaConfig) {
  return {
    TITULO: c.titulo,
    FICHA: c.ficha,
    BLOQUE: c.bloque,
    QUE_MIDE: c.queMide,
    INDICADOR: c.indicador,
    LISTADO: c.listado,
    AGRUPAR_POR: c.agruparPor,
    FILTROS_FIJOS: c.filtrosFijos,
    GRAFICA: c.grafica,
    MENSAJE: c.mensaje,
    TEXTO_FILA: c.textoFila,
    DETALLE_FILA: c.detalleFila,
    ORDEN_LISTA: c.ordenLista,
    AGRUPAR_COLUMNAS_POR: c.agruparColumnasPor,
    ESCALA_COLOR: c.escalaColor,
    ESTILO_CIFRA: c.estiloCifra,
    ESTILO_TENDENCIA: c.estiloTendencia,
    BARRAS: c.barras,
    MOSTRAR_NIVEL: c.mostrarNivel,
    NIVEL_MEDIO: c.nivelMedio,
    NIVEL_ALTO: c.nivelAlto,
    MOSTRAR_VARIACION: c.mostrarVariacion,
    COMPARAR_CON: c.compararCon,
    MOSTRAR_COMO: c.mostrarComo,
    LECTURA: c.lectura,
    ROTULO_NIVEL: c.rotuloNivel,
    ROLES: c.roles,
  }
}

async function saveTarjeta({ id, config }: { id?: number; config: TarjetaConfig }) {
  const row =
    id == null
      ? await evalCol.postRow<Resultado<Tarjeta>>(TARJETAS_BASE, toBody(config))
      : await evalCol.putRow<Resultado<Tarjeta>>(`${TARJETAS_BASE}/${id}`, toBody(config))
  return row.resultado
}

export function useSaveTarjeta({ mutationConfig }: { mutationConfig?: MutationConfig<typeof saveTarjeta> } = {}) {
  return useTarjetaMutation(saveTarjeta, mutationConfig)
}

async function duplicarTarjeta(id: number) {
  return (await evalCol.postRow<Resultado<Tarjeta>>(`${TARJETAS_BASE}/${id}/duplicar`)).resultado
}

export function useDuplicarTarjeta({ mutationConfig }: { mutationConfig?: MutationConfig<typeof duplicarTarjeta> } = {}) {
  return useTarjetaMutation(duplicarTarjeta, mutationConfig)
}

/** Vale igual para una base (agregar o quitar roles) que para una propia. */
async function asignarRoles({ id, roles }: { id: number; roles: number[] }) {
  return (await evalCol.putRow<Resultado<Tarjeta>>(`${TARJETAS_BASE}/${id}/roles`, { ROLES: roles })).resultado
}

export function useAsignarRoles({ mutationConfig }: { mutationConfig?: MutationConfig<typeof asignarRoles> } = {}) {
  return useTarjetaMutation(asignarRoles, mutationConfig)
}

/** Publicar, Archivar y Desarchivar (Regla 55). */
async function cambiarEstado({ id, estado }: { id: number; estado: EstadoTarjeta }) {
  return (await evalCol.putRow<Resultado<Tarjeta>>(`${TARJETAS_BASE}/${id}/estado`, { ESTADO: estado })).resultado
}

export function useEstadoTarjeta({ mutationConfig }: { mutationConfig?: MutationConfig<typeof cambiarEstado> } = {}) {
  return useTarjetaMutation(cambiarEstado, mutationConfig)
}

/** Solo un borrador que nunca se publicó. */
async function eliminarTarjeta(id: number) {
  await evalCol.put(`${TARJETAS_BASE}/${id}/eliminar`)
}

export function useEliminarTarjeta({ mutationConfig }: { mutationConfig?: MutationConfig<typeof eliminarTarjeta> } = {}) {
  return useTarjetaMutation(eliminarTarjeta, mutationConfig)
}
