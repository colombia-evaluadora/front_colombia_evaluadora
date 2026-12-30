import type { PersonaRegistrada } from "@/features/coverage/shared/lib/persona-registrada"
import type { InscripcionSocioeconomico } from "@/features/coverage/inscripcion-reservas/api/types/socioeconomico"
import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toAutorizaciones } from "@/features/autorizacion-datos/lib/autorizaciones"
import { fetchGrados } from "@/features/coverage/matricula/api/query/use-matricula-dependent-catalogs-query"
import type { SedeOption } from "@/features/establishment/academic-period/api/types/sede-option"
import type {
  EstadoInscripcion,
  EstadoOpcion,
  GrupoAdmision,
  InscripcionDetalle,
  InscripcionesQueryRequest,
  InscripcionesQueryResponse,
  ListaSorteo,
  OpcionInscripcion,
  RevisionSoporte,
  SituacionEdad,
} from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"
import type { GrupoAdmisionConfig } from "@/features/coverage/inscripcion-reservas/api/types/configuracion"

// Endpoints de sso V426. Los wrappers devuelven `SELECT fn(...) AS datos`: una fila con el JSON.
export const INSCRIPCIONES_BASE = "/cobertura-academica/inscripciones"
export const datos = <T>(row: { datos: T }) => row.datos

const all = ["inscripciones"] as const

export const inscripcionesKeys = {
  all,
  lista: (grupoId: string, params: InscripcionesQueryRequest) =>
    [...all, "lista", grupoId, params] as const,
  gruposAdmision: [...all, "grupos-admision"] as const,
  detalle: (id: string) => [...all, "detalle", id] as const,
  listaSorteo: (grupoId: string, grado: string, jornada: string | undefined) =>
    [...all, "lista-sorteo", grupoId, grado, jornada ?? null] as const,
  catalogos: [...all, "catalogos"] as const,
}

/**
 * Establecimiento que consulta: el de la primera de sus sedes. Sale de las sedes que lee el usuario en Inscripción
 * (pide VER sobre INSCRIPCIONES) y no de /establecimientos/sedes/opciones ni de /establecimientos/opciones, que
 * exigen los menús Sedes y Establecimiento y dan 403 a roles que solo reciben Inscritos (p. ej. el Coordinador).
 */
export async function fetchEstablecimientoId(): Promise<number | null> {
  const sedes = await evalCol.getRows<SedeOption>(`${INSCRIPCIONES_BASE}/sedes/opciones`)
  return sedes[0]?.fk_establecimiento ?? null
}

// --- Grupos de admisión ------------------------------------------------------

/** JSON de `fn_grupo_admision_detalle_interno`. */
export interface GrupoAdmisionRow {
  id: number
  anio: string | number
  modalidad: string
  ciclo: number
  fechaCierre: string | null
  menorFechaLimiteMatricula: string
  modoAdmision: GrupoAdmisionConfig["modoAdmision"]
  desempate: GrupoAdmisionConfig["desempate"]
  sorteoEjecutado: boolean
  bloqueado: boolean
  periodoAbierto?: boolean
  configurado: boolean
  criterios: number[]
  documentosRequeridos: number[]
  /** "Sede · Jornada" de cada período del grupo, con la jornada aparte. */
  periodos: { id: number; nombre: string; jornada?: string }[]
}

export async function fetchGruposAdmisionRows(ee: number): Promise<GrupoAdmisionRow[]> {
  const [row] = await evalCol.getRows<{ datos: GrupoAdmisionRow[] }>(
    `${INSCRIPCIONES_BASE}/configuracion/establecimiento/${ee}/grupos`,
  )
  return row ? datos(row) : []
}

export async function fetchGruposAdmision(): Promise<GrupoAdmision[]> {
  const ee = await fetchEstablecimientoId()
  if (ee == null) return []
  const grupos = await fetchGruposAdmisionRows(ee)
  return Promise.all(
    grupos.map(async (g) => {
      // El grupo no trae grados: salen de sus períodos.
      // En paralelo: en serie eran N peticiones encadenadas antes de pintar la pantalla.
      const porPeriodo = await Promise.all(g.periodos.map((p) => fetchGrados(p.id)))
      const grados = new Set(porPeriodo.flat().map((gr) => gr.nombre))
      const jornadas = [
        ...new Set(g.periodos.map((p) => p.jornada ?? p.nombre.split(" · ").at(-1) ?? "")),
      ].filter(Boolean)
      return {
        id: String(g.id),
        establecimientoId: ee,
        anio: Number(g.anio),
        modalidad: g.modalidad,
        ciclo: g.ciclo,
        desempate: g.desempate,
        fechaCierre: g.fechaCierre ?? "",
        sorteoEjecutado: g.sorteoEjecutado,
        grados: [...grados],
        jornadas,
      }
    }),
  )
}

