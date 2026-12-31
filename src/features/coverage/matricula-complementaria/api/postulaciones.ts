import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"
import { invalidarMatriculas } from "@/features/coverage/matricula/api/query-keys"
import { fetchSelectCategory } from "@/features/establishment/academic-period/api/query/fetch-select-category"

import { camelizar, convocatoriaKeys } from "@/features/coverage/matricula-complementaria/api/convocatorias"
import type {
  EstadoConvocatoria,
  OpcionesPostulacion,
  Postulacion,
  PrincipalPostulable,
} from "@/features/coverage/matricula-complementaria/api/types"

// Postulaciones de la matrícula complementaria (Sección 2.16.2). Pendiente en
// el back (docs/matricula/pendientes-back.md, tarea 13).

const BASE = "/cobertura-academica/matricula-complementaria/postulaciones"

const all = ["matricula-complementaria", "postulaciones"] as const
const detalle = (id: number | "none") => [...all, id] as const
export const postulacionKeys = {
  all,
  lista: <P>(params: P) => [...all, "lista", params] as const,
  detalle,
  principales: (q: string) => [...all, "principales", q] as const,
  opciones: (matriculaId: number | null) => [...all, "opciones", matriculaId] as const,
  matricula: (id: number) => [...detalle(id), "matricula"] as const,
  motivosAnulacion: [...all, "motivos-anulacion"] as const,
}

export interface PostulacionesParams {
  search?: string
  convocatoria?: number
  grado?: string
  pageIndex: number
  pageSize: number
}

export async function fetchPostulaciones(p: PostulacionesParams) {
  const rows = await evalCol.postRows<Record<string, unknown> & { total_count: number }>(`${BASE}/query`, {
    SEARCH: p.search || null,
    FK_CONVOCATORIA: p.convocatoria ?? null,
    GRADO: p.grado || null,
    PAGE_INDEX: p.pageIndex,
    PAGE_SIZE: p.pageSize,
  })
  return toPaginated(rows, { pageSize: p.pageSize, map: (r) => camelizar<Postulacion>(r) })
}

export function usePostulacionesQuery(p: PostulacionesParams) {
  return useQuery({
    queryKey: postulacionKeys.lista(p),
    queryFn: () => fetchPostulaciones(p),
    placeholderData: keepPreviousData,
  })
}

export async function fetchPostulacion(id: number) {
  return camelizar<Postulacion>(await evalCol.getRow(`${BASE}/${id}`))
}

export function usePostulacionQuery(id: number | null) {
  return useQuery({
    queryKey: postulacionKeys.detalle(id ?? "none"),
    queryFn: () => fetchPostulacion(id as number),
    enabled: id != null,
  })
}

/** Matrículas principales Cursando del origen, sin complementaria ni postulación vigente. */
export function usePrincipalesPostulablesQuery(q: string) {
  return useQuery({
    queryKey: postulacionKeys.principales(q),
    queryFn: async () =>
      camelizar<PrincipalPostulable[]>(await evalCol.getRows(`${BASE}/principales?Q=${encodeURIComponent(q)}`)),
    placeholderData: keepPreviousData,
  })
}

export function useOpcionesPostulacionQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: postulacionKeys.opciones(matriculaId),
    queryFn: async () =>
      camelizar<OpcionesPostulacion>(await evalCol.getRow(`${BASE}/opciones?FK_MATRICULA=${matriculaId}`)),
    enabled: matriculaId != null,
    staleTime: 0,
  })
}

export function useMotivosAnulacionQuery() {
  return useQuery({
    queryKey: postulacionKeys.motivosAnulacion,
    queryFn: async () =>
      (await fetchSelectCategory("MOTIVO_ANULACION_POSTULACION")).map((r) => ({ id: r.pk_lista_valor, nombre: r.nombre })),
    staleTime: Infinity,
  })
}

function useMutacion<V, R = unknown>(fn: (v: V) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postulacionKeys.all })
      // Cupos, seleccionados y lista de espera de la convocatoria cambian con cada postulación.
      queryClient.invalidateQueries({ queryKey: convocatoriaKeys.all })
    },
  })
}

export const usePostular = () =>
  useMutacion((v: { matriculaId: number; cupoId: number; autorizacion: boolean; listaEspera: boolean }) =>
    evalCol.postRow<{ pk_postulacion: number; numero: string; estado: string }>(BASE, {
      FK_MATRICULA: v.matriculaId,
      FK_CUPO: v.cupoId,
      AUTORIZACION: v.autorizacion ? "S" : "N",
      LISTA_ESPERA: v.listaEspera ? "S" : "N",
    }),
  )

export const useCambiarCupo = () =>
  useMutacion((v: { id: number; cupoId: number; listaEspera: boolean }) =>
    evalCol.putRow<{ estado: string; posicion: number | null }>(`${BASE}/${v.id}/cupo`, {
      FK_CUPO: v.cupoId,
      LISTA_ESPERA: v.listaEspera ? "S" : "N",
    }),
  )

