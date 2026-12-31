import type { EstadoReporte } from "@/features/configuracion-reportes/api/types-reportes-externos"

/**
 * Reportes externos y Parámetros de calidad (R.3; sso V830.23 y V830.24) con los datos del prototipo: SIMPADE ·
 * Caracterización en Borrador, SIMAT · Matrícula 2026.1 a 2026.3 y las versiones 2026.1, 2027.1 y 2027.2 de calidad.
 */

/** pk de `UNIDAD_REPORTE` y `FORMATO_ARCHIVO_REPORTE` en `select-catalog.ts` (base 9600 y 9610). */
export const UNIDADES_REPORTE_MOCK = [
  { pk: 9600, valor: "ESTUDIANTE", nombre: "Estudiante" },
  { pk: 9601, valor: "MATRICULA", nombre: "Matrícula" },
  { pk: 9602, valor: "ESTABLECIMIENTO", nombre: "Establecimiento" },
]
export const FORMATOS_ARCHIVO_MOCK = [
  { pk: 9610, valor: "EXCEL", nombre: "Excel" },
  { pk: 9611, valor: "CSV", nombre: "CSV" },
  { pk: 9612, valor: "TXT", nombre: "TXT" },
]

/** Valor de una Lista de Valores con su Código oficial (Administración del Sistema, Sección 2.2). */
export interface ValorListaMock {
  pk: number
  nombre: string
  codigo: string | null
}

export interface DatoPlataformaMock {
  pk: number
  unidad: number
  campo: string
  nombre: string
  sensible: boolean
  /** Solo los datos de una Lista de Valores llevan equivalencias. */
  valores: ValorListaMock[] | null
}

const valores = (pares: [string, string | null][], base: number): ValorListaMock[] =>
  pares.map(([nombre, codigo], i) => ({ pk: base + i, nombre, codigo }))

const TIPOS_DOCUMENTO = valores(
  [
    ["Registro civil", "RC"],
    ["Tarjeta de identidad", "TI"],
    ["Cédula de ciudadanía", "CC"],
    ["Cédula de extranjería", "CE"],
    ["Pasaporte", null],
    ["Permiso por protección temporal", null],
  ],
  700,
)
const TIPOS_VIVIENDA = valores(
  [
    ["Casa", "1"],
    ["Apartamento", "2"],
    ["Cuarto", "3"],
    ["Otra", null],
    ["Sin información", null],
  ],
  720,
)
const JORNADAS = valores(
  [
    ["Mañana", "2"],
    ["Tarde", "3"],
    ["Única", "6"],
  ],
  740,
)

export const datosPlataformaDb: DatoPlataformaMock[] = [
  { pk: 1, unidad: 9600, campo: "tipo_documento", nombre: "Tipo de documento", sensible: false, valores: TIPOS_DOCUMENTO },
  { pk: 2, unidad: 9600, campo: "numero_documento", nombre: "Número de documento", sensible: false, valores: null },
  { pk: 3, unidad: 9600, campo: "fecha_nacimiento", nombre: "Fecha de nacimiento", sensible: false, valores: null },
  { pk: 4, unidad: 9600, campo: "tipo_vivienda", nombre: "Tipo de vivienda", sensible: false, valores: TIPOS_VIVIENDA },
  { pk: 11, unidad: 9601, campo: "tipo_documento", nombre: "Tipo de documento", sensible: false, valores: TIPOS_DOCUMENTO },
  { pk: 12, unidad: 9601, campo: "numero_documento", nombre: "Número de documento", sensible: false, valores: null },
  { pk: 13, unidad: 9601, campo: "fecha_nacimiento", nombre: "Fecha de nacimiento", sensible: false, valores: null },
  { pk: 14, unidad: 9601, campo: "jornada", nombre: "Jornada", sensible: false, valores: JORNADAS },
  { pk: 15, unidad: 9601, campo: "fecha_matricula", nombre: "Fecha de matrícula", sensible: false, valores: null },
  { pk: 21, unidad: 9602, campo: "codigo_dane", nombre: "Código DANE", sensible: false, valores: null },
  { pk: 22, unidad: 9602, campo: "nombre_establecimiento", nombre: "Nombre del establecimiento", sensible: false, valores: null },
]

export interface ColumnaMock {
  pk: number
  orden: number
  encabezado: string
  dato: number
  formato: string | null
  obligatorio: boolean
  /** Código asignado en la columna (pk del valor → código): manda sobre el Código oficial. */
  codigos: Record<number, string>
}

export interface ReporteExternoMock {
  pk: number
  codigo: string
  nombre: string
  sistemaDestino: string
  unidad: number
  formato: number
  periodicidad: string | null
  vigenteDesde: string | null
  version: string
  estado: EstadoReporte
  /** Un reporte que ya se generó no se elimina (se inactiva). */
  generado: boolean
  columnas: ColumnaMock[]
}

let siguienteColumna = 100
const columna = (orden: number, encabezado: string, dato: number, formato: string | null, obligatorio: boolean, codigos: Record<number, string> = {}): ColumnaMock => ({
  pk: ++siguienteColumna,
  orden,
  encabezado,
  dato,
  formato,
  obligatorio,
  codigos,
})

export const nuevoPkColumna = () => ++siguienteColumna

const columnasSimat = () => [
  columna(1, "TIPO_DOC", 11, null, true),
  columna(2, "NUM_DOC", 12, null, true),
  columna(3, "FEC_NAC", 13, "AAAA-MM-DD", true),
  columna(4, "JORNADA", 14, null, true),
]