/** Grupos de admisión del establecimiento (Año · Modalidad · Ciclo). */
export function useGruposAdmisionQuery() {
  return useQuery({ queryKey: inscripcionesKeys.gruposAdmision, queryFn: fetchGruposAdmision })
}

/** El grupo elegido, o el primero (el más reciente). */
export function useGrupoAdmisionQuery(grupoId?: string) {
  const query = useGruposAdmisionQuery()
  const grupos = query.data ?? []
  return { ...query, grupos, data: grupos.find((g) => g.id === grupoId) ?? grupos[0] }
}

export const formatGrupoAdmision = (g: Pick<GrupoAdmision, "anio" | "modalidad" | "ciclo">) =>
  `${g.anio} · ${g.modalidad} · Ciclo ${g.ciclo}`

// --- Lista -------------------------------------------------------------------

/** Fila de `fn_inscripcion_listar_interno`. */
export interface OpcionInscripcionRow {
  id: number
  inscripcion_id: number
  posicion: number
  numero_inscripcion: string
  /** null con `sin_autorizacion` (Regla 81), igual que documento, faltantes y edad. */
  aspirante: string | null
  documento: string | null
  documentos_faltantes: string[] | null
  prioridad: string | null
  numero_sorteo: number | null
  preferencia: number
  estado_opcion: EstadoOpcion
  estado_inscripcion: EstadoInscripcion
  total_opciones: number
  situacion_edad: SituacionEdad | null
  /** El acudiente no autorizó el tratamiento de datos al establecimiento del body (Regla 81). */
  sin_autorizacion?: boolean | null
  desde_lista_espera?: boolean | null
  estado_reserva?: OpcionInscripcion["estadoReserva"]
  otro_establecimiento?: boolean | null
  cupos_disponibles: number
  total_count: number
}

export const formatNumeroSorteo = (n: number | null) =>
  n == null ? null : String(n).padStart(4, "0")

export async function fetchInscripciones(
  grupo: GrupoAdmision,
  { filters, pageIndex, pageSize }: InscripcionesQueryRequest,
): Promise<InscripcionesQueryResponse> {
  const rows = await evalCol.postRows<OpcionInscripcionRow>(`${INSCRIPCIONES_BASE}/query`, {
    FK_TESTABLECIMIENTO: grupo.establecimientoId,
    FK_TGRUPO_ADMISION: Number(grupo.id),
    FILTERS: {
      GRADO: filters.grado,
      JORNADA: filters.jornada ?? null,
      SEARCH: filters.q ?? null,
      ESTADOS: filters.estados ?? [],
    },
    PAGEINDEX: pageIndex,
    PAGESIZE: pageSize,
  })
  const total = Number(rows[0]?.total_count ?? 0)
  return {
    rows: rows.map((r) => ({
      id: String(r.id),
      inscripcionId: String(r.inscripcion_id),
      posicion: Number(r.posicion),
      numeroInscripcion: r.numero_inscripcion,
      // Sin autorización solo hay número: los diálogos nombran la inscripción por él.
      aspirante: r.aspirante ?? `Inscripción ${r.numero_inscripcion}`,
      documento: r.documento ?? "",
      documentosFaltantes: r.documentos_faltantes ?? [],
      documentosIncompletos: (r.documentos_faltantes ?? []).length > 0,
      prioridad: r.prioridad,
      numeroSorteo: formatNumeroSorteo(r.numero_sorteo),
      preferencia: r.preferencia,
      estadoOpcion: r.estado_opcion,
      estadoInscripcion: r.estado_inscripcion,
      situacionEdad: r.situacion_edad ?? "SIN_CALCULAR",
      totalOpciones: Number(r.total_opciones),
      sinAutorizacion: r.sin_autorizacion === true,
      desdeListaEspera: r.desde_lista_espera === true,
      estadoReserva: r.estado_reserva ?? null,
      otroEstablecimiento: r.otro_establecimiento === true,
    })),
    pageCount: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
    totalCount: total,
    // El back la repite por fila; sin filas no hay de dónde leerla.
    cuposDisponibles: rows[0]?.cupos_disponibles ?? null,
  }
}

