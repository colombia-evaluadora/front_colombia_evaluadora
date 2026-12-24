import { establishmentsRowsDb } from "@/mocks/db/establishments"

import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"
import type {
  AntecedenteMatricula,
  HistorialVinculo,
  SoporteVinculo,
} from "@/features/establishment/institution/api/types/vinculo"

/**
 * Datos de la pestaña Vínculos de participación (E.1.VIN.1 a VIN.2; sso V576).
 * - IE Central (el establecimiento del Rector y del Administrador demo) trae doce vínculos en los tres estados.
 * - Colegio Santa Inés trae dos; IE San José ninguno (estado vacío).
 * Los vínculos semilla los registró otra persona: el Rector los puede Verificar o Rechazar. Los que registre él
 * mismo en la sesión no (Regla 111): el backend lo rechaza con un mensaje.
 */

/** Lista de Valores TIPO_VINCULO_PARTICIPACION (sso V571.1). */
export const TIPOS_VINCULO_MOCK = [
  { pk_lista_valor: 9401, nombre: "Exalumno", valor: "EXALUMNO", accion: null },
  { pk_lista_valor: 9402, nombre: "Persona externa", valor: "PERSONA_EXTERNA", accion: null },
]

/** Sigla por `pk_lista_valor` de TIPO_DOCUMENTO (el catálogo mock va de 1 a 5). */
export const SIGLAS_DOCUMENTO: Record<number, string> = { 1: "RC", 2: "TI", 3: "CC", 4: "CE", 5: "PA" }

export interface PersonaVinculoMock {
  id: number
  tipoDocumentoId: number
  documento: string
  nombre: string
  correo: string | null
  /** Matrícula histórica por establecimiento (antecedente del exalumno). */
  antecedentes: Record<number, AntecedenteMatricula>
}

export interface VinculoMock {
  id: number
  establecimientoId: number
  personaId: number
  tipoId: number
  condicion: string
  alcance: string
  estado: EstadoVinculo
  revisor: string | null
  revisorId: number | null
  revisadoAt: string | null
  motivoRechazo: string | null
  registradoAt: string
  /** Correo de quien lo registró: no puede verificarlo ni rechazarlo (Regla 111). */
  registradoPor: string
  soportes: number[]
  historial: HistorialVinculo[]
}

const establecimientoPorNombre = (nombre: string, respaldo: number) =>
  establishmentsRowsDb.find((e) => e.name === nombre)?.id ?? establishmentsRowsDb[respaldo]?.id ?? 0

export const EE_CENTRAL = establecimientoPorNombre("IE Central", 0)
export const EE_SANTA_INES = establecimientoPorNombre("Colegio Santa Inés", 2)

const EXALUMNO = 9401
const EXTERNA = 9402