export const reportesExternosDb: ReporteExternoMock[] = [
  {
    pk: 1,
    codigo: "SIMPADE_CARACTERIZACION",
    nombre: "SIMPADE · Caracterización",
    sistemaDestino: "SIMPADE",
    unidad: 9600,
    formato: 9610,
    periodicidad: "Anual, con corte al 30 de abril",
    vigenteDesde: "2027-01-01",
    version: "2027.1",
    estado: "BORRADOR",
    generado: false,
    columnas: [
      columna(1, "TIPO_DOC", 1, null, true),
      columna(2, "NUM_DOC", 2, null, true),
      columna(3, "FEC_NAC", 3, "AAAA-MM-DD", true),
      // «Otra» con código asignado en la columna; «Sin información» queda Sin equivalencia.
      columna(4, "TIPO_VIV", 4, null, false, { 723: "9" }),
    ],
  },
  {
    pk: 2,
    codigo: "SIMAT_MATRICULA",
    nombre: "SIMAT · Matrícula",
    sistemaDestino: "SIMAT",
    unidad: 9601,
    formato: 9610,
    periodicidad: "Anual, con corte al 30 de abril",
    vigenteDesde: "2026-07-01",
    version: "2026.2",
    estado: "ACTIVO",
    generado: true,
    columnas: columnasSimat(),
  },
  {
    pk: 3,
    codigo: "SIMAT_MATRICULA",
    nombre: "SIMAT · Matrícula",
    sistemaDestino: "SIMAT",
    unidad: 9601,
    formato: 9610,
    periodicidad: "Anual, con corte al 30 de abril",
    vigenteDesde: "2026-01-01",
    version: "2026.1",
    estado: "INACTIVO",
    generado: true,
    columnas: columnasSimat(),
  },
  {
    pk: 4,
    codigo: "SIMAT_MATRICULA",
    nombre: "SIMAT · Matrícula",
    sistemaDestino: "SIMAT",
    unidad: 9601,
    formato: 9610,
    periodicidad: "Anual, con corte al 30 de abril",
    vigenteDesde: "2027-01-01",
    version: "2026.3",
    estado: "BORRADOR",
    generado: false,
    columnas: columnasSimat(),
  },
]

export interface CorteCalidadMock {
  nombre: string
  mes: number
  dia: number
}

export interface EdadCalidadMock {
  grado: number
  edad_minima: number
  edad_maxima: number
}

export interface CicloCalidadMock {
  grado: number
  edad_minima: number
}

export interface VersionCalidadMock {
  pk: number
  version: string
  vigenteDesde: string | null
  estado: EstadoReporte
  umbral: number | null
  cortes: CorteCalidadMock[]
  edades: EdadCalidadMock[]
  ciclos: CicloCalidadMock[]
}

/** pk de `GRADOS` en `select-catalog.ts`: pk = VALOR + 1 (Transición 1, Sexto 7, Undécimo 12, Ciclo 21 → 22). */
const gradoPk = (valor: number) => valor + 1

const CORTES_CALIDAD: CorteCalidadMock[] = [
  { nombre: "Corte de abril", mes: 4, dia: 30 },
  { nombre: "Corte de julio", mes: 7, dia: 31 },
  { nombre: "Corte de noviembre", mes: 11, dia: 30 },
]
const EDADES_CALIDAD: EdadCalidadMock[] = [
  { grado: gradoPk(0), edad_minima: 4, edad_maxima: 7 },
  { grado: gradoPk(1), edad_minima: 5, edad_maxima: 9 },
  { grado: gradoPk(6), edad_minima: 10, edad_maxima: 14 },
  { grado: gradoPk(11), edad_minima: 15, edad_maxima: 19 },
]
const CICLOS_CALIDAD: CicloCalidadMock[] = [
  { grado: gradoPk(21), edad_minima: 13 },
  { grado: gradoPk(22), edad_minima: 14 },
  { grado: gradoPk(23), edad_minima: 15 },
]

const copia = <T extends object>(lista: T[]) => lista.map((x) => ({ ...x }))

export const versionesCalidadDb: VersionCalidadMock[] = [
  { pk: 10, version: "2026.1", vigenteDesde: "2026-01-01", estado: "INACTIVO", umbral: 5, cortes: copia(CORTES_CALIDAD), edades: copia(EDADES_CALIDAD), ciclos: copia(CICLOS_CALIDAD) },
  { pk: 11, version: "2027.1", vigenteDesde: "2027-01-01", estado: "ACTIVO", umbral: 5, cortes: copia(CORTES_CALIDAD), edades: copia(EDADES_CALIDAD), ciclos: copia(CICLOS_CALIDAD) },
  { pk: 12, version: "2027.2", vigenteDesde: "2027-03-01", estado: "BORRADOR", umbral: 5, cortes: copia(CORTES_CALIDAD), edades: copia(EDADES_CALIDAD), ciclos: copia(CICLOS_CALIDAD) },
]

/** Siguiente número año.N, consecutivo a la versión más nueva (2026.3 sigue a 2026.2). */
export function siguienteVersion(versiones: readonly string[]): string {
  const [anio, n] = versiones
    .map((v) => v.split(".").map(Number) as [number, number])
    .sort((a, b) => b[0] - a[0] || b[1] - a[1])[0] ?? [new Date().getFullYear(), 0]
  return `${anio}.${n + 1}`
}
