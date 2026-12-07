import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { crearXlsx } from "@/features/coverage/matricula/lib/xlsx-simple"

/** Importaciones de la vista Matrícula (C.1.IMP). Contratos en docs/matricula/pendientes-back.md (tarea 31). */
export type TipoImportacion = "MATRICULAS" | "BARRERAS" | "SIMAT"

export const TIPO_IMPORTACION_SLUG = {
  matriculas: "MATRICULAS",
  barreras: "BARRERAS",
  simat: "SIMAT",
} as const satisfies Record<string, TipoImportacion>
export type SlugImportacion = keyof typeof TIPO_IMPORTACION_SLUG

export const TITULO_IMPORTACION: Record<TipoImportacion, string> = {
  MATRICULAS: "Importar matrículas",
  BARRERAS: "Importar estudiantes con barreras",
  SIMAT: "Cargar matrícula contratada del SIMAT",
}

export const NOMBRE_TIPO_IMPORTACION: Record<TipoImportacion, string> = {
  MATRICULAS: "Matrículas",
  BARRERAS: "Estudiantes con barreras",
  SIMAT: "Matrícula contratada del SIMAT",
}

export interface Importacion {
  id: number
  fecha: string
  tipo: TipoImportacion
  archivo: string
  usuario: string
  filas: number
  /** Null en la carga del SIMAT: no crea ni actualiza matrículas. */
  creadas: number | null
  actualizadas: number | null
  errores: number
}

export interface PeriodoImportacion {
  clave: string
  nombre: string
}

/** Resultado de una fila en la validación previa. */
export type ResultadoFila =
  | "NUEVO"
  | "SIN_CAMBIOS"
  | "CON_DIFERENCIAS"
  | "CON_ERROR"
  | "CONCUERDA"
  | "DISCORDANTE"
  | "SOLO_SIMAT"
  | "SOLO_PLATAFORMA"

export interface FilaValidacion {
  fila: number | null
  documento: string
  estudiante: string
  resultado: ResultadoFila
  detalle: string | null
  advertencia: string | null
  /** Solo en barreras, para quien ve información sensible. */
  condicion?: string | null
  /** Solo en la carga del SIMAT. */
  segunSimat?: string | null
  segunPlataforma?: string | null
}

/** Una diferencia por dato: lo de la plataforma frente a lo del archivo. */
export interface Diferencia {
  id: string
  documento: string
  estudiante: string
  dato: string
  enPlataforma: string
  enArchivo: string
}

export interface Validacion {
  id: number
  tipo: TipoImportacion
  archivo: string
  tamanoBytes: number
  columnasIgnoradas: string[]
  /** Cantidad por resultado; las cuatro primeras suman las filas del archivo. */
  resumen: Partial<Record<ResultadoFila, number>>
  conAdvertencia: number
  filas: FilaValidacion[]
  diferencias: Diferencia[]
  /** False para los roles territoriales en barreras: sin condición ni revisión (C.1.IMP.9a). */
  veSensible: boolean
}

export interface ResultadoImportacion {
  creadas: number
  actualizadas: number
  sinCambios: number
  rechazadas: number
  /** Solo SIMAT. */
  concuerdan?: number
  discordantes?: number
  soloSimat?: number
  soloPlataforma?: number
  fecha?: string
}

const BASE = "/cobertura-academica/matricula/importaciones"

export const importacionesKeys = {
  all: ["matricula-importaciones"] as const,
  lista: () => [...importacionesKeys.all, "lista"] as const,
  periodos: () => [...importacionesKeys.all, "periodos"] as const,
}

const datos = <T,>(r: { datos: T }) => r.datos

export function useImportacionesQuery() {
  return useQuery({
    queryKey: importacionesKeys.lista(),
    queryFn: async () => datos(await evalCol.getRow<{ datos: Importacion[] }>(BASE)),
  })
}

export function usePeriodosImportacionQuery(enabled: boolean) {
  return useQuery({
    queryKey: importacionesKeys.periodos(),
    enabled,
    queryFn: async () =>
      datos(await evalCol.getRow<{ datos: PeriodoImportacion[] }>(`${BASE}/periodos`)),
  })
}