export const personasVinculoDb: PersonaVinculoMock[] = [
  { id: 7001, tipoDocumentoId: 3, documento: "1098456321", nombre: "Andrea Milena Rojas Pinto", correo: "andrea.rojas@example.com", antecedentes: { [EE_CENTRAL]: { matriculas: 6, ultimoAnio: "2019", ultimoGrado: "Once" } } },
  { id: 7002, tipoDocumentoId: 3, documento: "1095123987", nombre: "Julián Andrés Mora Díaz", correo: null, antecedentes: { [EE_CENTRAL]: { matriculas: 11, ultimoAnio: "2017", ultimoGrado: "Once" } } },
  { id: 7003, tipoDocumentoId: 3, documento: "63541278", nombre: "Gloria Inés Pabón Ruiz", correo: "gloria.pabon@example.com", antecedentes: {} },
  { id: 7004, tipoDocumentoId: 3, documento: "91234567", nombre: "Hernando Villamizar Cáceres", correo: null, antecedentes: {} },
  { id: 7005, tipoDocumentoId: 3, documento: "1102345678", nombre: "Paula Andrea Gómez Suárez", correo: "paula.gomez@example.com", antecedentes: { [EE_CENTRAL]: { matriculas: 3, ultimoAnio: "2020", ultimoGrado: "Noveno" } } },
  { id: 7006, tipoDocumentoId: 4, documento: "E4589123", nombre: "Carlos Eduardo Pérez Linares", correo: null, antecedentes: {} },
  { id: 7007, tipoDocumentoId: 3, documento: "1098765432", nombre: "Sergio Iván Castro León", correo: "sergio.castro@example.com", antecedentes: { [EE_CENTRAL]: { matriculas: 5, ultimoAnio: "2021", ultimoGrado: "Once" } } },
  { id: 7008, tipoDocumentoId: 3, documento: "37894561", nombre: "Martha Lucía Ardila Gómez", correo: null, antecedentes: {} },
  { id: 7009, tipoDocumentoId: 3, documento: "1100987654", nombre: "Diana Carolina Ortiz Rueda", correo: "diana.ortiz@example.com", antecedentes: {} },
  { id: 7010, tipoDocumentoId: 3, documento: "13456789", nombre: "Luis Fernando Quintero Sanabria", correo: null, antecedentes: {} },
  { id: 7011, tipoDocumentoId: 3, documento: "1096543210", nombre: "Natalia Sofía Herrera Prada", correo: null, antecedentes: { [EE_CENTRAL]: { matriculas: 8, ultimoAnio: "2018", ultimoGrado: "Once" } } },
  { id: 7012, tipoDocumentoId: 5, documento: "AR7741230", nombre: "Tomás Benítez Aguilar", correo: null, antecedentes: {} },
  { id: 7013, tipoDocumentoId: 3, documento: "1099112233", nombre: "Camila Andrea Torres Niño", correo: null, antecedentes: { [EE_SANTA_INES]: { matriculas: 4, ultimoAnio: "2022", ultimoGrado: "Once" } } },
  { id: 7014, tipoDocumentoId: 3, documento: "88234561", nombre: "Óscar Mauricio Rangel Díaz", correo: null, antecedentes: {} },
  // Ya está en la plataforma sin vínculo en ningún establecimiento: sirve para ver «ya está en la plataforma».
  { id: 7015, tipoDocumentoId: 3, documento: "1005123456", nombre: "Valentina Duarte Mantilla", correo: "valentina.duarte@example.com", antecedentes: { [EE_CENTRAL]: { matriculas: 2, ultimoAnio: "2016", ultimoGrado: "Décimo" } } },
  { id: 7016, tipoDocumentoId: 3, documento: "79456123", nombre: "Ricardo Alonso Peña Uribe", correo: null, antecedentes: {} },
]

export const archivosVinculoDb: SoporteVinculo[] = [
  { archivoId: 88001, nombre: "Acta de grado 2019.pdf", peso: 482_000 },
  { archivoId: 88002, nombre: "Certificado junta de acción comunal.pdf", peso: 215_000 },
  { archivoId: 88003, nombre: "Carta de la asociación de padres.pdf", peso: 1_350_000 },
  { archivoId: 88004, nombre: "Cédula.jpg", peso: 640_000 },
  { archivoId: 88005, nombre: "Diploma bachiller.pdf", peso: 905_000 },
  { archivoId: 88006, nombre: "Certificado empresa aliada.pdf", peso: 178_000 },
]

const REVISOR = { id: 12, nombre: "Rector Demo" }
const OTRO = "secretaria@iecentral.edu.co"

function vinculo(
  id: number,
  establecimientoId: number,
  personaId: number,
  tipoId: number,
  condicion: string,
  alcance: string,
  estado: EstadoVinculo,
  registradoAt: string,
  soportes: number[] = [],
  extra: { revisadoAt?: string; motivo?: string } = {},
): VinculoMock {
  const revisado = estado !== "PENDIENTE"
  const historial: HistorialVinculo[] = [
    { estado: "PENDIENTE", fecha: registradoAt, usuario: "Secretaría académica", motivo: null },
  ]
  if (revisado) {
    historial.unshift({
      estado,
      fecha: extra.revisadoAt ?? registradoAt,
      usuario: REVISOR.nombre,
      motivo: extra.motivo ?? null,
    })
  }
  return {
    id,
    establecimientoId,
    personaId,
    tipoId,
    condicion,
    alcance,
    estado,
    revisor: revisado ? REVISOR.nombre : null,
    revisorId: revisado ? REVISOR.id : null,
    revisadoAt: revisado ? (extra.revisadoAt ?? registradoAt) : null,
    motivoRechazo: estado === "RECHAZADO" ? (extra.motivo ?? null) : null,
    registradoAt,
    registradoPor: OTRO,
    soportes,
    historial,
  }
}

