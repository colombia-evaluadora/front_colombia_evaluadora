import type { PestanaDocumento } from "@/features/configuracion-reportes/api/types"

/** Funcionario del establecimiento de ejemplo: `protegido` es el que fija Establecimiento (Rector(a) y Secretario(a)). */
export interface FuncionarioMock {
  id: number
  nombre: string
  documento: string
  protegido: boolean
}

export const funcionariosDocumentosDb: FuncionarioMock[] = [
  { id: 11, nombre: "Martha Lucía Pardo Gómez", documento: "51234567", protegido: true },
  { id: 12, nombre: "Gloria Inés Mantilla Ardila", documento: "52345678", protegido: true },
  { id: 13, nombre: "Sandra Rojas Gil", documento: "53456789", protegido: false },
  { id: 14, nombre: "Carlos Pérez Ruiz", documento: "79123456", protegido: false },
  { id: 15, nombre: "Luis Fernando Ortega", documento: "80234567", protegido: false },
  { id: 16, nombre: "Ana María Cifuentes", documento: "41345678", protegido: false },
]

export const FUNCIONARIO_POR_CARGO: Record<string, number> = { RECTOR: 11, SECRETARIO: 12 }

export interface CampoMock {
  etiqueta: string
  obligatorio: boolean
}

export interface FirmanteMock {
  orden: number
  cargo: string
  cargo_mostrado: string
  fk_funcionario: number | null
}

export interface EncargadoMock {
  cargo: string
  fk_funcionario: number
  cargo_mostrado: string
  desde: string
  hasta: string
}

export interface ModeloMock {
  id: number
  nombre: string
  predeterminado: boolean
  activo: boolean
}

export interface OpcionBaseMock {
  codigo: string
  etiqueta: string
  defecto: boolean
  enfoque: "EVALUATIVO" | "FORMATIVO" | null
}

/** Lista de valores de la numeración (`TLISTA_VALOR`): el valor que el back compara y el nombre que se muestra. */
export const LIBRO_NUEVO_CADA_MOCK = [
  { valor: "PERIODO_ACADEMICO", nombre: "Período Académico" },
  { valor: "GRADO", nombre: "Grado" },
  { valor: "NUNCA", nombre: "Nunca" },
]
export const REINICIO_NUMERACION_MOCK = [
  { valor: "CADA_ANIO_LECTIVO", nombre: "Cada año lectivo" },
  { valor: "CONTINUO", nombre: "Continuo" },
]

export type NumeracionBaseMock =
  | { tipo: "LIBRO"; libro: number; folio: number; ultimoFolio: number | null; libroNuevoCada: string }
  | { tipo: "NUMERO"; numero: number; ultimoNumero: number | null; ultimoTexto: string | null; prefijo: string; reinicio: string }

/** Cómo el catálogo de la base define cada documento: qué pestañas admite y con qué texto, campos, firmas, presentación, numeración y opciones arranca. */
export interface DefinicionDocumentoMock {
  pestanas: PestanaDocumento[]
  texto?: { base: string; campos: CampoMock[]; provisional?: boolean }
  firmas?: { fijas: boolean; firmantes: FirmanteMock[] }
  presentacion?: { margenes: boolean; margenBase: number; modelos: ModeloMock[] }
  numeracion?: NumeracionBaseMock
  opciones?: OpcionBaseMock[]
}

const institucional: ModeloMock = { id: 1, nombre: "Institucional", predeterminado: true, activo: true }
const clasico: ModeloMock = { id: 2, nombre: "Clásico", predeterminado: false, activo: true }
const retirado: ModeloMock = { id: 3, nombre: "Retirado", predeterminado: false, activo: false }

const opcion = (codigo: string, etiqueta: string, defecto: boolean, enfoque: OpcionBaseMock["enfoque"] = null): OpcionBaseMock => ({
  codigo,
  etiqueta,
  defecto,
  enfoque,
})

