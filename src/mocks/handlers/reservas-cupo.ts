import { delay, http, HttpResponse } from "msw"

import type { RawMatriculaDetail } from "@/features/coverage/matricula/api/query/use-matricula-detail-query"
import type { SoporteRow } from "@/features/coverage/matricula/api/soportes"
import type { Matricula } from "@/features/coverage/matricula/api/types/matricula"
import type { ReservaEntrante } from "@/features/coverage/inscripcion-reservas/api/query/use-reserva-ficha-query"
import type {
  EstadoReserva,
  EstadoTraslado,
  OrigenReserva,
  ReservasCupoContadores,
} from "@/features/coverage/inscripcion-reservas/api/types/reserva-cupo"
import { matriculaDb } from "@/mocks/db/matricula"
import { matriculaFieldConfigDb } from "@/mocks/db/matricula-field-config"
import { nextId } from "@/mocks/db/next-id"
import {
  DESTINOS_TRASLADO,
  PERSONAS_RESERVA,
  TRASLADO_ENTRANTE_MOCK,
  UBICACIONES_DESTINO,
  type PersonaReservaMock,
} from "@/mocks/db/reservas-cupo"
import { levelForGrade } from "@/mocks/db/reservations"

// Reservas de cupo (pestaña inicial de Inscripción y reservas). Datos de ejemplo con la misma forma que el back
// (`{ rows: [{ datos }] }`, V510): reservas en cada estado, por confirmar, traslados salientes y entrantes.
const BASE = "*/api/eval-col/cobertura-academica/reservas-cupo"

const datos = (d: unknown) => HttpResponse.json({ rows: [{ datos: d }] })
const conflicto = (message: string) => HttpResponse.json({ status: "error", message }, { status: 409 })
const noEncontrada = () =>
  HttpResponse.json({ status: "error", message: "No se encontró la reserva de cupo." }, { status: 404 })
const leer = async <T>(request: Request): Promise<T> => ((await request.json().catch(() => ({}))) ?? {}) as T

interface FilaMock {
  pk_treserva_cupo: number
  entrante: boolean
  estudiante: string | null
  documento: string | null
  establecimiento_origen: string | null
  codigo_grado: string
  grado: string | null
  fk_tsede: number | null
  sede: string | null
  fk_tlv_jornada: number | null
  jornada: string | null
  fk_tperiodo_academico: number | null
  estado: EstadoReserva
  origen: OrigenReserva
  confirmada_acudiente: boolean
  estado_traslado: EstadoTraslado | null
  destino: string | null
  motivo_liberacion: string | null
}

const SEDES = { 1: "Sede Principal", 2: "Sede Norte" } as const
const JORNADAS = { 11: "Mañana", 12: "Tarde" } as const
const GRADOS: [string, string][] = [
  ["0", "Transición"],
  ["1", "1°"],
  ["2", "2°"],
  ["3", "3°"],
  ["4", "4°"],
  ["5", "5°"],
  ["6", "6°"],
]
const nombreGrado = (codigo: string) => GRADOS.find(([c]) => c === codigo)?.[1] ?? `${codigo}°`

const ESTABLECIMIENTO = { id: matriculaFieldConfigDb.fkEstablecimiento, nombre: "I.E. Simón Bolívar" }
const ANIO = "2027"
const CICLO = "2027 · Anual · Ciclo 1"
const FECHA_LIMITE = "2027-01-31"

/** Un período por sede y jornada (2027). El del año anterior es `id - 10`. */
const PERIODOS = [
  { id: 101, sede: 1, jornada: 11 },
  { id: 102, sede: 1, jornada: 12 },
  { id: 103, sede: 2, jornada: 11 },
  { id: 104, sede: 2, jornada: 12 },
] as const
type Periodo = (typeof PERIODOS)[number]
const periodoDe = (sede: number, jornada: number) => PERIODOS.find((p) => p.sede === sede && p.jornada === jornada)

/** `TGRADO` del período: `periodo * 100 + código`, así el mock sabe la ubicación a partir del grado elegido. */
const idGrado = (periodo: number | null, codigo: string) => (periodo ?? 0) * 100 + Number(codigo)
const deIdGrado = (fkTgrado: number) => ({
  periodo: PERIODOS.find((p) => p.id === Math.floor(fkTgrado / 100)),
  codigo: String(fkTgrado % 100),
})

function fila(
  id: number,
  estudiante: string,
  documento: string,
  grado: string,
  sede: 1 | 2,
  jornada: 11 | 12,
  estado: EstadoReserva,
  extra: Partial<FilaMock> = {},
): FilaMock {
  return {
    pk_treserva_cupo: id,
    entrante: false,
    estudiante,
    documento,
    establecimiento_origen: null,
    codigo_grado: grado,
    grado: nombreGrado(grado),
    fk_tsede: sede,
    sede: SEDES[sede],
    fk_tlv_jornada: jornada,
    jornada: JORNADAS[jornada],
    fk_tperiodo_academico: periodoDe(sede, jornada)?.id ?? null,
    estado,
    origen: "RESERVAR_CUPOS",
    confirmada_acudiente: true,
    estado_traslado: null,
    destino: null,
    motivo_liberacion: null,
    ...extra,
  }
}