export function useInscripcionesQuery(
  grupo: GrupoAdmision | undefined,
  params: InscripcionesQueryRequest,
) {
  return useQuery({
    queryKey: inscripcionesKeys.lista(grupo?.id ?? "none", params),
    queryFn: () => fetchInscripciones(grupo as GrupoAdmision, params),
    placeholderData: (previous) => previous,
    // Sin grupo ni grado no hay lista: el grado es obligatorio para admitir.
    enabled: Boolean(grupo && params.filters.grado),
  })
}

/** Cupos del grado (y jornada, o todas) en el grupo de admisión, haya o no inscripciones. */
export function useCuposGradoQuery(grupo: GrupoAdmision | undefined, grado: string, jornada?: string) {
  return useQuery({
    queryKey: [...all, "cupos", grupo?.id ?? "none", grado, jornada ?? null] as const,
    queryFn: async () => {
      const q = new URLSearchParams({
        FK_TESTABLECIMIENTO: String(grupo?.establecimientoId),
        FK_TGRUPO_ADMISION: String(grupo?.id),
        GRADO: grado,
        ...(jornada ? { JORNADA: jornada } : {}),
      })
      return Number(datos(await evalCol.getRow<{ datos: number }>(`${INSCRIPCIONES_BASE}/cupos?${q}`)))
    },
    enabled: Boolean(grupo && grado),
    retry: false,
  })
}

export interface InscripcionVigente {
  id: number
  numeroInscripcion: string
  grado: string
  grupoAdmision: string
  ampliable: boolean
}

/** Inscripciones vigentes de ese documento, que impiden una nueva (Regla 27, C.3.INS.6). */
export function useInscripcionesVigentesQuery(establecimientoId: number | undefined, documento: string, activa: boolean) {
  return useQuery({
    queryKey: [...all, "vigentes", establecimientoId ?? "none", documento] as const,
    queryFn: async () => {
      const q = new URLSearchParams({ FK_TESTABLECIMIENTO: String(establecimientoId), DOCUMENTO: documento })
      return datos(await evalCol.getRow<{ datos: InscripcionVigente[] }>(`${INSCRIPCIONES_BASE}/vigentes?${q}`))
    },
    enabled: activa && establecimientoId != null && documento !== "",
    retry: false,
  })
}

/** Lo último registrado del aspirante o del acudiente con ese documento (Regla 8, C.3.INS.4); `null` si no existe. */
export function usePersonaRegistradaDatosQuery(establecimientoId: number | undefined, documento: string, activa: boolean) {
  return useQuery({
    queryKey: [...all, "persona-registrada", establecimientoId ?? "none", documento] as const,
    queryFn: async () => {
      const q = new URLSearchParams({ FK_TESTABLECIMIENTO: String(establecimientoId), DOCUMENTO: documento })
      return datos(await evalCol.getRow<{ datos: PersonaRegistrada | null }>(`${INSCRIPCIONES_BASE}/persona-registrada?${q}`))
    },
    enabled: activa && establecimientoId != null && documento !== "",
    retry: false,
  })
}

// --- Detalle -----------------------------------------------------------------

export interface PersonaInscripcionRow {
  usuarioId: number
  tipoDocumento: string | null
  documento: string
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  fechaNacimiento: string | null
  genero: string | null
  telefono: string | null
  email: string | null
  parentesco?: string | null
  municipioDocumentoId?: number | null
  lugarExpedicion?: string | null
  municipioNacimientoId?: number | null
  lugarNacimiento?: string | null
  municipioResidenciaId?: number | null
  lugarResidencia?: string | null
  direccion?: string | null
  barrio?: string | null
  ubicacion?: string | null
  etniaId?: number | null
  etnia?: string | null
  estratoId?: number | null
  sisbenId?: number | null
  tipoSangreId?: number | null
  profesion?: string | null
  entidad?: string | null
  direccionEntidad?: string | null
  telefonoEntidad?: string | null
  cargoEntidad?: string | null
}

const idTexto = (v: number | null | undefined) => (v == null ? "" : String(v))

