import type { AxiosRequestConfig } from "axios"
import { altaNueva, encolable } from "@/lib/offline/outbox/encolable"
import Axios from "axios"
import type { AxiosResponse } from "axios"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { env } from "@/config/env"
import { authRequestInterceptor } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { MULTIPART_TIMEOUT_MS, postMultipart, toMultipart } from "@/lib/files"
import { api } from "@/lib/api-client"

/**
 * Procesos de postulación y elección (M.4). API en comms-service, sin mocks: es solo backend real,
 * como `academic-period`. La votación no tiene urna aquí: al abrir se crea una elección del chat con
 * el padrón como censo, así que votar sigue siendo el panel de elección de `/app/comunicaciones/chat`.
 */
const BASE = "/comunicaciones/procesos"

export type Etapa = "PREPARACION" | "POSTULACIONES" | "DECISION" | "RESULTADOS" | "RECLAMACIONES" | "FORMALIZACION" | "CERRADA"
export type Condicion = "NORMAL" | "SUSPENDIDA" | "ANULADA"
export type Metodo = "VOTACION" | "SELECCION_MOTIVADA" | "VALORACION_COMITE"

/** Nombre corto del método (tablas y paneles); el formulario de la elección usa uno más largo. */
export const METODO_LABEL: Record<Metodo, string> = {
  VOTACION: "Votación",
  SELECCION_MOTIVADA: "Selección motivada por responsable",
  VALORACION_COMITE: "Valoración por comité",
}

/**
 * Valoración por comité (Informe 9.2): peso en %; para publicar los pesos deben sumar 100 (Regla 36).
 * M.4.COM.1 agrega el descriptor (qué mide) y el puntaje máximo de la escala; null en criterios anteriores.
 */
export interface CriterioValoracion {
  nombre: string
  descriptor?: string | null
  puntajeMaximo?: number | null
  peso: number
}
export type Funcion = "ADMINISTRADOR" | "REVISOR" | "ESCRUTINIO" | "SELECTOR" | "RECLAMACIONES" | "FORMALIZACION"
export type EstadoPostulacion = "BORRADOR" | "PENDIENTE" | "PRESENTADA" | "SUBSANACION" | "HABILITADA" | "NO_HABILITADA" | "RETIRADA"

export interface ProcesoFila {
  id: number
  nombre: string
  elecciones: number
  etapa: Etapa
  estado: "BORRADOR" | "ABIERTO" | "CERRADO"
  publicado: boolean
  gestiona: boolean
  /** Alguna elección está Suspendida: habilita Reanudar en el menú ⁞. */
  suspendida?: boolean
}

export interface EleccionProceso {
  id: number
  nombre: string
  titulares: number
  suplentes: number
  ejercicioDesde: string | null
  ejercicioHasta: string | null
  metodo: Metodo
  poblacionPostula: string[]
  poblacionVota: string[]
  cursos: string[]
  requisitos: string[]
  autopostulacion: boolean
  porTerceros: boolean
  umbralPct: number | null
  participacionMinimaPct: number | null
  mecanismoEmpate: string
  jornada: number | null
  postulacionDesde: string | null
  postulacionHasta: string | null
  votacionInicio: string | null
  votacionCierre: string | null
  reclamacionDias: number | null
  reclamacionHasta: string | null
  etapa: Etapa
  condicion: Condicion
  listaPublicadaEn: string | null
  canal: number | null
  eleccionAnterior: number | null
  /** Personas del padrón que ya votaron; nunca por quién (Regla 5). */
  votosRecibidos: number
  /** Solo en valoración por comité; vacío en los demás métodos. */
  criteriosValoracion?: CriterioValoracion[]
  /** M.4.COM.1: evaluadores autorizados (personas con la función Evaluador o selector). */
  evaluadores?: { id: number; nombre: string }[]
  /** M.4.COM.1 (Regla 49): primer puntaje guardado; desde ahí criterios, pesos y evaluadores no cambian. */
  valoracionCongeladaEn?: string | null
  /** M.4.PUE.1: canales de votación (al menos uno); solo se cambian en Preparación. */
  canalEnLinea?: boolean
  canalEnPuesto?: boolean
}

/** Fila de la pantalla de valoración: `evaluador` es el titular (distinto de quien valora cuando lo sustituye). */
export interface FilaValoracion {
  postulacion: number
  candidato: string
  evaluador: number
  evaluadorNombre: string | null
  /** Quien consulta la valora en lugar del evaluador titular (sustituto asignado). */
  sustitucion: boolean
  /** Regla 7: el evaluador es el candidato; su fila no se puntúa. */
  impedimento: boolean
  puntajes: number[] | null
  total: number | null
}