const OPCIONES_REPORTE_UNIDAD: OpcionBaseMock[] = [
  opcion("FECHAS_PLANEACION", "Fechas de planeación", true),
  opcion("OBJETIVOS_ESPECIFICOS", "Objetivos específicos", true),
  opcion("ESTRUCTURA", "Estructura de la unidad o el proyecto", true),
  opcion("DBA_PROPOSITOS", "DBA o Propósitos, con sus Evidencias o Imprescindibles", true),
  opcion("FORMA_CALCULO_NOTA_MAXIMA", "Forma de cálculo y Nota máxima", true, "EVALUATIVO"),
  opcion("RUBRICAS", "Rúbricas: solo los criterios que usan sus actividades", true, "EVALUATIVO"),
  opcion("TABLA_ACTIVIDADES", "Tabla de actividades o experiencias planeadas", true),
  opcion("FICHA_PLANEACION", "Ficha de planeación de cada actividad o experiencia", true),
  opcion("RECURSOS_MATERIALES", "Recursos y materiales", true),
  opcion("ADAPTACIONES", "Adaptaciones", false),
  opcion("RESULTADOS_ESTUDIANTE", "Resultados por estudiante", true, "EVALUATIVO"),
  opcion("REGISTRO_NARRATIVO", "Registro narrativo por niño", true, "FORMATIVO"),
  opcion("EVIDENCIAS", "Evidencias: fotos y archivos", true, "FORMATIVO"),
  opcion("OBSERVACIONES", "Observaciones", true),
]

const rector: FirmanteMock = {
  orden: 1,
  cargo: "RECTOR",
  cargo_mostrado: "Rectora",
  fk_funcionario: null,
}
const secretario: FirmanteMock = {
  orden: 2,
  cargo: "SECRETARIO",
  cargo_mostrado: "Secretaria",
  fk_funcionario: null,
}

const campos = (...etiquetas: string[]): CampoMock[] => etiquetas.map((e) => ({ etiqueta: e, obligatorio: false }))
const obligatorios = (lista: CampoMock[], ...etiquetas: string[]): CampoMock[] =>
  lista.map((c) => (etiquetas.includes(c.etiqueta) ? { ...c, obligatorio: true } : c))

const CAMPOS_CONSTANCIA = obligatorios(
  campos(
    "Establecimiento",
    "Estudiante",
    "Documento del estudiante",
    "Grado",
    "Nivel de enseñanza",
    "Grupo",
    "Jornada",
    "Sede",
    "Año",
    "Dirigida a",
    "Fecha de expedición",
  ),
  "Estudiante",
  "Documento del estudiante",
)

const CAMPOS_GENERALES = obligatorios(campos("Establecimiento", "Estudiante", "Documento del estudiante", "Grado", "Año"), "Estudiante")

export const TEXTO_BASE_CONSTANCIA =
  "El Rector(a) y el Secretario(a) de [Establecimiento] certifican que [Estudiante], identificado(a) con [Documento del estudiante], se encuentra matriculado(a) y cursando el grado [Grado] de [Nivel de enseñanza], grupo [Grupo], en la jornada [Jornada] de la sede [Sede], en el año lectivo [Año]."

/**
 * Muestra de las definiciones por documento (pk de `documentosBaseDb`): una de texto y firmas editables (1), una de firmas
 * fijas (8, 12 a 15, Regla 3), una sin Texto (5), una sin Firmas (4) y, para el resto, texto y firmas editables.
 */