const FILAS: FilaMock[] = [
  fila(1, "Ana Sofía Pérez Gómez", "1098765432", "1", 1, 11, "RESERVADA"),
  fila(2, "Luis Felipe Díaz Ruiz", "1098765433", "2", 1, 11, "RESERVADA", { confirmada_acudiente: false }),
  fila(3, "María José Torres Ardila", "1098765434", "3", 1, 12, "RESERVADA"),
  fila(4, "Samuel Andrés Rojas Peña", "1101234590", "4", 2, 11, "RESERVADA", { confirmada_acudiente: false, origen: "PREMATRICULA" }),
  fila(5, "Juan Esteban Ríos Vega", "1098765435", "5", 1, 12, "SIN_CONTINUIDAD"),
  fila(6, "Valentina Mora Quintero", "1101234567", "6", 2, 11, "RESERVADA", { estado_traslado: "PENDIENTE", destino: "IE San José" }),
  fila(7, "Mateo Salas Rincón", "1098765520", "1", 1, 11, "LIBERADA", { motivo_liberacion: "Retiro voluntario" }),
  fila(8, "Laura Gil Santos", "1098765510", "2", 2, 12, "MATRICULADA"),
  fila(9, "Tomás Herrera Lugo", "1098765511", "0", 1, 11, "RESERVADA", { origen: "INSCRIPCION" }),
  fila(10, "Daniela Suárez Gil", "1098765512", "3", 1, 12, "SIN_CONTINUIDAD"),
  fila(11, "Camila Ortiz Vega", "1098765513", "5", 2, 11, "RESERVADA", { origen: "REDISTRIBUCION", confirmada_acudiente: false }),
  {
    ...fila(12, "Julián Pardo Ríos", "1098765514", "4", 1, 11, "RESERVADA", { origen: "TRASLADO", estado_traslado: "PENDIENTE" }),
    entrante: true,
    establecimiento_origen: "Colegio Nuevo Horizonte",
    fk_tsede: null,
    sede: null,
    fk_tlv_jornada: null,
    jornada: null,
    fk_tperiodo_academico: null,
  },
]

const MOTIVOS_LIBERACION = [
  { id: 1, nombre: "Retiro voluntario" },
  { id: 2, nombre: "Cambio de residencia" },
]
const MOTIVOS_RETIRO = [
  { id: 3, nombre: "Cambio de ciudad" },
  { id: 4, nombre: "Motivos económicos" },
]
const MOTIVOS_TRASLADO = [
  { id: 5, nombre: "Cercanía a la vivienda" },
  { id: 6, nombre: "Unificación de hermanos" },
]
const MOTIVOS_RECHAZO = [
  { id: 7, nombre: "Sin cupo en el grado" },
  { id: 8, nombre: "Documentación incompleta" },
]
const nombreMotivo = (lista: { id: number; nombre: string }[], id: number | undefined) =>
  lista.find((m) => m.id === Number(id))?.nombre ?? null

// --- Cupos ---------------------------------------------------------------------

/** Cupo libre por grado del período (`TGRADO`): lo consumen las reservas y lo devuelven al liberarse. */
const cupoGrado = new Map<number, number>()
const cupoInicial = (p: Periodo, codigo: string) =>
  p.id === 101 ? 4 : p.id === 102 ? 2 : p.id === 104 ? 1 : Number(codigo) % 2
const cupoDe = (p: Periodo, codigo: string) => cupoGrado.get(idGrado(p.id, codigo)) ?? cupoInicial(p, codigo)
const moverCupo = (periodo: number | null, codigo: string, delta: number) => {
  const p = PERIODOS.find((x) => x.id === periodo)
  if (p) cupoGrado.set(idGrado(p.id, codigo), Math.max(0, cupoDe(p, codigo) + delta))
}

/** Grupos 01-03 de cada grado (`id = TGRADO * 10 + n`) con su cupo libre. */
const cupoGrupo = new Map<number, number>()
const CUPO_GRUPO_INICIAL = [3, 1, 0]
const gruposDelGrado = (fkTgrado: number) =>
  CUPO_GRUPO_INICIAL.map((inicial, i) => {
    const id = fkTgrado * 10 + i + 1
    return { id, nombre: `0${i + 1}`, cupo: cupoGrupo.get(id) ?? inicial }
  })

// --- Matrícula generada (Matriculada) ---------------------------------------------

const generadas = new Map<number, { id: number; grupo: string; fecha: string }>()

const partesNombre = (nombre: string) => {
  const p = nombre.split(" ")
  return p.length >= 4
    ? { primerNombre: p[0], segundoNombre: p[1], primerApellido: p[2], segundoApellido: p.slice(3).join(" ") }
    : { primerNombre: p[0], segundoNombre: null, primerApellido: p[1] ?? "", segundoApellido: p[2] ?? null }
}