export interface EvaluadorValoracion {
  id: number
  nombre: string
  completa: boolean
  impedimento: boolean
  sustituto: { id: number; nombre: string } | null
}

/**
 * M.4.COM.1: valoración de una elección. `filas` y `fundamento` son de quien consulta; `evaluadores` y
 * `resultados` solo para el administrador y los selectores, y `resultados` solo cuando todos completaron.
 */
export interface Valoracion {
  eleccion: number
  nombre: string
  etapa: Etapa
  criterios: CriterioValoracion[]
  congeladaEn: string | null
  evaluador: boolean
  fundamento: string | null
  filas: FilaValoracion[]
  evaluadores: EvaluadorValoracion[]
  completas: number
  requeridas: number
  resultados: { postulacion: number; candidato: string; total: number }[]
}

export interface VerificacionEleccion {
  id: number
  nombre: string
  metodo: string
  completas: boolean
  compatibles: boolean
  responsables: boolean
  falta: string | null
}

export interface Proceso {
  id: number
  nombre: string
  objeto: string
  reglamento: string
  version: number
  publicadoEn: string | null
  misFunciones: Funcion[]
  puedeAnular: boolean
  funciones: { usuario: number; nombre: string; funcion: Funcion }[]
  elecciones: EleccionProceso[]
  /** M.4.LIS.2: comprobación por elección antes de publicar (vacía si ya está publicada o no la administra). */
  verificacion?: VerificacionEleccion[]
  /** Solo en la respuesta de publicar (M.4.LIS.2b): a cuántas personas se avisó. */
  avisados?: number | null
  /** M.4.PRO.1: establecimiento organizador (se elige al crear entre los que administra; luego no cambia). */
  establecimiento?: number
  establecimientoNombre?: string | null
  /** Reglamento como archivo de file-service; null en procesos creados antes (reglamento en texto). */
  reglamentoArchivo?: ArchivoProceso | null
  soportes?: ArchivoProceso[]
  cronograma?: Cronograma | null
}

export interface ArchivoProceso {
  id: number
  nombre: string | null
}

/** Etapas del cronograma de la convocatoria (Guía 9.2), en orden. */
export const ETAPAS_CRONOGRAMA = [
  "convocatoria",
  "postulacion",
  "subsanacion",
  "revision",
  "decision",
  "publicacion",
  "reclamacion",
  "cierre",
] as const
export type EtapaCronograma = (typeof ETAPAS_CRONOGRAMA)[number]
export type Cronograma = Record<EtapaCronograma, string | null>

export const ETAPA_CRONOGRAMA_LABEL: Record<EtapaCronograma, string> = {
  convocatoria: "Convocatoria",
  postulacion: "Postulación",
  subsanacion: "Subsanación",
  revision: "Revisión",
  decision: "Decisión",
  publicacion: "Publicación",
  reclamacion: "Reclamación",
  cierre: "Cierre",
}

export interface Postulacion {
  id: number
  eleccion: number
  usuario: number
  nombre: string
  propuestoPor: string | null
  estado: EstadoPostulacion
  propuesta: string
  foto: string | null
  presentadaEn: string | null
  subsanarHasta: string | null
  motivo: string | null
  documentos: { id: number; archivo: number; tipo: string; nombre: string; peso: number }[]
  requisitos: { requisito: string; resultado: string; observacion: string }[]
}

export interface MiProceso {
  eleccion: number
  proceso: number
  procesoNombre: string
  nombre: string
  etapa: Etapa
  condicion: Condicion
  postulacionHasta: string | null
  postulacion: number | null
  postulacionEstado: EstadoPostulacion | null
  subsanarHasta: string | null
  propuestoPor: string | null
  puedePostular: boolean
  puedeProponer: boolean
  enPadron: boolean
  canal: number | null
  votacionCierre: string | null
  /** Legitimado y dentro del plazo de reclamación sobre los resultados provisionales. */
  puedeReclamar: boolean
  /** M.4.REC.3: fin del plazo de reclamación (ISO); ausente en respuestas anteriores. */
  reclamacionHasta?: string | null
  /** Curso del usuario («9 A»), solo estudiantes. */
  curso?: string | null
  /** VOTACION | VALORACION_COMITE… (M.4.VOT.3: modalidad). */
  metodo?: string | null
  /** M.4.VOT.3: si ya votó; null si no está en el padrón o la votación no se abrió. Nunca la opción. */
  yaVoto?: boolean | null
  /** Cierre efectivo de la urna (ISO, hora del servidor); null mientras siga abierta. */
  cerradaEn?: string | null
  /** La elección ya recibió votos (M.4.POS.6a); ausente en servidores anteriores. */
  hayVotos?: boolean
}