export const vinculosDb: VinculoMock[] = [
  vinculo(501, EE_CENTRAL, 7001, EXALUMNO, "Egresada bachiller académico 2019", "Elección del representante de egresados 2027", "VERIFICADO", "2027-02-10T09:15:00", [88001], { revisadoAt: "2027-02-12T10:30:00" }),
  vinculo(502, EE_CENTRAL, 7002, EXALUMNO, "Egresado bachiller técnico 2017", "Elección del representante de egresados 2027", "VERIFICADO", "2027-02-11T08:40:00", [], { revisadoAt: "2027-02-12T10:35:00" }),
  vinculo(503, EE_CENTRAL, 7003, EXTERNA, "Presidenta de la junta de acción comunal del barrio Centro", "Consejo directivo: representante del sector productivo 2027", "PENDIENTE", "2027-03-01T14:20:00", [88002]),
  vinculo(504, EE_CENTRAL, 7004, EXTERNA, "Representante de la asociación de padres de familia", "Procesos de representación 2027", "RECHAZADO", "2027-02-20T11:05:00", [88003], { revisadoAt: "2027-02-22T16:10:00", motivo: "La carta no está firmada por el presidente de la asociación." }),
  vinculo(505, EE_CENTRAL, 7005, EXALUMNO, "Estudió hasta Noveno en la sede principal", "Convocatoria de monitores de egresados 2027", "PENDIENTE", "2027-03-05T09:00:00"),
  vinculo(506, EE_CENTRAL, 7006, EXTERNA, "Docente invitado de la universidad aliada", "Comité de convivencia 2027", "VERIFICADO", "2027-01-28T10:00:00", [88004, 88006], { revisadoAt: "2027-01-30T08:45:00" }),
  vinculo(507, EE_CENTRAL, 7007, EXALUMNO, "Egresado bachiller académico 2021", "Elección del representante de egresados 2027", "PENDIENTE", "2027-03-08T15:30:00", [88005]),
  vinculo(508, EE_CENTRAL, 7008, EXTERNA, "Líder comunitaria de la vereda El Carmen", "Procesos de representación 2027", "PENDIENTE", "2027-03-09T10:10:00"),
  vinculo(509, EE_CENTRAL, 7009, EXTERNA, "Representante del sector productivo de la zona industrial", "Consejo directivo: representante del sector productivo 2027", "VERIFICADO", "2027-02-02T09:25:00", [88006], { revisadoAt: "2027-02-03T11:00:00" }),
  vinculo(510, EE_CENTRAL, 7010, EXTERNA, "Delegado de la personería municipal", "Comité de convivencia 2027", "RECHAZADO", "2027-02-14T13:50:00", [], { revisadoAt: "2027-02-15T09:20:00", motivo: "No adjuntó la designación de la personería." }),
  vinculo(511, EE_CENTRAL, 7011, EXALUMNO, "Egresada bachiller académico 2018", "Convocatoria de monitores de egresados 2027", "VERIFICADO", "2027-02-18T08:05:00", [], { revisadoAt: "2027-02-19T14:40:00" }),
  vinculo(512, EE_CENTRAL, 7012, EXTERNA, "Voluntario de la fundación de lectura aliada", "Procesos de representación 2027", "PENDIENTE", "2027-03-12T16:45:00"),
  vinculo(513, EE_SANTA_INES, 7013, EXALUMNO, "Egresada bachiller académico 2022", "Elección del representante de egresados 2027", "VERIFICADO", "2027-02-05T10:00:00", [], { revisadoAt: "2027-02-06T09:00:00" }),
  vinculo(514, EE_SANTA_INES, 7014, EXTERNA, "Representante de la junta de acción comunal", "Procesos de representación 2027", "PENDIENTE", "2027-03-02T11:30:00"),
]