const PARENTESCOS = ["Padre", "Madre", "Abuelo/a", "Tío/a", "Hermano/a", "Tutor legal"]

/** Crea la matrícula Cursando de la reserva en la lista de Matrícula (ids 50001+ para no chocar con las semilla). */
function generarMatricula(f: FilaMock, grupo: string): number {
  const id = nextId(
    matriculaDb.map((m) => Number(m.id)).filter((n) => n > 50_000),
    50_001,
  )
  const n = partesNombre(f.estudiante ?? "")
  const a = personaDe(f).acudiente
  const row: Matricula = {
    id: String(id),
    documentNumber: f.documento ?? "",
    firstName: [n.primerNombre, n.segundoNombre].filter(Boolean).join(" "),
    lastName: [n.primerApellido, n.segundoApellido].filter(Boolean).join(" "),
    institution: ESTABLECIMIENTO.nombre,
    campus: f.sede ?? "",
    shift: f.jornada ?? "",
    educationLevel: levelForGrade(Number(f.codigo_grado)),
    grade: Number(f.codigo_grado),
    group: grupo,
    enrollmentDate: new Date().toISOString(),
    guardian: `${a.primerNombre} ${a.primerApellido} (${PARENTESCOS[a.parentesco - 1] ?? "Acudiente"})`,
    status: "Cursando",
    hasGrades: false,
  }
  matriculaDb.unshift(row)
  generadas.set(f.pk_treserva_cupo, { id, grupo, fecha: row.enrollmentDate })
  return id
}

// --- Ficha --------------------------------------------------------------------------

/** Reservas creadas en la sesión (Reservar cupos, traslado aceptado) sin datos propios: acudiente genérico. */
function personaDe(f: FilaMock): PersonaReservaMock {
  const propia = PERSONAS_RESERVA[f.pk_treserva_cupo]
  if (propia) return propia
  const n = partesNombre(f.estudiante ?? "")
  return {
    genero: 1,
    fechaNacimiento: `${2021 - Number(f.codigo_grado)}-02-15`,
    telefono: null,
    correo: null,
    direccion: "Calle 31 # 22-14",
    barrio: "Manga",
    municipio: 13001,
    eps: "Nueva EPS",
    acudiente: {
      primerNombre: "Luz",
      segundoNombre: "Marina",
      primerApellido: n.segundoApellido ?? n.primerApellido,
      segundoApellido: "Cárdenas",
      documento: `45${(f.documento ?? "").slice(-6)}`,
      parentesco: 2,
      genero: 2,
      telefono: "3105550000",
      correo: "acudiente@correo.com",
      profesion: null,
      entidad: null,
    },
  }
}

type FichaMock =
  | { entrante: true; reserva: ReservaEntrante }
  | (RawMatriculaDetail & {
      entrante: false
      reserva: Record<string, unknown>
      fuente: "MATRICULA_GENERADA" | "MATRICULA_ANTERIOR" | "INSCRIPCION"
      fkTmatriculaFuente: number | null
      sinAutorizacion: boolean
      soportes: SoporteRow[]
    })

const ESTADO_NOMBRE: Record<EstadoReserva, string> = {
  RESERVADA: "Reservada",
  SIN_CONTINUIDAD: "Sin continuidad",
  LIBERADA: "Liberada",
  MATRICULADA: "Matriculada",
}

function soporte(
  pk: number,
  tipo: SoporteRow["tipo"],
  nombre: string,
  tamano: number,
  revision: SoporteRow["revision"],
): SoporteRow {
  const revisado = revision !== "SIN_REVISAR"
  return {
    pk_tmatricula_archivo: pk,
    tipo,
    fk_tarchivo: pk + 500,
    archivo_nombre: nombre,
    archivo_tamano: tamano,
    subido_por: "Secretaría académica",
    subido_at: "2026-01-19T08:15:00",
    revision,
    observacion: null,
    revisado_por: revisado ? "Coordinación académica" : null,
    revisado_at: revisado ? "2026-01-22T10:05:00" : null,
  }
}