export const definicionesDocumentosDb: Record<number, DefinicionDocumentoMock> = {
  1: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "NUMERACION", "OPCIONES"],
    texto: { base: TEXTO_BASE_CONSTANCIA, campos: CAMPOS_CONSTANCIA },
    firmas: { fijas: false, firmantes: [rector, secretario] },
    presentacion: { margenes: true, margenBase: 20, modelos: [] },
    numeracion: { tipo: "NUMERO", numero: 13, ultimoNumero: 12, ultimoTexto: "CE-2027-0012", prefijo: "CE", reinicio: "CADA_ANIO_LECTIVO" },
    opciones: [opcion("PORTAL", "Constancia de estudio en el portal", false)],
  },
  3: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "NUMERACION"],
    texto: {
      base: "[Establecimiento] registra las calificaciones finales de [Estudiante], identificado(a) con [Documento del estudiante], del grado [Grado] en el año [Año].",
      campos: obligatorios(campos("Establecimiento", "Estudiante", "Documento del estudiante", "Grado", "Año"), "Estudiante"),
    },
    firmas: { fijas: false, firmantes: [rector, secretario] },
    presentacion: { margenes: true, margenBase: 20, modelos: [clasico, institucional, retirado] },
    numeracion: { tipo: "LIBRO", libro: 5, folio: 65, ultimoFolio: 64, libroNuevoCada: "PERIODO_ACADEMICO" },
  },
  4: {
    presentacion: { margenes: false, margenBase: 20, modelos: [institucional, clasico] },
    pestanas: ["TEXTO", "PRESENTACION"],
    texto: {
      base: "Este carné identifica a [Estudiante] como estudiante de [Establecimiento] en el año [Año]. Si lo encuentra, entréguelo en la institución.",
      campos: obligatorios(campos("Establecimiento", "Estudiante", "Año"), "Estudiante"),
      provisional: true,
    },
  },
  5: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES"],
    texto: {
      base: "[Establecimiento] entrega a [Estudiante], identificado(a) con [Documento del estudiante], el informe de período del grado [Grado] del año [Año].",
      campos: CAMPOS_GENERALES,
    },
    firmas: {
      fijas: false,
      firmantes: [
        {
          orden: 1,
          cargo: "RESPONSABLE_GRUPO",
          cargo_mostrado: "Director de grupo",
          fk_funcionario: null,
        },
        {
          orden: 2,
          cargo: "COORDINADOR",
          cargo_mostrado: "Coordinadora académica",
          fk_funcionario: 13,
        },
      ],
    },
    presentacion: { margenes: true, margenBase: 20, modelos: [] },
    opciones: [
      opcion("FOTO_ESTUDIANTE", "Foto del estudiante", false),
      opcion("PUESTO", "Puesto", true),
      opcion("LISTADO_COMPORTAMIENTOS", "Listado de comportamientos", true),
      opcion("RECONOCIMIENTOS", "Reconocimientos", true),
    ],
  },
  6: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES"],
    texto: {
      base: "[Establecimiento] entrega a [Estudiante], identificado(a) con [Documento del estudiante], el informe final del grado [Grado] del año [Año].",
      campos: CAMPOS_GENERALES,
    },
    firmas: { fijas: false, firmantes: [rector, secretario] },
    presentacion: { margenes: true, margenBase: 20, modelos: [] },
    opciones: [
      opcion("FOTO_ESTUDIANTE", "Foto del estudiante", false),
      opcion("PUESTO", "Puesto", true),
    ],
  },
  7: {
    pestanas: ["OPCIONES"],
    opciones: OPCIONES_REPORTE_UNIDAD,
  },
  8: {
    presentacion: { margenes: true, margenBase: 20, modelos: [institucional] },
    numeracion: { tipo: "NUMERO", numero: 128, ultimoNumero: 127, ultimoTexto: "127", prefijo: "", reinicio: "CONTINUO" },
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "NUMERACION"],
    texto: {
      base: "[Establecimiento] confiere a [Estudiante], identificado(a) con [Documento del estudiante], el título de [Título otorgado], según el acta [Acta].",
      campos: obligatorios(
        campos("Establecimiento", "Estudiante", "Documento del estudiante", "Título otorgado", "Acta"),
        "Estudiante",
        "Documento del estudiante",
        "Título otorgado",
        "Acta",
      ),
    },
    firmas: { fijas: true, firmantes: [rector, secretario] },
  },
  // Firmas fijas (Regla 3): Acta de graduación, certificados de estudios y Observador del estudiante.
  12: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION"],
    texto: {
      base: "En [Establecimiento], el Rector(a) y el Secretario(a) dan fe de que [Estudiante], identificado(a) con [Documento del estudiante], recibió el título de [Título otorgado] en el año [Año], según el acta [Acta].",
      campos: obligatorios(campos("Establecimiento", "Estudiante", "Documento del estudiante", "Título otorgado", "Año", "Acta"), "Estudiante", "Acta"),
    },
    firmas: { fijas: true, firmantes: [rector, secretario] },
    presentacion: { margenes: true, margenBase: 20, modelos: [] },
  },
  13: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "NUMERACION"],
    texto: {
      base: "El Rector(a) y el Secretario(a) de [Establecimiento] certifican que [Estudiante], identificado(a) con [Documento del estudiante], cursó y aprobó el Bachillerato Básico en el año [Año].",
      campos: CAMPOS_GENERALES,
    },
    firmas: { fijas: true, firmantes: [rector, secretario] },
    presentacion: { margenes: true, margenBase: 20, modelos: [] },
    numeracion: { tipo: "NUMERO", numero: 342, ultimoNumero: 341, ultimoTexto: "BB-341", prefijo: "BB", reinicio: "CONTINUO" },
  },
  14: {
    pestanas: ["TEXTO", "FIRMAS"],
    texto: {
      base: "El Rector(a) y el Secretario(a) de [Establecimiento] certifican que [Estudiante], identificado(a) con [Documento del estudiante], cursó el grado Transición del nivel Preescolar en el año [Año].",
      campos: CAMPOS_GENERALES,
    },
    firmas: { fijas: true, firmantes: [rector, secretario] },
  },
  15: {
    pestanas: ["TEXTO", "FIRMAS"],
    texto: {
      base: "Observador de [Estudiante], identificado(a) con [Documento del estudiante], del grado [Grado] en [Establecimiento], año [Año].",
      campos: CAMPOS_GENERALES,
    },
    firmas: {
      fijas: true,
      firmantes: [{ orden: 1, cargo: "RESPONSABLE_GRUPO", cargo_mostrado: "Director de grupo", fk_funcionario: null }],
    },
  },
}