/** M.4.VOT.2: participación agregada (Regla 5): nunca conteos por candidato. */
export interface ParticipacionEleccion {
  eleccion: number
  nombre: string
  etapa: Etapa
  condicion: Condicion
  habilitados: number
  participaron: number
  enLinea: number
  /** Participaciones registradas en un puesto de votación (M.4.PUE.8). null en servidores anteriores. */
  enPuesto: number | null
  grados: { grado: string; habilitados: number; participaron: number }[]
}

/** M.4.REC.2: una reclamación presentada por el usuario, con la elección y el proceso. */
export interface MiReclamacion {
  id: number
  eleccion: number
  eleccionNombre: string
  procesoNombre: string
  motivo: string
  estado: Reclamacion["estado"]
  respuesta: string | null
  efecto: EfectoReclamacion | null
  creadoEn: string
  resueltaEn: string | null
  responsable: string | null
  soportes: NonNullable<Reclamacion["soportes"]>
}

export interface Padron {
  id: number
  regla: string
  corte: string
  aprobadoEn: string | null
  personas: PersonaPadron[]
}

/**
 * Una fila por persona (Regla 1). `motivo` no nulo = excepción (inclusión o exclusión); en ese caso
 * `responsable`, `fecha` y `soporte` (pk_tarchivo) salen del evento que la registró (M.4.PAD.1).
 */
export interface PersonaPadron {
  usuario: number
  nombre: string
  /** Grado + grupo de la matrícula vigente (solo estudiantes); lo calcula comms-service en vivo. */
  curso?: string | null
  /** Número de documento, para buscar y distinguir homónimos. */
  documento?: string | null
  vinculo: string
  condicion: string
  motivo: string | null
  responsable?: string | null
  fecha?: string | null
  soporte?: number | null
}

export interface ActaContenido {
  habilitados?: number
  votos?: number
  abstencion?: number
  blancos?: number
  participacionPct?: number
  candidaturas?: { nombre: string; votos: number }[]
  elegidos?: { postulacion: number; nombre: string; condicion: string }[]
  incidencias?: string[]
  motivacion?: string
}

export interface Acta {
  id: number
  version: number
  tipo: "RESULTADOS" | "DEFINITIVA"
  creadoEn: string
  contenido: ActaContenido
}

export interface Reclamacion {
  id: number
  reclamante: string
  motivo: string
  estado: "EN_TRAMITE" | "ACEPTADA" | "ACEPTADA_PARCIAL" | "RECHAZADA"
  respuesta: string | null
  afectaResultado: boolean
  /** M.4.REC.4: efecto de la decisión; null en trámite o en reclamaciones resueltas antes. */
  efecto?: EfectoReclamacion | null
  /** RECLAMACION = adjuntos del reclamante; DECISION = soportes de quien resolvió. */
  soportes?: { id: number; nombre: string | null; tipo: "RECLAMACION" | "DECISION" }[]
  /** Versión que tendría el acta si la decisión corrige el cómputo. */
  actaSiguiente?: number | null
  creadoEn: string
  /** Quien la resolvió o, en trámite, el Responsable de reclamaciones del proceso. */
  responsable?: string | null
  /** Quien consulta puede resolverla (Responsable de reclamaciones o sustituto asignado, sin impedimento). */
  puedeResolver?: boolean
  /** Administrador del proceso, reclamación en trámite y sin impedimento (Regla 7). */
  puedeAsignarSustituto?: boolean
}

export type EfectoReclamacion = "SIN_EFECTO" | "CORRECCION_COMPUTO" | "REPETIR_VOTACION" | "ANULAR_ELECCION"
export type EstadoDesignacion = "PENDIENTE" | "ACEPTO" | "RENUNCIO" | "REEMPLAZADA" | "VACANTE"
export type TipoNovedad = "ACEPTACION" | "RENUNCIA" | "REEMPLAZO" | "VACANCIA"