export const useAnularPostulacion = () =>
  useMutacion((v: { id: number; motivoId: number }) =>
    evalCol.put(`${BASE}/${v.id}/anular`, { FK_TLV_MOTIVO_ANULACION: v.motivoId }),
  )

export const useLiberarCupo = () =>
  useMutacion((v: { id: number; motivo: string }) => evalCol.put(`${BASE}/${v.id}/liberar`, { MOTIVO: v.motivo || null }))

/* Agregar matrícula complementaria por adscripción (C.2.POS.5). */

export interface PreviaMatriculaAdscripcion {
  sede: string
  periodo: string
  grado: string
  especialidad: string
  grupos: { id: number; codigo: string; cupo: number; libres: number }[]
}

export function usePreviaMatriculaAdscripcionQuery(id: number) {
  return useQuery({
    queryKey: postulacionKeys.matricula(id),
    queryFn: async () => camelizar<PreviaMatriculaAdscripcion>(await evalCol.getRow(`${BASE}/${id}/matricula/previa`)),
    staleTime: 0,
  })
}

export function useMatricularAdscripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: number; grupoId: number }) =>
      evalCol.postRow<{ pk_matricula: number }>(`${BASE}/${v.id}/matricula`, { FK_TGRUPO: v.grupoId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postulacionKeys.all })
      queryClient.invalidateQueries({ queryKey: convocatoriaKeys.all })
      invalidarMatriculas(queryClient)
    },
  })
}

/* Cambiar de especialidad una matrícula complementaria (Sección 2.16, Regla 80). */

export interface PreviaCambioEspecialidad {
  /** «Sistemas · IE Central · Tarde · Décimo · 10°T1». */
  actual: string
  especialidadActual: string
  /** Por adscripción: el origen que recibe el aviso. */
  origen: string | null
  especialidades: { id: number; nombre: string; grupos: { id: number; codigo: string; cupo: number; libres: number }[] }[]
}

const especialidadUrl = (matriculaId: number) => `/cobertura-academica/matricula/${matriculaId}/complementaria/especialidad`

export function usePreviaCambioEspecialidadQuery(matriculaId: number) {
  return useQuery({
    queryKey: [...postulacionKeys.all, "especialidad", matriculaId],
    queryFn: async () => camelizar<PreviaCambioEspecialidad>(await evalCol.getRow(`${especialidadUrl(matriculaId)}/previa`)),
    staleTime: 0,
  })
}

export function useCambiarEspecialidad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { matriculaId: number; especialidadId: number; grupoId: number }) =>
      evalCol.put(especialidadUrl(v.matriculaId), { FK_ESPECIALIDAD: v.especialidadId, FK_TGRUPO: v.grupoId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postulacionKeys.all })
      invalidarMatriculas(queryClient)
    },
  })
}

/* Reglas de las acciones del menú ⁞ (Sección 2.16.2, Acciones sobre una postulación). */

const antesDe = (iso: string) => new Date().toISOString().slice(0, 10) <= iso
const enPostulacion = (e: EstadoConvocatoria) => e === "EN_POSTULACION"

export function accionesPostulacion(p: Postulacion) {
  const abierta = p.forma === "ABIERTA"
  return {
    // Abierta: desde la publicación de resultados; por el origen, desde que queda Registrado.
    agregarMatricula:
      p.esReceptor && p.estado === "REGISTRADO" && antesDe(p.limiteMatricula) && (!abierta || p.estadoConvocatoria === "PUBLICADA"),
    liberar: p.esReceptor && p.estado === "REGISTRADO" && !abierta && antesDe(p.limiteMatricula),
    cambiarCupo:
      p.esOrigen &&
      (abierta
        ? (p.estado === "INSCRITO" || p.estado === "EN_LISTA_ESPERA") && enPostulacion(p.estadoConvocatoria)
        : // En la fecha de cierre ya no se hacen cambios.
          (p.estado === "REGISTRADO" && enPostulacion(p.estadoConvocatoria)) ||
          (p.listaEspera && p.estado === "EN_LISTA_ESPERA" && enPostulacion(p.estadoConvocatoria))),
    anular: p.esOrigen && ["INSCRITO", "EN_LISTA_ESPERA", "REGISTRADO"].includes(p.estado),
  }
}

/** Por qué una acción de la fila no aplica: el texto del tooltip de la acción deshabilitada. */
export function motivosPostulacion(p: Postulacion) {
  const soloOrigen = "Lo hace el establecimiento de origen."
  const soloReceptor = "Lo hace el establecimiento que recibe."
  const registrada = "Solo con la postulación Registrado y antes de la fecha límite de matrícula."
  return {
    cambiarCupo: p.esOrigen ? "Solo mientras la convocatoria recibe postulaciones." : soloOrigen,
    agregarMatricula: p.esReceptor ? registrada : soloReceptor,
    liberar: !p.esReceptor ? soloReceptor : p.forma === "ABIERTA" ? "Solo en la forma por el establecimiento de origen." : registrada,
    anular: p.esOrigen ? "Solo con la postulación Inscrito, En lista de espera o Registrado." : soloOrigen,
  }
}