export const definicionGeneral: DefinicionDocumentoMock = {
  pestanas: ["TEXTO", "FIRMAS"],
  texto: {
    base: "[Establecimiento] hace constar que [Estudiante], identificado(a) con [Documento del estudiante], cursa el grado [Grado] en el año [Año].",
    campos: CAMPOS_GENERALES,
  },
  firmas: { fijas: false, firmantes: [rector] },
}

/** Lo que un establecimiento ajustó de un documento: lo que no está sigue como la plantilla base. */
export interface AjusteDetalleMock {
  texto?: string
  firmantes?: FirmanteMock[]
  encargados?: EncargadoMock[]
  presentacion?: { marcaAgua: number | null; margenMm: number | null; fkModelo: number | null }
  numeracion?: Partial<Record<"libro" | "folio" | "libroNuevoCada" | "numero" | "prefijo" | "reinicio", number | string>>
  opciones?: Record<string, boolean>
}

/** Archivos subidos como marca de agua en la sesión del mock (`pk_tarchivo` → nombre). */
export const archivosMarcaAguaDb: Record<number, string> = {}

export const ajustesDetalleDb: Record<number, Record<number, AjusteDetalleMock>> = {
  1: {
    1: {
      encargados: [
        {
          cargo: "RECTOR",
          fk_funcionario: 14,
          cargo_mostrado: "Rector encargado",
          desde: "2026-12-01",
          hasta: "2027-12-31",
        },
      ],
    },
  },
}

export function restablecerDetalleDb(establecimiento: number, documento: number) {
  if (ajustesDetalleDb[establecimiento]) delete ajustesDetalleDb[establecimiento][documento]
}