function fichaDe(f: FilaMock): FichaMock {
  const id = f.pk_treserva_cupo
  const nombre = f.estudiante ?? ""
  if (f.entrante) {
    const t = TRASLADO_ENTRANTE_MOCK
    return {
      entrante: true,
      reserva: {
        id,
        estudiante: { nombre, documento: f.documento ?? "", tipoDocumento: t.tipoDocumento },
        establecimientoOrigen: f.establecimiento_origen ?? "",
        gradoActual: t.gradoActual,
        gradoSolicitado: f.grado ?? nombreGrado(f.codigo_grado),
        resultadoAnio: t.resultadoAnio,
        motivoTraslado: t.motivoTraslado,
        sedePreferida: t.sedePreferida,
        jornadaPreferida: t.jornadaPreferida,
        observacion: t.observacion,
        hermanoVerificado: t.hermanoVerificado,
        estadoTraslado: f.estado_traslado ?? "PENDIENTE",
        solicitadoAt: t.solicitadoAt,
      },
    }
  }

  const persona = personaDe(f)
  const n = partesNombre(nombre)
  const a = persona.acudiente
  const generada = generadas.get(id)
  const fuente = generada ? "MATRICULA_GENERADA" : f.origen === "INSCRIPCION" ? "INSCRIPCION" : "MATRICULA_ANTERIOR"
  const sinAutorizacion = Boolean(persona.sinAutorizacion)
  const edad = Number(ANIO) - Number(persona.fechaNacimiento.slice(0, 4))
  const tipoDocumento = edad >= 7 ? 2 : 1
  const codigoAnterior = String(Math.max(0, Number(f.codigo_grado) - 1))
  const periodoAnterior = (f.fk_tperiodo_academico ?? 101) - 10
  const pkAnterior = 8000 + id

  const matricula: RawMatriculaDetail["matricula"] =
    fuente === "INSCRIPCION"
      ? ({} as RawMatriculaDetail["matricula"])
      : ({
          fk_tsede: f.fk_tsede,
          fk_tgrado: generada ? idGrado(f.fk_tperiodo_academico, f.codigo_grado) : idGrado(periodoAnterior, codigoAnterior),
          fk_tgrupo: generada ? null : idGrado(periodoAnterior, codigoAnterior) * 10 + 1,
          fk_tpadre: null,
          fk_enfasis: null,
          sede_nombre: f.sede ?? "",
          grado_nombre: generada ? nombreGrado(f.codigo_grado) : nombreGrado(codigoAnterior),
          grupo_nombre: generada ? generada.grupo : "01",
          pk_tmatricula: generada ? generada.id : pkAnterior,
          fk_testudiante: 5000 + id,
          fk_tlv_jornada: f.fk_tlv_jornada,
          jornada_nombre: f.jornada ?? "",
          fk_tperiodo_academico: generada ? f.fk_tperiodo_academico : periodoAnterior,
          created_at: generada ? generada.fecha : "2026-01-19T08:00:00",
          estado_matricula_nombre: generada ? "Cursando" : (persona.resultadoAnterior ?? "Aprobado"),
          sin_autorizacion: sinAutorizacion ? "S" : "N",
          tipo_matricula: "PRINCIPAL",
        } as RawMatriculaDetail["matricula"])

  const soportes: SoporteRow[] =
    fuente === "INSCRIPCION"
      ? [soporte(id * 10 + 2, "DOCUMENTO_IDENTIDAD", `registro-civil-${f.documento}.pdf`, 412_000, "SIN_REVISAR")]
      : [
          soporte(id * 10 + 1, "FOTO", `foto-${f.documento}.jpg`, 186_000, "SOPORTADO"),
          soporte(id * 10 + 2, "DOCUMENTO_IDENTIDAD", `documento-${f.documento}.pdf`, 398_000, "SOPORTADO"),
          soporte(id * 10 + 3, "CERTIFICADO_ESTUDIOS", `certificado-${ANIO}-${f.documento}.pdf`, 254_000, "SIN_REVISAR"),
        ]

  return {
    entrante: false,
    reserva: {
      id,
      estudiante: { id: 5000 + id, nombre, documento: f.documento ?? "", tipoDocumento: tipoDocumento === 2 ? "Tarjeta de identidad" : "Registro civil" },
      establecimiento: ESTABLECIMIENTO,
      origen: f.origen,
      fkTmatriculaOrigen: fuente === "INSCRIPCION" ? null : pkAnterior,
      codigoGrado: f.codigo_grado,
      grado: f.grado ?? nombreGrado(f.codigo_grado),
      fkTgrado: f.fk_tperiodo_academico != null ? idGrado(f.fk_tperiodo_academico, f.codigo_grado) : null,
      fkTperiodoAcademico: f.fk_tperiodo_academico,
      periodoAcademico: CICLO,
      fkTsede: f.fk_tsede,
      sede: f.sede,
      fkTlvJornada: f.fk_tlv_jornada,
      jornada: f.jornada,
      estado: f.estado,
      estadoNombre: ESTADO_NOMBRE[f.estado],
      fkTmatriculaGenerada: generada?.id ?? null,
      anio: ANIO,
      ciclo: CICLO,
      estadoPeriodo: "en Inscripciones",
      fechaLimiteMatricula: FECHA_LIMITE,
    },
    fuente,
    soportes,
    fkTmatriculaFuente: generada ? generada.id : fuente === "INSCRIPCION" ? null : pkAnterior,
    sinAutorizacion,
    matricula,
    acudientes: [
      {
        vinculo: { acudiente: "S", fkTlvParentesco: a.parentesco },
        fk_tusuario: 7000 + id,
        telefono: a.telefono,
        ocupacion: null,
        profesion: a.profesion,
        entidad: a.entidad,
        fk_tlv_genero: a.genero,
        primer_nombre: a.primerNombre,
        identificacion: a.documento,
        segundo_nombre: a.segundoNombre,
        primer_apellido: a.primerApellido,
        segundo_apellido: a.segundoApellido,
        telefono_entidad: null,
        direccion_entidad: null,
        correo_electronico: a.correo,
        direccion_residencia: persona.direccion,
        fk_tlv_tipo_documento: 3,
        fk_tmunicipio_documento: persona.municipio,
        fk_tmunicipio_residencia: persona.municipio,
        cargo_entidad: null,
      },
    ],
    estudiante: {
      fk_tusuario: 6000 + id,
      telefono: persona.telefono,
      fecha_ingreso: fuente === "INSCRIPCION" ? null : "2022-01-24",
      fk_tlv_genero: persona.genero,
      fk_tlv_sisben: null,
      fk_tresguardo: null,
      primer_nombre: n.primerNombre,
      fk_tlv_estrato: null,
      fk_tlv_talento: null,
      identificacion: f.documento ?? "",
      segundo_nombre: n.segundoNombre,
      primer_apellido: n.primerApellido,
      fecha_nacimiento: persona.fechaNacimiento,
      fk_tdiscapacidad: null,
      segundo_apellido: n.segundoApellido,
      correo_electronico: persona.correo,
      direccion_residencia: persona.direccion,
      barrio_residencia: persona.barrio,
      georeferenciacion: null,
      fk_tlv_tipo_documento: tipoDocumento,
      fk_tmunicipio_documento: persona.municipio,
      fk_tmunicipio_nacimiento: persona.municipio,
      fk_tmunicipio_residencia: persona.municipio,
    },
    socioeconomico:
      fuente === "INSCRIPCION"
        ? null
        : {
            beneficiario_heroe: "N",
            institucion_origen: ESTABLECIMIENTO.nombre,
            seguridad_social_ars: null,
            seguridad_social_eps: persona.eps,
            beneficiario_veterano: "N",
            estudiante_subsidiado: "N",
            fk_tlv_fuente_recurso: null,
            fk_tmunicipio_victima: null,
            ben_hijo_cabeza_familia: "N",
            proviene_otro_municipio: "N",
            proviene_sector_privado: "N",
            fk_tlv_victima_conflicto: null,
            fk_tlv_condicion_promocion: null,
            beneficiario_cabeza_familia: "N",
            proviene_otro_municipio_cual: null,
            fk_tlv_tipo_institucion_origen: null,
            tipo_institucion_origen_nombre: null,
          },
    archivos: [],
  }
}

