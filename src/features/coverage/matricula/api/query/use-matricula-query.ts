import { useQuery } from "@tanstack/react-query"
import { igualA, registrarFiltrosLocales } from "@/lib/offline/derivar-lista"

import { api } from "@/lib/api-client"
import type {
  AgeSituation,
  Matricula,
  MatriculaQueryRequest,
  MatriculaQueryResponse,
  MatriculaStatus,
} from "@/features/coverage/matricula/api/types/matricula"
import type { EducationLevel } from "@/features/coverage/reservations/api/types/reservation"
import { toPaginated } from "@/lib/pagination"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import { listaBlancaMeta } from "@/lib/offline/query-meta"

export interface UseMatriculaQueryParams {
  filters: MatriculaQueryRequest["filters"]
  sorting: MatriculaQueryRequest["sorting"]
  pageIndex: number
  pageSize: number
}

interface MatriculaListRequest {
  SEARCH: string | null
  STATUSES: string[] | null
  ESTABLECIMIENTO: number | null
  CAMPUS: string | null
  SHIFT: string | null
  GRADE: number | null
  GROUP: string | null
  PERIODO: number | null
  TIPO: string | null
  METODOLOGIA: number | null
  SOLICITUD: "CON_SOLICITUD" | null
  NUEVO: "S" | "N" | null
  PAGEINDEX: number
  PAGESIZE: number
  SORTBY: string | null
  SORTDIR: "asc" | "desc" | null
}

export function toMatriculaFilters(filters: MatriculaQueryRequest["filters"]) {
  const { PAGEINDEX: _i, PAGESIZE: _s, SORTBY: _b, SORTDIR: _d, ...filtros } = toListRequest({
    filters,
    sorting: [],
    pageIndex: 0,
    pageSize: 0,
  })
  return filtros
}

function toListRequest(params: UseMatriculaQueryParams): MatriculaListRequest {
  const { filters, sorting, pageIndex, pageSize } = params
  const [primary] = sorting
  return {
    SEARCH: filters.search || null,
    STATUSES: filters.statuses?.length ? filters.statuses : null,
    ESTABLECIMIENTO: filters.establecimiento ?? null,
    CAMPUS: filters.campus || null,
    SHIFT: filters.shift || null,
    GRADE: filters.grade ?? null,
    GROUP: filters.group || null,
    PERIODO: filters.periodo ?? null,
    TIPO: filters.tipo ?? null,
    METODOLOGIA: filters.metodologia ?? null,
    SOLICITUD: filters.solicitud ?? null,
    NUEVO: filters.nuevo ?? null,
    PAGEINDEX: pageIndex,
    PAGESIZE: pageSize,
    SORTBY: primary?.id ?? null,
    SORTDIR: primary ? (primary.desc ? "desc" : "asc") : null,
  }
}

interface MatriculaListRow {
  id: number
  document_number: string
  first_name: string
  last_name: string
  institution: string
  campus: string
  shift: string
  education_level: EducationLevel
  grade: number
  grupo: string
  enrollment_date: string
  guardian: string | null
  birth_date?: string | null
  address?: string | null
  phone?: string | null
  guardian_relationship?: string | null
  guardian_email?: string | null
  asignaturas?: string | null
  soportes?: string | null
  status: MatriculaStatus
  has_grades: boolean
  age_situation?: AgeSituation | null
  // Pendiente en el back (pendientes-back.md): solo lo trae el mock.
  retiro_solicitado?: "S" | "N"
  retiro_solicitado_por?: string | null
  retiro_traslado?: "S" | "N"
  acta_retiro?: string | null
  fecha_retiro?: string | null
  simpade_ingresado?: "S" | "N"
  simpade_fecha_ingreso?: string | null
  simpade_fk_funcionario?: number | null
  tipo_matricula?: "PRINCIPAL" | "COMPLEMENTARIA"
  tiene_complementaria?: "S" | "N"
  origen_adscripcion?: string | null
  puede_agregar_complementaria?: "S" | "N"
  sin_autorizacion?: "S" | "N"
  posible_duplicado?: "S" | "N"
  nuevo?: "S" | "N"
  metodologia_grupo?: string | null
  anulacion_pendiente?: "S" | "N"
  snapshot_pendiente?: "S" | "N"
  total_count: number
  total_estudiantes?: number
  /** Año lectivo del periodo. */
  anio?: number | null
}

interface MatriculaListRawResponse {
  rows: MatriculaListRow[]
}