export interface NovedadDesignacion {
  tipo: string
  detalle: string | null
  creadoEn: string
  /** Fecha declarada (yyyy-MM-dd): aceptación, renuncia, vigencia del reemplazo o vacancia. */
  fecha?: string | null
  /** Nombre del suplente que asume (solo REEMPLAZO). */
  suplente?: string | null
  soporte?: { id: number; nombre: string | null } | null
}

export interface Designacion {
  id: number
  usuario: number
  nombre: string
  condicion: string
  /** Cargo de la elección (p. ej. «Representante de los estudiantes»). */
  cargo?: string | null
  /** Estado calculado por el servidor (Regla 52); ausente en respuestas anteriores. */
  estado?: EstadoDesignacion | null
  desde: string | null
  hasta: string | null
  novedades: NovedadDesignacion[]
}

export const procesosKeys = {
  raiz: ["procesos"] as const,
  lista: () => ["procesos", "lista"] as const,
  mios: () => ["procesos", "mios"] as const,
  misReclamaciones: () => ["procesos", "mis-reclamaciones"] as const,
  detalle: (id: number) => ["procesos", "detalle", id] as const,
  eleccion: (id: number, parte: string) => ["procesos", "eleccion", id, parte] as const,
  cursos: () => ["procesos", "cursos"] as const,
  jornadas: () => ["procesos", "jornadas"] as const,
  establecimientos: () => ["procesos", "establecimientos"] as const,
  destinatariosVersion: (id: number) => ["procesos", "detalle", id, "destinatarios-version"] as const,
  /** Jornada de votación en puesto (M.4.PUE.3): todo lo del puesto cuelga de `puesto(id)`. */
  misPuestos: () => ["procesos", "mis-puestos"] as const,
  puesto: (id: number) => ["procesos", "puesto", id] as const,
  puestoJornada: (id: number) => ["procesos", "puesto", id, "jornada"] as const,
  puestoIncidencias: (id: number) => ["procesos", "puesto", id, "incidencias"] as const,
}

export const fetchProcesos = () => evalCol.getRows<ProcesoFila>(BASE)
export const fetchMisProcesos = () => evalCol.getRows<MiProceso>(`${BASE}/mios`)
export const fetchProceso = async (id: number) => (await evalCol.getRows<Proceso>(`${BASE}/${id}`))[0] ?? null
export const fetchParteEleccion = <T>(eleccion: number, parte: string) =>
  evalCol.getRows<T>(`${BASE}/elecciones/${eleccion}/${parte}`)
export const fetchCursos = () => evalCol.getRows<string>(`${BASE}/cursos`)
export const fetchJornadas = () => evalCol.getRows<{ id: number; nombre: string }>("/comunicaciones/elecciones/jornadas")

export function useProcesosQuery() {
  return useQuery({ queryKey: procesosKeys.lista(), queryFn: fetchProcesos })
}

export function useMisProcesosQuery() {
  return useQuery({ queryKey: procesosKeys.mios(), queryFn: fetchMisProcesos })
}

export const fetchMisReclamaciones = () => evalCol.getRows<MiReclamacion>(`${BASE}/mis-reclamaciones`)

export function useMisReclamacionesQuery() {
  return useQuery({ queryKey: procesosKeys.misReclamaciones(), queryFn: fetchMisReclamaciones })
}

/**
 * M.4.REC.3: presentar una reclamación con motivo y hasta 5 soportes opcionales, por file-service
 * (reenvía `SOPORTES` como pks de tarchivo, igual que al resolver).
 */
export function usePresentarReclamacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, motivo, soportes }: { eleccion: number; motivo: string; soportes: File[] }) =>
      postMultipart(`/eval-col${BASE}/elecciones/${eleccion}/reclamaciones`, { MOTIVO: motivo }, { SOPORTES: soportes }),
    // Mis reclamaciones y las de la elección cuelgan de `["procesos", ...]`.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

export function useProcesoQuery(id: number) {
  return useQuery({
    queryKey: procesosKeys.detalle(id),
    queryFn: () => fetchProceso(id),
  })
}

function useParteEleccion<T>(eleccion: number, parte: string, enabled = true) {
  return useQuery({
    queryKey: procesosKeys.eleccion(eleccion, parte),
    queryFn: () => fetchParteEleccion<T>(eleccion, parte),
    enabled,
  })
}

export const usePostulacionesQuery = (e: number, enabled: boolean) => useParteEleccion<Postulacion>(e, "postulaciones", enabled)
export const useCandidaturasQuery = (e: number) =>
  useParteEleccion<{ id: number; nombre: string; propuesta: string; foto: string | null }>(e, "candidaturas")