// La reserva Matriculada de ejemplo ya tiene su matrícula en la lista de Matrícula.
for (const f of FILAS) if (f.estado === "MATRICULADA") generarMatricula(f, "02")

// --- Acciones --------------------------------------------------------------------------

/** Mueve la reserva al grado elegido (sede y jornada de su período) consumiendo su cupo. */
function ubicar(f: FilaMock, fkTgrado: number | undefined): string | null {
  const { periodo, codigo } = deIdGrado(Number(fkTgrado))
  if (!periodo || codigo !== f.codigo_grado) return "El grado elegido no corresponde al de la reserva."
  if (cupoDe(periodo, codigo) <= 0) return "Ya no hay cupo en esa sede y jornada para el grado."
  if (f.estado === "RESERVADA" && !f.entrante) moverCupo(f.fk_tperiodo_academico, f.codigo_grado, 1)
  moverCupo(periodo.id, codigo, -1)
  f.fk_tperiodo_academico = periodo.id
  f.fk_tsede = periodo.sede
  f.sede = SEDES[periodo.sede]
  f.fk_tlv_jornada = periodo.jornada
  f.jornada = JORNADAS[periodo.jornada]
  return null
}

/** Liberar o retirar: devuelve el cupo si lo ocupaba y cancela un traslado pendiente. */
function liberar(f: FilaMock, motivo: string | null) {
  if (f.estado === "RESERVADA") moverCupo(f.fk_tperiodo_academico, f.codigo_grado, 1)
  f.estado = "LIBERADA"
  f.motivo_liberacion = motivo
  if (f.estado_traslado === "PENDIENTE") f.estado_traslado = "CANCELADO"
}

/** Quienes faltan por reservar en cada período (Regla 35: re-ejecutable). */
const CANDIDATOS: { estudiante: string; documento: string; grado: string; periodo: number; sinContinuidad: boolean }[] = [
  { estudiante: "Sara Lucía Méndez Polo", documento: "1098765601", grado: "3", periodo: 101, sinContinuidad: false },
  { estudiante: "Emmanuel Castro Jiménez", documento: "1098765602", grado: "2", periodo: 102, sinContinuidad: false },
  { estudiante: "Isabella Montes Arias", documento: "1101234601", grado: "5", periodo: 103, sinContinuidad: false },
  { estudiante: "Nicolás Acosta Lara", documento: "1101234602", grado: "6", periodo: 104, sinContinuidad: true },
]