function toMatricula(row: MatriculaListRow): Matricula {
  return {
    id: String(row.id),
    documentNumber: row.document_number,
    firstName: row.first_name,
    lastName: row.last_name,
    institution: row.institution,
    campus: row.campus,
    shift: row.shift,
    educationLevel: row.education_level,
    grade: row.grade,
    group: row.grupo,
    enrollmentDate: row.enrollment_date,
    // El backend no manda acudiente cuando FK_TPADRE es null (aún no migrado
    // para todos los registros) -- la tabla ya maneja el string vacío.
    guardian: row.guardian ?? "",
    birthDate: row.birth_date ?? "",
    address: row.address ?? "",
    phone: row.phone ?? "",
    guardianRelationship: row.guardian_relationship ?? "",
    guardianEmail: row.guardian_email ?? "",
    asignaturas: row.asignaturas ?? "",
    soportes: row.soportes ?? "",
    status: row.status,
    hasGrades: row.has_grades,
    ageSituation: row.age_situation ?? "SIN_CALCULAR",
    retiroSolicitado: row.retiro_solicitado === "S",
    retiroSolicitadoPor: row.retiro_solicitado_por?.trim() || null,
    retiroTraslado:
      row.retiro_traslado === "S" ? { acta: row.acta_retiro ?? "", fecha: row.fecha_retiro?.slice(0, 10) ?? "" } : null,
    simpadeIngresado: row.simpade_ingresado === "S",
    simpade:
      row.simpade_ingresado === "S" && row.simpade_fecha_ingreso
        ? { fechaIngreso: row.simpade_fecha_ingreso.slice(0, 10), funcionarioId: row.simpade_fk_funcionario ?? null }
        : null,
    anulacionPendiente: row.anulacion_pendiente === "S",
    snapshotPendiente: row.snapshot_pendiente === "S",
    tipo: row.tipo_matricula ?? "PRINCIPAL",
    tieneComplementaria: row.tiene_complementaria === "S",
    origenAdscripcion: row.origen_adscripcion?.trim() || null,
    puedeAgregarComplementaria: row.puede_agregar_complementaria === "S",
    sinAutorizacion: row.sin_autorizacion === "S",
    posibleDuplicado: row.posible_duplicado === "S",
    nuevo: row.nuevo === "S",
    metodologiaGrupo: row.metodologia_grupo ?? "",
    anio: row.anio ?? null,
  }
}

export async function fetchMatricula(params: UseMatriculaQueryParams): Promise<MatriculaQueryResponse> {
  const raw = await api.query<MatriculaListRawResponse>(
    "/eval-col/matricula/query",
    toListRequest(params),
  )
  const backendRows = raw.rows ?? []
  // `total_count` viene repetido por fila (window count); el front arma el envelope.
  const pagina = toPaginated(backendRows, { pageSize: params.pageSize, map: toMatricula })
  // Sin total_estudiantes (back sin desplegar) se cae al total de matrículas.
  const estudiantes = Number(backendRows[0]?.total_estudiantes)
  return { ...pagina, totalEstudiantes: Number.isFinite(estudiantes) ? estudiantes : pagina.totalCount }
}

/**
 * P6 (política de datos de menores, decidida para Cobertura): la lista de
 * matrícula se puede CONSULTAR sin conexión, pero en el equipo solo se guardan
 * los datos básicos. Lista blanca sobre `Matricula` (camelCase de dominio, que
 * es lo que vive en el cache): identificación técnica (`id`), nombre,
 * documento (tipo y número), dónde está matriculado (colegio, sede, jornada,
 * nivel, grado, grupo), estado y fechas. Queda FUERA el acudiente
 * (`guardian`), `hasGrades` y cualquier campo que el backend agregue mañana
 * (salud, dirección, teléfono, correo, foto…): `selectRowFields` copia solo lo
 * listado. `documentType` aún no viene en `/matricula/query`; está listado para
 * que entre sin tocar la lista si el backend lo agrega.
 *
 * Con red, la pantalla sigue mostrando todo: el recorte aplica solo a la copia
 * persistida (`persistSelect`).
 */
export const MATRICULA_OFFLINE_FIELDS = [
  "id",
  "documentType",
  "documentNumber",
  "firstName",
  "lastName",
  "institution",
  "campus",
  "shift",
  "educationLevel",
  "grade",
  "group",
  "status",
  "enrollmentDate",
] as const satisfies readonly (keyof Matricula | "documentType")[]

export const matriculaListaMeta = () => listaBlancaMeta(MATRICULA_OFFLINE_FIELDS)

/**
 * Vista por defecto de la pantalla (sin filtros, primera página, sin orden):
 * la baja "Preparar sin conexión" con esta misma key. El backend ya acota la
 * lista a los periodos (sedes) del usuario (`fn_periodo_usuario_periodos`).
 */
export const MATRICULA_LISTA_POR_DEFECTO: UseMatriculaQueryParams = {
  filters: {},
  sorting: [],
  pageIndex: 0,
  pageSize: 10,
}

export function useMatriculaQuery(params: UseMatriculaQueryParams) {
  return useQuery({
    queryKey: matriculaKeys.lista(params),
    queryFn: () => fetchMatricula(params),
    meta: matriculaListaMeta(),
    // Lo restaurado del equipo es la copia recortada (sin acudiente): con red
    // se vuelve a pedir siempre al montar, para mostrar la lista completa. Sin
    // red el refetch se pausa y se ve lo guardado.
    staleTime: 0,
    placeholderData: (previous) => previous,
  })
}

// Sin red: sede, jornada, grado y grupo se filtran en el equipo sobre la lista guardada (los
// mismos campos que muestra la tabla). Estado, período, tipo y los demás no: la fila guardada no
// trae con qué compararlos con fidelidad.
registrarFiltrosLocales(matriculaKeys.lista(undefined).slice(0, -1), {
  campus: igualA("campus"),
  shift: igualA("shift"),
  grade: igualA("grade"),
  group: igualA("group"),
})