export const usePadronQuery = (e: number, enabled: boolean) => useParteEleccion<Padron>(e, "padron", enabled)
export const useActasQuery = (e: number) => useParteEleccion<Acta>(e, "actas")
export const useReclamacionesQuery = (e: number) => useParteEleccion<Reclamacion>(e, "reclamaciones")
export const useParticipacionQuery = (e: number, enabled = true) => useParteEleccion<ParticipacionEleccion>(e, "participacion", enabled)
export const useDesignacionesQuery = (e: number) => useParteEleccion<Designacion>(e, "designaciones")
export const useValoracionQuery = (e: number, enabled = true) => useParteEleccion<Valoracion>(e, "valoracion", enabled)

/**
 * M.4.COM.1: selección motivada con soporte obligatorio, por file-service (reenvía `SOPORTE = pk_tarchivo`).
 * PERSONAS viaja serializado (`PERSONAS_JSON`) porque en el multipart todo campo llega como texto.
 */
export function useSeleccionMotivada() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, personas, motivacion, soporte }: {
      eleccion: number
      personas: { POSTULACION: number; CONDICION: string }[]
      motivacion: string
      soporte: File
    }) => postMultipart(
        `/eval-col${BASE}/elecciones/${eleccion}/seleccion`,
        { PERSONAS_JSON: JSON.stringify(personas), MOTIVACION: motivacion },
        { SOPORTE: soporte },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/**
 * M.4.REC.4: resolver una reclamación con decisión, respuesta, efecto y soportes opcionales (hasta 5), por
 * file-service (reenvía `SOPORTES` como pks de tarchivo).
 */
export function useResolverReclamacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ reclamacion, decision, respuesta, efecto, soportes }: {
      reclamacion: number
      decision: "ACEPTADA" | "ACEPTADA_PARCIAL" | "RECHAZADA"
      respuesta: string
      efecto: EfectoReclamacion
      soportes: File[]
    }) => postMultipart(
        `/eval-col${BASE}/reclamaciones/${reclamacion}/resolver`,
        { DECISION: decision, RESPUESTA: respuesta, EFECTO: efecto },
        { SOPORTES: soportes },
      ),
    // Reclamaciones, actas y designaciones cuelgan de `["procesos", ...]`.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/** M.4.REC.6–8: novedad de una designación (aceptación, renuncia, reemplazo o vacancia) con soporte por file-service. */
