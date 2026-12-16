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

/** Cómo el catálogo de la base define cada documento: qué pestañas admite y con qué texto, campos y firmas arranca. */
export interface DefinicionDocumentoMock {
  pestanas: PestanaDocumento[]
  texto?: { base: string; campos: CampoMock[]; provisional?: boolean }
  firmas?: { fijas: boolean; firmantes: FirmanteMock[] }
}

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
 * fijas (8, Regla 3), una sin Texto (5), una sin Firmas (4) y, para el resto, texto y firmas editables.
 */
export const definicionesDocumentosDb: Record<number, DefinicionDocumentoMock> = {
  1: {
    pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES"],
    texto: { base: TEXTO_BASE_CONSTANCIA, campos: CAMPOS_CONSTANCIA },
    firmas: { fijas: false, firmantes: [rector, secretario] },
  },
  4: {
    pestanas: ["TEXTO", "PRESENTACION"],
    texto: {
      base: "Este carné identifica a [Estudiante] como estudiante de [Establecimiento] en el año [Año]. Si lo encuentra, entréguelo en la institución.",
      campos: obligatorios(campos("Establecimiento", "Estudiante", "Año"), "Estudiante"),
      provisional: true,
    },
  },
  5: {
    pestanas: ["FIRMAS", "PRESENTACION", "OPCIONES"],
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
  },
  8: {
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
}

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
