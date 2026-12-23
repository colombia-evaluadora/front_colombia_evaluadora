import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { espaciosKeys } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"

/**
 * Documentos · Sesiones · Pizarra del espacio (Comunicaciones 5.6, M.3.HER.4). Solo enlaces a servicios
 * externos: el proveedor de cada tipo lo configura el establecimiento (Establecimiento 2.5) y sin él la
 * herramienta no se ofrece (Regla 57). comms-service: `/comunicaciones/espacios/{id}/externos`.
 */
export type TipoExterno = "DOCUMENTOS" | "SESIONES" | "PIZARRA"
export type EstadoExterno = "ACTIVO" | "PROGRAMADA" | "REPROGRAMADA" | "CANCELADA"
export type MotivoRevision = "CIERRE" | "SALIDA" | "CAMBIO_PROPIETARIO"

export interface ProveedorExterno {
  herramienta: TipoExterno
  proveedor: string
  dominios: string[]
  urlCrear: string | null
}

export interface RecursoExterno {
  id: number
  tipo: TipoExterno
  titulo: string
  proposito: string | null
  enlace: string
  /** null = Todo el espacio. */
  equipoId: number | null
  equipo: string | null
  /** ISO; solo sesiones. */
  inicio: string | null
  fin: string | null
  /** ISO; inicio previo de una sesión reprogramada (W.19.ESP.6). */
  inicioAnterior?: string | null
  estado: EstadoExterno
  estudiantesEditan: boolean
  /** Estudiantes a quienes se avisa al reprogramar o cancelar (solo el docente lo recibe). */
  invitados: number
  /** El tipo sigue con proveedor: sin él no se modifica ni se reprograma (Regla 57). */
  conProveedor: boolean
}

export interface AccesoExterno {
  recursoId: number
  recurso: string
  tipo: TipoExterno
  enlace: string
  motivo: MotivoRevision
  clave: string
  /** Nombre del estudiante que salió. */
  detalle: string | null
  fecha: string | null
  dominio: string | null
  revisado: boolean
}

export interface RecursoExternoForm {
  tipo: TipoExterno
  titulo: string
  proposito?: string
  enlace: string
  equipo: number | null
  inicio?: string
  fin?: string
  estudiantesEditan?: boolean
}

const base = (id: number) => `/comunicaciones/espacios/${id}/externos`

export const externosKeys = {
  todo: (id: number) => [...espaciosKeys.espacio(id), "externos"] as const,
  lista: (id: number) => [...externosKeys.todo(id), "lista"] as const,
  proveedores: (id: number) => [...externosKeys.todo(id), "proveedores"] as const,
  accesos: (id: number) => [...externosKeys.todo(id), "accesos"] as const,
}

export function useExternosQuery(id: number) {
  return useQuery({
    queryKey: externosKeys.lista(id),
    queryFn: () => evalCol.getRows<RecursoExterno>(base(id)),
  })
}

/** Tipos con proveedor configurado; cambia poco (lo edita el administrador del establecimiento). */
export function useProveedoresExternosQuery(id: number) {
  return useQuery({
    queryKey: externosKeys.proveedores(id),
    queryFn: () => evalCol.getRows<ProveedorExterno>(`${base(id)}/proveedores`),
    staleTime: 5 * 60_000,
  })
}

export function useAccesosExternosQuery(id: number, enabled: boolean) {
  return useQuery({
    queryKey: externosKeys.accesos(id),
    queryFn: () => evalCol.getRows<AccesoExterno>(`${base(id)}/accesos-revision`),
    enabled,
  })
}

function cuerpo(f: RecursoExternoForm) {
  return {
    TIPO: f.tipo,
    TITULO: f.titulo,
    PROPOSITO: f.proposito ?? null,
    ENLACE: f.enlace,
    FK_EQUIPO: f.equipo,
    INICIO: f.inicio ?? null,
    FIN: f.fin ?? null,
    ESTUDIANTES_EDITAN: f.estudiantesEditan ?? false,
  }
}

function useMutacionExterna<V>(id: number, fn: (v: V) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: externosKeys.todo(id) }),
  })
}

export function useCrearExterno(id: number) {
  return useMutacionExterna(id, (f: RecursoExternoForm) => evalCol.postWriteRows<RecursoExterno>(base(id), cuerpo(f)))
}

export function useModificarExterno(id: number) {
  return useMutacionExterna(id, ({ recurso, form }: { recurso: number; form: RecursoExternoForm }) =>
    evalCol.patchRow<RecursoExterno>(`${base(id)}/${recurso}`, cuerpo(form)),
  )
}

export function useReprogramarSesion(id: number) {
  return useMutacionExterna(id, ({ recurso, inicio, fin }: { recurso: number; inicio: string; fin: string }) =>
    evalCol.patchRow<RecursoExterno>(`${base(id)}/${recurso}/reprogramar`, { INICIO: inicio, FIN: fin }),
  )
}

export function useCancelarSesion(id: number) {
  return useMutacionExterna(id, (recurso: number) => evalCol.patchRow<RecursoExterno>(`${base(id)}/${recurso}/cancelar`))
}

export function useQuitarExterno(id: number) {
  return useMutacionExterna(id, (recurso: number) => evalCol.patchRow<RecursoExterno>(`${base(id)}/${recurso}/quitar`))
}

export function useMarcarRevisado(id: number) {
  return useMutacionExterna(id, ({ recurso, clave }: { recurso: number; clave: string }) =>
    evalCol.patchRow<AccesoExterno>(`${base(id)}/accesos-revision/revisado`, { FK_RECURSO: recurso, CLAVE: clave }),
  )
}

/** Solo https y de los dominios del proveedor (o sus subdominios), como lo valida comms-service. */
export function errorEnlace(enlace: string, p: ProveedorExterno | undefined): string | undefined {
  const v = enlace.trim()
  if (!v) return "Pegue el enlace del recurso."
  let url: URL
  try {
    url = new URL(v)
  } catch {
    return "El enlace no es válido."
  }
  if (url.protocol !== "https:") return "El enlace debe empezar por https://."
  if (!p) return undefined
  const host = url.hostname.toLowerCase()
  const ok = p.dominios.some((d) => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`))
  return ok ? undefined : `El enlace no es de ${p.proveedor}, el servicio que su establecimiento configuró.`
}