export function useNovedadDesignacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ designacion, tipo, fecha, detalle, suplente, soporte }: {
      designacion: number
      tipo: TipoNovedad
      fecha: string
      detalle: string | null
      suplente: number | null
      soporte: File | null
    }) => postMultipart(
        `/eval-col${BASE}/designaciones/${designacion}/novedad`,
        { TIPO: tipo, FECHA: fecha, DETALLE: detalle || null, SUPLENTE: suplente },
        { SOPORTE: soporte },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

export function useCursosQuery() {
  return useQuery({ queryKey: procesosKeys.cursos(), queryFn: fetchCursos, staleTime: Infinity })
}

/** Opción del selector «Incluir en el padrón»: curso solo para estudiantes. */
export interface PersonaElegible {
  id: number
  nombre: string
  curso?: string | null
  documento?: string | null
}

export function usePersonasQuery(tipo: "ESTUDIANTES" | "ACUDIENTES" | "FUNCIONARIOS", enabled = true) {
  return useQuery({
    queryKey: ["procesos", "personas", tipo],
    queryFn: () => evalCol.getRows<PersonaElegible>(`${BASE}/personas?tipo=${tipo}`),
    enabled,
  })
}

/** Establecimientos que el usuario administra: los que puede elegir al crear un proceso (el servidor valida lo mismo). */
export function useEstablecimientosProcesoQuery(enabled = true) {
  return useQuery({
    queryKey: procesosKeys.establecimientos(),
    queryFn: () => evalCol.getRows<{ id: number; nombre: string }>(`${BASE}/establecimientos`),
    staleTime: Infinity,
    enabled,
  })
}

export function useJornadasQuery() {
  return useQuery({
    queryKey: procesosKeys.jornadas(),
    queryFn: fetchJornadas,
    staleTime: Infinity,
  })
}

interface Accion {
  ruta: string
  cuerpo?: unknown
  metodo?: "post" | "put" | "patch"
}

// Fase 2 offline: las acciones de un proceso (postular, votar, revisar…) y los documentos de una
// postulación se encolan sin red y se envían al reconectar; las del mismo proceso, en orden. Si al
// enviarse el plazo ya cerró, el servidor la rechaza y queda en «Cambios sin conexión».
const accionCola = encolable({
  kind: "procesos.accion",
  entityKey: (p: Accion) => {
    const id = /^\/[a-z-]+\/(\d+)/.exec(p.ruta)?.[1]
    return id ? `proceso-ruta:${p.ruta.split("/")[1]}:${id}` : altaNueva("proceso", p)
  },
  describe: (p) => ({ titulo: "Acción en un proceso", detalle: p.ruta, ruta: "/app/comunicaciones/procesos" }),
  invalidates: () => [procesosKeys.raiz],
  send: ({ ruta, cuerpo, metodo = "post" }: Accion, req?: AxiosRequestConfig) =>
    api[metodo]<{ rows: unknown[] }>(`/eval-col${BASE}${ruta}`, cuerpo ?? {}, req),
})

const documentoCola = encolable({
  kind: "procesos.documento",
  entityKey: (p: { postulacion: number; archivo: File; tipo: "SOPORTE" | "AUTORIZACION" }) => `proceso-postulacion:${p.postulacion}`,
  describe: (p) => ({ titulo: "Documento de la postulación", detalle: p.tipo, ruta: "/app/comunicaciones/procesos" }),
  invalidates: () => [procesosKeys.raiz],
  send: ({ postulacion, archivo, tipo }: { postulacion: number; archivo: File; tipo: "SOPORTE" | "AUTORIZACION" }) =>
    postMultipart(`/eval-col${BASE}/postulaciones/${postulacion}/documentos`, { TIPO: tipo }, { ADJUNTO: archivo }),
})

/**
 * Toda escritura del proceso mueve la etapa o el estado de varias pantallas a la vez, así que se
 * invalida el prefijo `["procesos"]` y no key por key.
 */
export function useAccionProceso() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: accionCola,
    networkMode: "always",
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/** Soporte reservado: file-service guarda el archivo y reenvía ADJUNTO = pk_tarchivo a comms-service. */
export function useAdjuntarDocumento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: documentoCola,
    networkMode: "always",
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/**
 * M.4.LIS.3: suspender exige soporte. Va por file-service como los documentos de la postulación: guarda el
 * archivo y reenvía `SOPORTE = pk_tarchivo` junto al motivo a comms-service.
 */
export function useSuspenderEleccion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, motivo, soporte }: { eleccion: number; motivo: string; soporte: File }) =>
      postMultipart(`/eval-col${BASE}/elecciones/${eleccion}/suspender`, { MOTIVO: motivo }, { SOPORTE: soporte }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/**
 * M.4.PAD.2 / PAD.3: incluir o excluir a una persona del padrón preliminar con motivo y soporte obligatorio,
 * por file-service (reenvía `SOPORTE = pk_tarchivo`). Responsable y fecha los fija el servidor.
 */
export function useExcepcionPadron() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, usuario, accion, motivo, soporte }: { eleccion: number; usuario: number; accion: "INCLUIR" | "EXCLUIR"; motivo: string; soporte: File }) =>
      postMultipart(`/eval-col${BASE}/elecciones/${eleccion}/padron/excepcion`, { USUARIO: usuario, ACCION: accion, MOTIVO: motivo }, { SOPORTE: soporte }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/** M.4.LIS.4: soporte opcional por file-service; NUEVO_CIERRE (ISO) solo si hay prórroga. */
export function useReanudarEleccion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, motivo, soporte, nuevoCierre }: { eleccion: number; motivo: string; soporte: File | null; nuevoCierre: string | null }) =>
      postMultipart(`/eval-col${BASE}/elecciones/${eleccion}/reanudar`, { MOTIVO: motivo, NUEVO_CIERRE: nuevoCierre }, { SOPORTE: soporte }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/** M.4.LIS.5: ORIGEN = pk_lista_valor de ORIGEN_ANULACION_ELECCION; soporte obligatorio por file-service. */
export function useAnularEleccion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, motivo, origen, soporte }: { eleccion: number; motivo: string; origen: number; soporte: File }) =>
      postMultipart(`/eval-col${BASE}/elecciones/${eleccion}/anular`, { MOTIVO: motivo, ORIGEN: origen }, { SOPORTE: soporte }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

export interface GuardarProcesoInput {
  /** Sin id se crea (POST); con id se modifica (PUT). */
  id?: number
  nombre: string
  objeto: string
  motivo: string
  /** Solo al crear: pk del establecimiento elegido. */
  establecimiento?: number | null
  funciones: { USUARIO: number; FUNCION: Funcion }[]
  /** Archivo nuevo del reglamento; null conserva el guardado (al modificar). */
  reglamento: File | null
  soportesNuevos: File[]
  soportesConservados: number[]
  fechas: Record<EtapaCronograma, string>
}

/**
 * M.4.PRO.1: crear o modificar la convocatoria por file-service (`/files/eval-col/...`), que sube el
 * reglamento y los soportes, los reemplaza por su `pk_tarchivo` y reenvía el resto a comms-service con el
 * mismo verbo (POST o PUT). En el multipart todo campo viaja como texto y con un solo valor: por eso las
 * funciones van serializadas (`FUNCIONES_JSON`) y los soportes que se conservan, separados por coma.
 */
export function useGuardarProceso() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (v: GuardarProcesoInput) => {
      const datos: Record<string, string> = {
        NOMBRE: v.nombre.trim(),
        OBJETO: v.objeto.trim(),
        FUNCIONES_JSON: JSON.stringify(v.funciones),
        SOPORTES_CONSERVAR: v.soportesConservados.join(","),
      }
      if (v.id && v.motivo.trim()) datos.MOTIVO = v.motivo.trim()
      if (!v.id && v.establecimiento) datos.FK_ESTABLECIMIENTO = String(v.establecimiento)
      for (const etapa of ETAPAS_CRONOGRAMA) {
        if (v.fechas[etapa]) datos[`FECHA_${etapa.toUpperCase()}`] = v.fechas[etapa]
      }
      const archivos = { REGLAMENTO_ARCHIVO: v.reglamento, SOPORTES: v.soportesNuevos }
      const ruta = `/eval-col${BASE}${v.id ? `/${v.id}` : ""}`
      const r = v.id
        ? await api.put<{ rows: Proceso[] }>(`/files${ruta}`, toMultipart(datos, archivos), { timeout: MULTIPART_TIMEOUT_MS })
        : await postMultipart<{ rows: Proceso[] }>(ruta, datos, archivos)
      return r.rows[0]
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

/** M.4.PRO.3: a quiénes avisa una nueva versión (habilitados sin contar candidatos, y candidatos). */
export interface DestinatariosVersion {
  habilitados: number
  candidatos: number
}

export function useDestinatariosVersionQuery(proceso: number, enabled = true) {
  return useQuery({
    queryKey: procesosKeys.destinatariosVersion(proceso),
    queryFn: async () => (await evalCol.getRows<DestinatariosVersion>(`${BASE}/${proceso}/version/destinatarios`))[0] ?? null,
    staleTime: 0,
    enabled,
  })
}

/**
 * M.4.PRO.3: nueva versión de la convocatoria desde una elección. Por file-service, que sube el reglamento
 * actualizado y reenvía `REGLAMENTO_ARCHIVO = pk_tarchivo`; el cuerpo de la elección viaja serializado en
 * `DATOS_JSON` porque en el multipart todo campo es texto.
 */
export function useNuevaVersionEleccion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ eleccion, cuerpo, motivo, reglamento }: { eleccion: number; cuerpo: unknown; motivo: string; reglamento: File }) => {
      const datos = { DATOS_JSON: JSON.stringify(cuerpo), MOTIVO: motivo.trim() }
      const r = await api.put<{ rows: Proceso[] }>(
        `/files/eval-col${BASE}/elecciones/${eleccion}/version`,
        toMultipart(datos, { REGLAMENTO_ARCHIVO: reglamento }),
        { timeout: MULTIPART_TIMEOUT_MS },
      )
      return r.rows[0]
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

const pdfApi = Axios.create({ baseURL: env.API_URL, responseType: "blob" })
pdfApi.interceptors.request.use(authRequestInterceptor)

/** Instancia propia, como `use-informe-eleccion`: `api` desenvuelve el cuerpo y no sirve para blobs. */
export function useDescargarActa() {
  return useMutation({
    mutationFn: async ({ eleccion, acta }: { eleccion: number; acta: number }) => {
      let respuesta: AxiosResponse<Blob>
      try {
        respuesta = await pdfApi.get<AxiosResponse<Blob>>(`/eval-col${BASE}/elecciones/${eleccion}/actas/${acta}/pdf`)
      } catch {
        throw new Error("No se pudo descargar el acta.")
      }
      const url = URL.createObjectURL(respuesta.data)
      const enlace = document.createElement("a")
      enlace.href = url
      enlace.download = `acta-${acta}.pdf`
      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    },
  })
}

export const ETAPA_LABEL: Record<Etapa, string> = {
  PREPARACION: "Preparación",
  POSTULACIONES: "Convocatoria y postulaciones",
  DECISION: "Votación o selección",
  RESULTADOS: "Resultados provisionales",
  RECLAMACIONES: "Reclamaciones",
  FORMALIZACION: "Formalización",
  CERRADA: "Formalización y cierre",
}

export const ESTADO_POSTULACION_LABEL: Record<EstadoPostulacion, string> = {
  BORRADOR: "Borrador",
  PENDIENTE: "Pendiente de aceptación",
  PRESENTADA: "Presentada",
  SUBSANACION: "En subsanación",
  HABILITADA: "Habilitada",
  NO_HABILITADA: "No habilitada",
  RETIRADA: "Retirada",
}

export const FUNCION_LABEL: Record<Funcion, string> = {
  ADMINISTRADOR: "Administrador del proceso",
  REVISOR: "Revisor de requisitos",
  ESCRUTINIO: "Responsable de escrutinio",
  SELECTOR: "Evaluador o selector",
  RECLAMACIONES: "Responsable de reclamaciones",
  FORMALIZACION: "Responsable de formalización",
}

export const POBLACION_LABEL: Record<string, string> = {
  ESTUDIANTES: "Estudiantes",
  ACUDIENTES: "Acudientes",
  FUNCIONARIOS: "Funcionarios",
}

export function fechaCorta(iso: string | null | undefined) {
  if (!iso) return "—"
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bogota" })
}

/** `datetime-local` (hora del navegador) ↔ ISO que espera el backend. */
export const aIso = (local: string) => (local ? new Date(local).toISOString() : null)

export function aLocal(iso: string | null | undefined) {
  if (!iso) return ""
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

// ── puestos de votación (M.4.PUE.1-2) ──

export type EstadoPuesto = "BORRADOR" | "ABIERTO" | "CERRADO"

/** Puesto de votación presencial; `abre`/`cierra` en `HH:mm` (hora local), `fecha` `yyyy-MM-dd`. */
export interface PuestoVotacion {
  id: number
  nombre: string
  lugar: string
  fecha: string
  abre: string
  cierra: string
  equipos: number
  estado: EstadoPuesto
  jurados: { id: number; nombre: string }[]
}

/**
 * Puestos de una elección con sus canales. `puedeGestionar` = Administrador del proceso; `canalesEditables`
 * = además la elección sigue en Preparación (el servidor lo vuelve a validar).
 */
export interface PuestosEleccion {
  eleccion: number
  nombre: string
  metodo: Metodo
  etapa: Etapa
  condicion: Condicion
  canalEnLinea: boolean
  canalEnPuesto: boolean
  puedeGestionar: boolean
  canalesEditables: boolean
  puestos: PuestoVotacion[]
}

export const usePuestosQuery = (e: number) => useParteEleccion<PuestosEleccion>(e, "puestos")

/** Cuerpo de alta y edición del puesto (UPPER_SNAKE, como el resto de comms-service). */
export interface PuestoInput {
  NOMBRE: string
  LUGAR: string
  FECHA: string
  ABRE: string
  CIERRA: string
  EQUIPOS: number
  JURADOS: number[]
}

// Los canales cambian también la elección (y con ella la pestaña de puestos): se invalida `["procesos"]`.
export function useGuardarPuesto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, puesto, datos }: { eleccion: number; puesto?: number; datos: PuestoInput }) =>
      puesto
        ? api.put<{ rows: PuestosEleccion[] }>(`/eval-col${BASE}/puestos/${puesto}`, datos)
        : api.post<{ rows: PuestosEleccion[] }>(`/eval-col${BASE}/elecciones/${eleccion}/puestos`, datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

export function useEliminarPuesto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (puesto: number) => api.patch<{ rows: PuestosEleccion[] }>(`/eval-col${BASE}/puestos/${puesto}/eliminar`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}

export function useCanalesEleccion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eleccion, enLinea, enPuesto }: { eleccion: number; enLinea: boolean; enPuesto: boolean }) =>
      api.put<{ rows: PuestosEleccion[] }>(`/eval-col${BASE}/elecciones/${eleccion}/canales`, {
        EN_LINEA: enLinea ? "S" : "N",
        EN_PUESTO: enPuesto ? "S" : "N",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: procesosKeys.raiz }),
  })
}