interface Cuerpo {
  FILTERS?: {
    SEARCH?: string
    FK_TSEDE?: number
    FK_TLV_JORNADA?: number
    CODIGO_GRADO?: string
    ESTADOS?: EstadoReserva[]
    ESTADO_TRASLADO?: EstadoTraslado
    POR_CONFIRMAR?: boolean
    ENTRANTES?: boolean
  }
  SORTING?: { ID?: string; DESC?: boolean }
  PAGEINDEX?: number
  PAGESIZE?: number
}

const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

const contadores = (filas: FilaMock[]): ReservasCupoContadores => ({
  reservadas: filas.filter((f) => f.estado === "RESERVADA" && !f.entrante).length,
  sinContinuidad: filas.filter((f) => f.estado === "SIN_CONTINUIDAD").length,
  porConfirmar: filas.filter((f) => f.estado === "RESERVADA" && !f.entrante && !f.confirmada_acudiente).length,
  trasladosPorResponder: filas.filter((f) => f.entrante && f.estado_traslado === "PENDIENTE").length,
})

const buscar = (id: unknown) => FILAS.find((f) => f.pk_treserva_cupo === Number(id))

/** Handler de una acción sobre `/:id/...`: busca la reserva y aplica `accion` (un texto es un 409). */
const accion = <T>(ruta: string, aplicar: (f: FilaMock, cuerpo: T) => string | null) =>
  http.post(`${BASE}/:id/${ruta}`, async ({ params, request }) => {
    await delay(300)
    const f = buscar(params.id)
    if (!f) return noEncontrada()
    const error = aplicar(f, await leer<T>(request))
    return error ? conflicto(error) : datos({ id: f.pk_treserva_cupo, estado: f.estado })
  })