/** Lee el archivo sin guardar nada (paso 2). El back rechaza con 400 si falta una columna obligatoria. */
export function useValidarImportacion() {
  return useMutation({
    mutationFn: async (v: { tipo: TipoImportacion; periodo: string | null; archivo: File }) => {
      const r = await postMultipart<{ rows: { datos: Validacion }[] } | { datos: Validacion }>(
        `/eval-col${BASE}/validar`,
        { TIPO: v.tipo, PERIODO: v.periodo },
        { ARCHIVO: v.archivo },
      )
      return "rows" in r ? r.rows[0].datos : r.datos
    },
  })
}

/** Aplica la importación con la decisión de cada diferencia (Plataforma o Archivo). No se deshace. */
export function useConfirmarImportacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: number; delArchivo: string[] }) =>
      datos(
        await evalCol.postRow<{ datos: ResultadoImportacion }>(`${BASE}/${v.id}/confirmar`, {
          DIFERENCIAS_ARCHIVO: JSON.stringify(v.delArchivo),
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: importacionesKeys.all }),
  })
}

// El back devuelve datos (V789: fn_importacion_plantilla y fn_importacion_errores) y el
// archivo se arma aqui: .csv con «;» y BOM, que Excel en español abre con tildes y columnas.
const celdaCsv = (v: unknown) => {
  const t = v == null ? "" : String(v)
  return /[;"\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t
}

function descargarCsv(nombre: string, filas: unknown[][]) {
  const texto = "\uFEFF" + filas.map((f) => f.map(celdaCsv).join(";")).join("\r\n") + "\r\n"
  const href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = href
  a.download = nombre
  a.click()
  URL.revokeObjectURL(href)
}

const normalizarEncabezado = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[\s_]+/g, " ").trim()

/** Valores del renglón de ejemplo, en el formato del Anexo 6A del SIMAT. */
const EJEMPLO_PLANTILLA: Record<string, string> = {
  "ANO DE REPORTE INFORMACION": "2026",
  "CODIGO MUNICIPIO O DISTRITO": "13001",
  "CODIGO DANE INSTITUCION EDUCATIVA": "113001000001",
  "CODIGO SEDE": "11300100000101",
  "CONSECUTIVO DE LA SEDE": "01",
  "TIPO DE DOCUMENTO": "TI",
  // No es un documento válido: si el renglón se sube sin borrarlo, sale «Con error» y no se importa.
  "NUMERO DE DOCUMENTO": "EJEMPLO-BORRAR",
  "APELLIDO 1": "PEREZ",
  "APELLIDO 2": "GOMEZ",
  "NOMBRE 1": "ANA",
  "NOMBRE 2": "MARIA",
  "DIRECCION RESIDENCIA": "CALLE 10 # 5-20",
  "TELEFONO DE UBICACION": "3001234567",
  "ESTRATO SOCIOECONOMICO DEL ALUMNO": "1",
  "FECHA DE NACIMIENTO": "2012-03-15",
  GENERO: "F",
  JORNADA: "MAÑANA",
  GRADO: "8",
  "GRUPO/CURSO": "801",
  GRUPO: "801",
  METODOLOGIA: "TRADICIONAL",
  REPITENTE: "N",
  "NUEVO EN LA INSTITUCION EDUCATIVA": "N",
}

export async function descargarPlantilla(tipo: TipoImportacion) {
  const { archivo, columnas } = datos(
    await evalCol.getRow<{ datos: { archivo: string; columnas: string[] } }>(`${BASE}/plantilla/${tipo}`),
  )
  const ejemplo = columnas.map((c) => EJEMPLO_PLANTILLA[normalizarEncabezado(c)] ?? "")
  const href = URL.createObjectURL(crearXlsx([columnas, ejemplo]))
  const a = document.createElement("a")
  a.href = href
  a.download = archivo.replace(/\.csv$/i, "") + ".xlsx"
  a.click()
  URL.revokeObjectURL(href)
}

export interface FilaError {
  fila: number | null
  documento: string
  estudiante: string
  motivo: string
}

export async function descargarErrores(id: number) {
  const filas = datos(await evalCol.getRow<{ datos: FilaError[] }>(`${BASE}/${id}/errores`))
  descargarCsv(`errores-importacion-${id}.csv`, [
    ["Fila", "Número de documento", "Estudiante", "Motivo"],
    ...filas.map((f) => [f.fila, f.documento, f.estudiante, f.motivo]),
  ])
}
