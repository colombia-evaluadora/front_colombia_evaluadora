import { useContext } from "react"
import { useQuery } from "@tanstack/react-query"

import { selectCategoryQueryOptions, type SelectCategoryRow } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { MatriculaStatus } from "@/features/coverage/matricula/api/types/matricula"
import { CatalogosFijosContext } from "@/features/coverage/matricula/api/query/catalogos-fijos"

export const MATRICULA_CATALOG_CATEGORIA = {
  talento: "TALENTO",
  estrato: "ESTRATO",
  sisben: "SISBEN",
  situacionAnioAnterior: "SIT_ACAD_ANO_ANT",
  condicionAnioAnterior: "CON_ALUM_ANO_ANT",
  poblacionVictima: "POB_VICT_CONF",
  fuenteRecursos: "FUENTE_DE_RECURSO",
  parentesco: "PARENTESCO",
  zona: "ZONA",
  nivelEducativo: "NIVEL_ESTUDIO",
  estadoCivil: "ESTADO_CIVIL",
  tipoEmpleo: "TIPO_EMPLEO",
  frecuenciaDomicilio: "FRECUENCIA_DOMICILIO",
  tipoDocumento: "TIPO_DOCUMENTO",
  genero: "GENERO",
  // Lo que guarda el grupo (TGRUPO.FK_TLV_MODELO_PEDAGOGICO) y filtra fn_matricula_listar.
  metodologia: "MODELO_PEDAGOGICO",
  internado: "INTERNADO",
  pais: "PAIS",
  lenguaMaterna: "LENGUA_MATERNA",
  condicionMigratoria: "CONDICION_MIGRATORIA",
  apoyoAcademico: "APOYO_ACADEMICO_ESPECIAL",
  trastorno: "TRASTORNO_ESPECIFICO",
  grupoSanguineo: "GRUPO_SANGUINEO",
  srpa: "SITUACION_SRPA",
  institucionBienestar: "INSTITUCION_BIENESTAR",
  motivoRetiro: "MOTIVO_RETIRO",
} as const

export type MatriculaCatalogKey = keyof typeof MATRICULA_CATALOG_CATEGORIA

export interface MatriculaCatalogOption {
  id: number
  nombre: string
}

function toMatriculaCatalog(rows: SelectCategoryRow[]): MatriculaCatalogOption[] {
  return rows.map((row) => ({ id: row.pk_lista_valor, nombre: row.nombre }))
}

/** Con `CatalogosFijosContext` arriba no consulta: usa el catálogo que trae la pantalla. */
export function useMatriculaCatalogQuery(key: MatriculaCatalogKey) {
  const fijos = useContext(CatalogosFijosContext)
  const query = useQuery({
    ...selectCategoryQueryOptions(MATRICULA_CATALOG_CATEGORIA[key]),
    select: toMatriculaCatalog,
    enabled: !fijos,
  })
  return fijos ? { ...query, data: fijos[key] ?? [] } : query
}

export interface MatriculaStatusOption {
  value: MatriculaStatus
  label: string
}

const toMatriculaStatusOptions = (rows: SelectCategoryRow[]): MatriculaStatusOption[] =>
  rows.map((row) => ({ value: row.nombre as MatriculaStatus, label: row.nombre }))

// Estados de la matrícula (Sección 4). La lista trae además valores heredados que ningún proceso asigna.
const ESTADOS_VIGENTES = new Set(["Cursando", "Retirado", "Promovido", "Aprobado", "Reprobado", "Graduado", "Reubicado", "Anulado"])
const toEstadosFiltro = (rows: SelectCategoryRow[]) => toMatriculaStatusOptions(rows.filter((r) => ESTADOS_VIGENTES.has(r.nombre)))

/** Opciones del filtro Estado: solo los estados vigentes. */
export function useEstadosMatriculaFiltroQuery() {
  return useQuery({ ...selectCategoryQueryOptions("ESTADO_MATRICULA"), select: toEstadosFiltro })
}

export function useMatriculaStatusOptionsQuery() {
  return useQuery({ ...selectCategoryQueryOptions("ESTADO_MATRICULA"), select: toMatriculaStatusOptions })
}