export const reservasCupoHandlers = [
  http.get(`${BASE}/establecimiento/:ee/catalogos`, async () => {
    await delay(150)
    return datos({
      periodos: PERIODOS.map((p) => ({
        id: p.id,
        grupoAdmisionId: 1,
        ciclo: CICLO,
        fkTsede: p.sede,
        sede: SEDES[p.sede],
        fkTlvJornada: p.jornada,
        jornada: JORNADAS[p.jornada],
        estado: "I",
        fechaLimiteMatricula: FECHA_LIMITE,
      })),
      grados: GRADOS.map(([codigo, nombre]) => ({ codigo, nombre })),
      motivosLiberacion: MOTIVOS_LIBERACION,
      motivosRetiro: MOTIVOS_RETIRO,
      motivosTraslado: MOTIVOS_TRASLADO,
      motivosRechazoTraslado: MOTIVOS_RECHAZO,
    })
  }),

  http.post(`${BASE}/query`, async ({ request }) => {
    await delay(200)
    const cuerpo = await leer<Cuerpo>(request)
    const f = cuerpo.FILTERS ?? {}
    const q = f.SEARCH ? normalizar(f.SEARCH) : ""
    let filas = FILAS.filter(
      (r) =>
        (!q || normalizar(`${r.estudiante ?? ""} ${r.documento ?? ""}`).includes(q)) &&
        (f.FK_TSEDE == null || r.fk_tsede === f.FK_TSEDE) &&
        (f.FK_TLV_JORNADA == null || r.fk_tlv_jornada === f.FK_TLV_JORNADA) &&
        (!f.CODIGO_GRADO || r.codigo_grado === f.CODIGO_GRADO) &&
        (!f.ESTADOS?.length || f.ESTADOS.includes(r.estado)) &&
        (!f.ESTADO_TRASLADO || r.estado_traslado === f.ESTADO_TRASLADO) &&
        (!f.POR_CONFIRMAR || (r.estado === "RESERVADA" && !r.entrante && !r.confirmada_acudiente)) &&
        (!f.ENTRANTES || r.entrante),
    )
    const campo = cuerpo.SORTING?.ID
    if (campo) {
      const clave: Record<string, keyof FilaMock> = { estudiante: "estudiante", grado: "codigo_grado", sede: "sede", jornada: "jornada" }
      const k = clave[campo]
      if (k) {
        filas = [...filas].sort((a, b) => String(a[k] ?? "").localeCompare(String(b[k] ?? ""), "es") * (cuerpo.SORTING?.DESC ? -1 : 1))
      }
    }
    const tam = cuerpo.PAGESIZE ?? 10
    const pagina = cuerpo.PAGEINDEX ?? 0
    return datos({ total: filas.length, filas: filas.slice(pagina * tam, (pagina + 1) * tam), contadores: contadores(FILAS) })
  }),

  // Grupos del grado con su cupo; con varias reservas (lote), `alcanza` es si caben todas.
  http.post(`${BASE}/grupos-disponibles`, async ({ request }) => {
    await delay(200)
    const { RESERVAS = [] } = await leer<{ RESERVAS?: number[] }>(request)
    const reservas = RESERVAS.map(buscar).filter((f): f is FilaMock => f != null && f.fk_tperiodo_academico != null)
    const [primera] = reservas
    if (!primera || reservas.some((f) => f.fk_tperiodo_academico !== primera.fk_tperiodo_academico || f.codigo_grado !== primera.codigo_grado)) {
      return datos([])
    }
    return datos(
      gruposDelGrado(idGrado(primera.fk_tperiodo_academico, primera.codigo_grado)).map((g) => ({
        fkTgrupo: g.id,
        grupo: g.nombre,
        cupoLibre: g.cupo,
        cupoContratadoLibre: 0,
        alcanza: g.cupo >= reservas.length,
      })),
    )
  }),

  // Asignar grupo (individual o lote), atómico: una matrícula Cursando por reserva o ninguna.
  http.post(`${BASE}/asignar-grupo`, async ({ request }) => {
    await delay(400)
    const { RESERVAS = [], FK_TGRUPO } = await leer<{ RESERVAS?: number[]; FK_TGRUPO?: number }>(request)
    const reservas = RESERVAS.map(buscar).filter((f): f is FilaMock => f != null)
    if (!reservas.length || reservas.length !== RESERVAS.length) return noEncontrada()
    if (reservas.some((f) => f.estado !== "RESERVADA" || f.entrante)) return conflicto("Solo se asigna grupo a reservas en estado Reservada.")
    const fkTgrado = Math.floor(Number(FK_TGRUPO) / 10)
    if (reservas.some((f) => f.fk_tperiodo_academico == null || idGrado(f.fk_tperiodo_academico, f.codigo_grado) !== fkTgrado)) {
      return conflicto("El grupo no es del grado, sede y jornada de la reserva.")
    }
    const grupo = gruposDelGrado(fkTgrado).find((g) => g.id === Number(FK_TGRUPO))
    if (!grupo) return conflicto("El grupo elegido no existe.")
    if (grupo.cupo < reservas.length) return conflicto(`El grupo ${grupo.nombre} no tiene cupo para ${reservas.length === 1 ? "la reserva" : "todas las reservas"}.`)
    cupoGrupo.set(grupo.id, grupo.cupo - reservas.length)
    const matriculas = reservas.map((f) => {
      f.estado = "MATRICULADA"
      return { reserva: f.pk_treserva_cupo, matricula: generarMatricula(f, grupo.nombre) }
    })
    return datos({ matriculas })
  }),

  http.post(`${BASE}/reservar-cupos`, async ({ request }) => {
    await delay(500)
    const { PERIODOS: elegidos = [] } = await leer<{ PERIODOS?: number[] }>(request)
    const enPeriodos = (p: number | null) => elegidos.includes(Number(p))
    const conReserva = FILAS.filter((f) => !f.entrante && enPeriodos(f.fk_tperiodo_academico)).length
    const nuevos = CANDIDATOS.filter((c) => enPeriodos(c.periodo) && !FILAS.some((f) => f.documento === c.documento))
    for (const c of nuevos) {
      const p = PERIODOS.find((x) => x.id === c.periodo)
      if (!p) continue
      const f = fila(nextId(FILAS.map((x) => x.pk_treserva_cupo)), c.estudiante, c.documento, c.grado, p.sede as 1 | 2, p.jornada as 11 | 12, c.sinContinuidad ? "SIN_CONTINUIDAD" : "RESERVADA")
      if (!c.sinContinuidad) moverCupo(p.id, c.grado, -1)
      FILAS.push(f)
    }
    return datos({
      creadas: nuevos.filter((c) => !c.sinContinuidad).length,
      sinContinuidad: nuevos.filter((c) => c.sinContinuidad).length,
      omitidos: { conReserva, sinGradoSiguiente: 0, sinPeriodoContinuidad: 0, noRenovacion: 0 },
    })
  }),

  http.get(`${BASE}/:id/ficha`, async ({ params }) => {
    await delay(250)
    const f = buscar(params.id)
    return f ? datos(fichaDe(f)) : noEncontrada()
  }),

  http.get(`${BASE}/:id/ubicaciones`, async ({ params }) => {
    await delay(200)
    const f = buscar(params.id)
    if (!f) return noEncontrada()
    return datos(
      PERIODOS.map((p) => ({
        fk_tgrado: idGrado(p.id, f.codigo_grado),
        fk_tperiodo_academico: p.id,
        fk_tsede: p.sede,
        sede: SEDES[p.sede],
        fk_tlv_jornada: p.jornada,
        jornada: JORNADAS[p.jornada],
        cupo_disponible: cupoDe(p, f.codigo_grado),
      })),
    )
  }),

  http.get(`${BASE}/:id/traslado/destinos`, async ({ params }) => {
    await delay(150)
    return buscar(params.id) ? datos(DESTINOS_TRASLADO) : noEncontrada()
  }),

  http.get(`${BASE}/:id/traslado/destino-ubicaciones`, async ({ request }) => {
    await delay(150)
    const destino = Number(new URL(request.url).searchParams.get("DESTINO"))
    return datos(UBICACIONES_DESTINO[destino] ?? [])
  }),

  accion<{ FK_TGRADO?: number }>("cambiar-ubicacion", (f, { FK_TGRADO }) =>
    f.estado !== "RESERVADA" || f.entrante ? "Solo se cambia la jornada o sede de una reserva Reservada." : ubicar(f, FK_TGRADO),
  ),

  accion<{ FK_TGRADO?: number }>("reservar-cupo", (f, { FK_TGRADO }) => {
    if (f.estado !== "SIN_CONTINUIDAD") return "Solo se reserva cupo a una reserva Sin continuidad."
    const error = ubicar(f, FK_TGRADO)
    if (!error) f.estado = "RESERVADA"
    return error
  }),

  accion("restituir", (f) => {
    if (f.estado !== "LIBERADA") return "Solo se restituye una reserva Liberada."
    const p = PERIODOS.find((x) => x.id === f.fk_tperiodo_academico)
    if (!p || cupoDe(p, f.codigo_grado) <= 0) return "No se puede restituir: ya no hay cupo en su sede y jornada."
    moverCupo(p.id, f.codigo_grado, -1)
    f.estado = "RESERVADA"
    f.motivo_liberacion = null
    return null
  }),

  accion<{ FK_TGRADO?: number }>("traslado/aceptar", (f, { FK_TGRADO }) => {
    if (!f.entrante || f.estado_traslado !== "PENDIENTE") return "El traslado ya no está pendiente."
    const error = ubicar(f, FK_TGRADO)
    if (error) return error
    f.entrante = false
    f.estado = "RESERVADA"
    f.estado_traslado = "ACEPTADO"
    f.confirmada_acudiente = true
    return null
  }),

  // Rechazado, deja de ser un traslado entrante aquí: la reserva sigue en el origen.
  accion<{ FK_TLV_MOTIVO?: number }>("traslado/rechazar", (f, { FK_TLV_MOTIVO }) => {
    if (!f.entrante || f.estado_traslado !== "PENDIENTE") return "El traslado ya no está pendiente."
    if (!nombreMotivo(MOTIVOS_RECHAZO, FK_TLV_MOTIVO)) return "Elija el motivo del rechazo."
    FILAS.splice(FILAS.indexOf(f), 1)
    return null
  }),

  accion("traslado/cancelar", (f) => {
    if (f.entrante || f.estado_traslado !== "PENDIENTE") return "El traslado ya no está pendiente."
    f.estado_traslado = "CANCELADO"
    return null
  }),

  accion<{ FK_TLV_MOTIVO?: number }>("liberar", (f, { FK_TLV_MOTIVO }) => {
    if (f.entrante || (f.estado !== "RESERVADA" && f.estado !== "SIN_CONTINUIDAD")) return "Solo se libera una reserva Reservada o Sin continuidad."
    if (f.origen === "REDISTRIBUCION") return "La reserva la ubicó la entidad territorial: el establecimiento no la libera."
    const motivo = nombreMotivo(MOTIVOS_LIBERACION, FK_TLV_MOTIVO)
    if (!motivo) return "Elija el motivo de la liberación."
    liberar(f, motivo)
    return null
  }),

  accion<{ FK_TLV_MOTIVO_RETIRO?: number }>("registrar-retiro", (f, { FK_TLV_MOTIVO_RETIRO }) => {
    if (f.entrante || (f.estado !== "RESERVADA" && f.estado !== "SIN_CONTINUIDAD")) return "Solo se registra el retiro de una reserva Reservada o Sin continuidad."
    const motivo = nombreMotivo(MOTIVOS_RETIRO, FK_TLV_MOTIVO_RETIRO)
    if (!motivo) return "Elija el motivo del retiro."
    liberar(f, `Se retira: ${motivo}`)
    return null
  }),

  // Multipart (file-service): el JSON del traslado llega como texto en `TRASLADO`.
  http.post(`*/api/files/eval-col/cobertura-academica/reservas-cupo/:id/traslado/solicitar`, async ({ params, request }) => {
    await delay(400)
    const f = buscar(params.id)
    if (!f) return noEncontrada()
    if (f.entrante || f.estado !== "RESERVADA") return conflicto("Solo se solicita el traslado de una reserva Reservada.")
    if (f.origen === "REDISTRIBUCION") return conflicto("La reserva la ubicó la entidad territorial: no se traslada.")
    if (f.estado_traslado === "PENDIENTE") return conflicto("La reserva ya tiene un traslado pendiente.")
    const form = await request.formData().catch(() => null)
    const traslado = JSON.parse(String(form?.get("TRASLADO") ?? "{}")) as {
      FK_TESTABLECIMIENTO_DESTINO?: number
      NOMBRE_ESTABLECIMIENTO_DESTINO?: string
    }
    const destino =
      DESTINOS_TRASLADO.find((d) => d.pk_establecimiento === Number(traslado.FK_TESTABLECIMIENTO_DESTINO))?.nombre ??
      traslado.NOMBRE_ESTABLECIMIENTO_DESTINO?.trim()
    if (!destino) return conflicto("Elija el establecimiento de destino.")
    f.estado_traslado = "PENDIENTE"
    f.destino = destino
    return datos({ id: f.pk_treserva_cupo, estadoTraslado: f.estado_traslado })
  }),
]