/** JSON de `fn_inscripcion_detalle_interno`. */
export interface InscripcionDetalleRow {
  id: number
  numeroInscripcion: string
  estado: EstadoInscripcion
  documentoHermano: string | null
  /**
   * Regla 81 (sso V425): sin autorización para el establecimiento, personas, soportes,
   * hermano, foto y datos sensibles llegan en null.
   */
  datos_restringidos?: boolean | null
  autorizaciones?: unknown
  paisOrigen: string | null
  lenguaMaterna: string | null
  condicionMigratoria: string | null
  socioeconomico?: InscripcionSocioeconomico | null
  opciones: {
    id: number
    preferencia: number
    periodoId?: number
    gradoId?: number
    grado: string
    establecimiento: string
    sede: string
    jornada: string
    numeroSorteo: number | null
    estado: EstadoOpcion
    hermanoVerificado: boolean | null
    redistribucion?: boolean
    motivoNoQuitar?: string | null
  }[]
  ordenFijo?: boolean
  estudiante: PersonaInscripcionRow | null
  acudiente: PersonaInscripcionRow | null
  soportes: null | { tipoId: number; nombre: string; archivo: string | null; revision: RevisionSoporte }[]
}

export function toInscripcionDetalle(d: InscripcionDetalleRow): InscripcionDetalle {
  // Con datos restringidos `estudiante` llega en null: campos vacíos en lugar de romper.
  const e: Partial<PersonaInscripcionRow> = d.estudiante ?? {}
  const a = d.acudiente
  return {
    id: String(d.id),
    numeroInscripcion: d.numeroInscripcion,
    datosRestringidos: d.datos_restringidos === true,
    autorizaciones: toAutorizaciones(d.autorizaciones),
    grado: d.opciones[0]?.grado ?? "",
    estado: d.estado,
    documentoHermano: d.documentoHermano,
    opciones: d.opciones.map((o) => ({
      id: String(o.id),
      preferencia: o.preferencia,
      establecimiento: o.establecimiento,
      sede: o.sede,
      jornada: o.jornada,
      periodoId: o.periodoId,
      gradoId: o.gradoId,
      numeroSorteo: formatNumeroSorteo(o.numeroSorteo),
      estado: o.estado,
      hermanoVerificado: o.hermanoVerificado,
      redistribucion: o.redistribucion,
      motivoNoQuitar: o.motivoNoQuitar,
    })),
    ordenFijo: d.ordenFijo,
    estudiante: {
      tipoDocumento: e.tipoDocumento ?? "",
      documento: e.documento ?? "",
      genero: e.genero ?? "",
      primerNombre: e.primerNombre ?? "",
      segundoNombre: e.segundoNombre ?? null,
      primerApellido: e.primerApellido ?? "",
      segundoApellido: e.segundoApellido ?? null,
      fechaNacimiento: e.fechaNacimiento ?? "",
      paisOrigen: d.paisOrigen ?? "",
      lugarExpedicion: e.lugarExpedicion ?? "",
      lugarNacimiento: e.lugarNacimiento ?? "",
      etnia: e.etnia ?? "",
      telefono: e.telefono ?? "",
      email: e.email ?? "",
      direccion: e.direccion ?? "",
      barrio: e.barrio ?? "",
      ubicacion: e.ubicacion ?? "",
      lugarResidencia: e.lugarResidencia ?? "",
      municipioDocumentoId: idTexto(e.municipioDocumentoId),
      municipioNacimientoId: idTexto(e.municipioNacimientoId),
      municipioResidenciaId: idTexto(e.municipioResidenciaId),
      etniaId: idTexto(e.etniaId),
      estratoId: idTexto(e.estratoId),
      sisbenId: idTexto(e.sisbenId),
      tipoSangreId: idTexto(e.tipoSangreId),
      lenguaMaterna: d.lenguaMaterna ?? "",
      condicionMigratoria: d.condicionMigratoria ?? "",
    },
    acudiente: {
      parentesco: a?.parentesco ?? "",
      tipoDocumento: a?.tipoDocumento ?? "",
      documento: a?.documento ?? "",
      nombre: [a?.primerNombre, a?.segundoNombre].filter(Boolean).join(" "),
      primerApellido: a?.primerApellido ?? "",
      segundoApellido: a?.segundoApellido ?? null,
      telefono: a?.telefono ?? "",
      email: a?.email ?? "",
      direccion: a?.direccion ?? "",
      lugarResidencia: a?.lugarResidencia ?? "",
      lugarExpedicion: a?.lugarExpedicion ?? "",
      municipioDocumentoId: idTexto(a?.municipioDocumentoId),
      municipioResidenciaId: idTexto(a?.municipioResidenciaId),
      profesion: a?.profesion ?? "",
      entidad: a?.entidad ?? "",
      direccionEntidad: a?.direccionEntidad ?? "",
      telefonoEntidad: a?.telefonoEntidad ?? "",
      cargoEntidad: a?.cargoEntidad ?? "",
    },
    soportes: (d.soportes ?? []).map((s) => ({
      id: String(s.tipoId),
      nombre: s.nombre,
      archivo: s.archivo,
      revision: s.revision,
    })),
    socioeconomico: d.socioeconomico ?? null,
  }
}

export async function fetchInscripcionDetalle(id: string) {
  return toInscripcionDetalle(
    datos(
      await evalCol.getRow<{ datos: InscripcionDetalleRow }>(`${INSCRIPCIONES_BASE}/${id}`),
    ),
  )
}

export function useInscripcionDetalleQuery(id: string) {
  return useQuery({
    queryKey: inscripcionesKeys.detalle(id),
    queryFn: () => fetchInscripcionDetalle(id),
    enabled: Boolean(id),
  })
}

// --- Lista del sorteo --------------------------------------------------------

/** Datos del documento Lista del sorteo para un grado (y jornada). */
export function useListaSorteoQuery(
  grupoId: string,
  grado: string,
  jornada: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: inscripcionesKeys.listaSorteo(grupoId, grado, jornada),
    queryFn: async () =>
      datos(
        await evalCol.postRow<{ datos: ListaSorteo }>(`${INSCRIPCIONES_BASE}/lista-sorteo/datos`, {
          FK_TGRUPO_ADMISION: Number(grupoId),
          GRADO: grado,
          JORNADA: jornada ?? null,
        }),
      ),
    enabled: enabled && Boolean(grado),
  })
}

// --- Catálogos ---------------------------------------------------------------

type ItemCatalogo = { id: number; nombre: string }

/** JSON de `fn_inscripcion_catalogos_interno`. */
export interface CatalogosInscripcion {
  criterios: ItemCatalogo[]
  documentos: ItemCatalogo[]
  motivosNoAdmision: ItemCatalogo[]
  motivosAnulacion: ItemCatalogo[]
}

export async function fetchCatalogosInscripcion(): Promise<CatalogosInscripcion> {
  const ee = await fetchEstablecimientoId()
  if (ee == null)
    return { criterios: [], documentos: [], motivosNoAdmision: [], motivosAnulacion: [] }
  return datos(
    await evalCol.getRow<{ datos: CatalogosInscripcion }>(
      `${INSCRIPCIONES_BASE}/configuracion/catalogos/${ee}`,
    ),
  )
}

export function useCatalogosInscripcionQuery() {
  return useQuery({
    queryKey: inscripcionesKeys.catalogos,
    queryFn: fetchCatalogosInscripcion,
    staleTime: Infinity,
  })
}

/** Motivos de no admisión y de anulación (Listas de Valores), por nombre. */
export function useMotivosInscripcion() {
  const { data } = useCatalogosInscripcionQuery()
  // Opciones con el pk como valor: el back recibe FK_TLV_MOTIVO y dos motivos pueden llamarse igual.
  const opciones = (l: { id: number; nombre: string }[] | undefined) =>
    (l ?? []).map((m) => ({ value: String(m.id), label: m.nombre }))
  return {
    noAdmision: opciones(data?.motivosNoAdmision),
    anulacion: opciones(data?.motivosAnulacion),
  }
}

// --- Cascada de opciones -----------------------------------------------------

/** Período en Inscripciones que todavía recibe opciones (`fn_inscripcion_opciones_cupo_interno`). */
export interface PeriodoOpcionCupo {
  periodoId: number
  establecimientoId: number
  establecimiento: string
  sede: string
  jornada: string
  grupoAdmisionId: number
  grupoAdmision: string
  grados: { id: number; nombre: string }[]
}

export const opcionesCupoKey = [...all, "opciones-cupo"] as const

export async function fetchOpcionesCupo(): Promise<PeriodoOpcionCupo[]> {
  return datos(
    await evalCol.getRow<{ datos: PeriodoOpcionCupo[] }>(`${INSCRIPCIONES_BASE}/opciones-cupo`),
  )
}

/** Cascada de Nueva inscripción y Ampliar: períodos de todos los establecimientos, no solo los del usuario. */
export function useOpcionesCupoQuery() {
  return useQuery({ queryKey: opcionesCupoKey, queryFn: fetchOpcionesCupo, staleTime: 5 * 60_000 })
}
