import { useMutation, useQueryClient } from "@tanstack/react-query"

import { fetchSedeOptions } from "@/features/establishment/academic-period/api/query/use-sede-options"
import { resolverSede } from "@/features/coverage/matricula/utils/sede-matricula"
import { fetchSedeJornadasActivas } from "@/features/establishment/employees/api/query/use-sede-jornadas"
import { fetchPeriodoResolverMatricula } from "@/features/coverage/matricula/api/query/use-periodo-resolver-matricula"
import { fetchGrados } from "@/features/coverage/matricula/api/query/use-matricula-dependent-catalogs-query"
import { postMultipart } from "@/lib/files"
import type { MutationConfig } from "@/lib/react-query"
import { toCreateMatriculaBody } from "@/features/coverage/matricula/api/mutations/to-create-matricula-body"
import { addMatriculaDocumento } from "@/features/coverage/matricula/api/mutations/add-matricula-documento"
import { registerMatriculaPersona } from "@/features/coverage/matricula/api/mutations/register-matricula-persona"
import { registerUsuarioAdministrado } from "@/features/coverage/matricula/api/mutations/register-usuario-administrado"
import { findMatriculaUsuarioPorDocumento } from "@/features/coverage/matricula/api/query/use-matricula-usuario-por-documento"
import { isPreescolarPrimariaGrado } from "@/features/coverage/matricula/utils/matricula-grado-rules"
import type { MatriculaSupportFiles } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import type {
  CreateMatriculaInput,
  CreateMatriculaResult,
  Matricula,
} from "@/features/coverage/matricula/api/types/matricula"
import { invalidarMatriculas, matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import { solicitarRetiro } from "@/features/coverage/matricula/api/solicitud-retiro"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import {
  hasAsignaturasParaGuardar,
  saveMatriculaAsignaturas,
} from "@/features/coverage/matricula/api/mutations/save-matricula-asignaturas"
import { updatePersona } from "@/features/coverage/matricula/api/mutations/update-persona"
import { getErrorMessage } from "@/lib/api-client"

export interface CreateMatriculaMutationInput {
  values: CreateMatriculaInput
  files: MatriculaSupportFiles
  pkUsuarioEstudiante: number | null
  pkUsuarioAcudiente: number | null
  /** Evidencia de la solicitud de retiro del colegio anterior (traslado), si la hay. */
  evidenciaRetiro?: File | null
}

interface RawCreateMatriculaResponse {
  pk_testudiante: number
  pk_tpadre: number
  pk_tnucleo_familiar: number
  pk_tmatricula: number
  pk_tmatricula_socioeconomico: number
  archivos_creados: { pkTmatriculaArchivo: number; fkTlvTipoArchivo: number }[]
}

async function resolvePkUsuarioEstudiante(
  values: CreateMatriculaInput,
  pkUsuarioEstudiante: number | null,
  gradoId: number | null,
): Promise<number> {
  if (pkUsuarioEstudiante != null) return pkUsuarioEstudiante
  const { student, studentContact } = values
  const found = await findMatriculaUsuarioPorDocumento(Number(student.documentType), student.documentNumber)
  if (found) return found.pkTusuario

  // Sin `PK_TGRADO` no se puede crear el usuario administrado, y caer al alta
  // normal termina en un error del backend por falta de correo.
  if (gradoId == null && isPreescolarPrimariaGrado(values.academic.grade)) {
    throw new Error("No hay un periodo académico activo con este grado para la sede y jornada elegidas.")
  }
  const esPreescolarPrimaria = gradoId != null && isPreescolarPrimariaGrado(values.academic.grade)

  // Preescolar/primaria no tiene correo: usuario administrado, el alta normal exige email.
  if (esPreescolarPrimaria) {
    const result = await registerUsuarioAdministrado({
      documentTypeId: Number(student.documentType),
      documentNumber: student.documentNumber,
      gradoId: gradoId as number,
      firstName: student.firstName,
      secondName: student.secondName,
      lastName: student.lastName,
      secondLastName: student.secondLastName,
      genderId: Number(student.gender),
      birthDate: student.birthDate,
    })
    return result.pkTusuario
  }

  const result = await registerMatriculaPersona({
    documentTypeId: Number(student.documentType),
    documentNumber: student.documentNumber,
    firstName: student.firstName,
    secondName: student.secondName,
    lastName: student.lastName,
    secondLastName: student.secondLastName,
    birthDate: student.birthDate,
    genderId: Number(student.gender),
    phone: studentContact.phone,
    email: studentContact.email,
  })
  return result.pkTusuario
}

export async function resolvePkUsuarioAcudiente(
  values: CreateMatriculaInput,
  pkUsuarioAcudiente: number | null,
): Promise<number> {
  if (pkUsuarioAcudiente != null) return pkUsuarioAcudiente
  const { guardian, guardianContact } = values

  // Reusar la cuenta si un intento previo la creó y la matrícula falló después.
  const found = await findMatriculaUsuarioPorDocumento(Number(guardian.documentType), guardian.documentNumber)
  if (found) return found.pkTusuario

  const result = await registerMatriculaPersona({
    documentTypeId: Number(guardian.documentType),
    documentNumber: guardian.documentNumber,
    firstName: guardian.firstName,
    secondName: guardian.secondName,
    lastName: guardian.lastName,
    secondLastName: guardian.secondLastName,
    genderId: guardian.gender ? Number(guardian.gender) : undefined,
    phone: guardianContact.phone,
    email: guardianContact.email,
  })
  return result.pkTusuario
}

/**
 * Teléfono y correo escritos para una persona que ya existía: el alta no los lleva. Va después de
 * matricular, cuando la persona ya es del establecimiento. Una cuenta recién creada no tiene diferencias.
 */
async function actualizarContacto(documento: string, { phone, email }: CreateMatriculaInput["studentContact"]) {
  const actual = await findMatriculaUsuarioPorDocumento(null, documento)
  if (!actual) return
  const telefono = phone.trim()
  const correo = email.trim()
  const cambios = {
    ...(telefono && telefono !== actual.phone ? { phone: telefono } : {}),
    ...(correo && correo.toLowerCase() !== actual.email.toLowerCase() ? { email: correo } : {}),
  }
  if (Object.keys(cambios).length > 0) await updatePersona(actual.pkTusuario, cambios)
}

/**
 * Avance de un alta de matrícula, para que un reintento (de la cola sin conexión o tras un corte
 * a mitad) no repita lo que ya quedó hecho. El POST del alta es multipart y el gateway no aplica
 * idempotencia a multipart: la defensa es saber si ya salió (`enviado`) y con qué id volvió.
 */
interface AvanceAlta {
  enviado?: boolean
  matriculaId?: string
  documentos: number[]
  asignaturas?: boolean
  retiro?: boolean
  contacto?: boolean
}

interface Avance {
  leer: () => AvanceAlta
  guardar: (a: AvanceAlta) => void
}

const avanceEnMemoria = (): Avance => {
  let a: AvanceAlta = { documentos: [] }
  return { leer: () => a, guardar: (n) => (a = n) }
}

/** En `localStorage` por clave de la op: sobrevive a una recarga entre reintentos. */
function avancePersistente(clave: string): Avance {
  const k = `matricula-alta:${clave}`
  return {
    leer: () => {
      try {
        return { documentos: [], ...JSON.parse(localStorage.getItem(k) ?? "{}") } as AvanceAlta
      } catch {
        return { documentos: [] }
      }
    },
    guardar: (a) => {
      try {
        localStorage.setItem(k, JSON.stringify(a))
      } catch {
        // Sin almacenamiento: el reintento puede repetir un paso; el backend rechaza la matrícula duplicada.
      }
    },
  }
}

const DUPLICADA = /ya tiene una matr[ií]cula en ese mismo grado y per[ií]odo/i

export const ALTA_YA_REGISTRADA =
  "La matrícula ya estaba registrada (un envío anterior llegó al servidor). Revise sus documentos desde Editar matrícula."

async function crearMatriculaPasos(
  {
    values,
    pkUsuarioEstudiante: providedPkUsuarioEstudiante,
    pkUsuarioAcudiente: providedPkUsuarioAcudiente,
  }: Omit<CreateMatriculaMutationInput, "files" | "evidenciaRetiro">,
  files: MatriculaSupportFiles,
  evidenciaRetiro: File | null,
  avance: Avance,
): Promise<CreateMatriculaResult & { nota?: string; retiroError?: string; contactoError?: string }> {
  let estado = avance.leer()
  const marcar = (cambio: Partial<AvanceAlta>) => {
    estado = { ...estado, ...cambio }
    avance.guardar(estado)
  }

  if (!estado.matriculaId) {
    const sedes = await fetchSedeOptions()
    const { sede, ambigua } = resolverSede(sedes, {
      campusId: values.academic.campusId,
      campus: values.academic.campus,
    })
    if (ambigua) {
      throw new Error(
        `Hay una sede llamada "${values.academic.campus}" en más de uno de tus establecimientos: vuelve a elegir la sede.`,
      )
    }
    if (!sede) {
      throw new Error(`No se encontró la sede "${values.academic.campus}".`)
    }

    const jornadas = await fetchSedeJornadasActivas(sede.pk_sede)
    const jornada = jornadas.find((j) => j.nombre === values.academic.shift)
    if (!jornada) {
      throw new Error(`No se encontró la jornada "${values.academic.shift}" para esta sede.`)
    }

    // Antes de la cuenta del estudiante: el `PK_TGRADO` decide si es usuario administrado.
    // El periodo elegido en el bloque 2.1 (modalidad y ciclo); sin él, el vigente.
    const periodoId = values.academic.periodoId
      ? Number(values.academic.periodoId)
      : await fetchPeriodoResolverMatricula(sede.pk_sede, jornada.id)
    const gradoValor = Number(values.academic.grade)
    const grados = periodoId != null ? await fetchGrados(periodoId) : []
    const gradoId = grados.find((g) => g.valor === gradoValor)?.id ?? null

    // Estudiante y acudiente en paralelo, salvo que compartan documento (se crearía dos veces).
    // Las dos buscan primero por documento: un reintento reusa la cuenta ya creada.
    const mismoDocumento =
      values.guardian.documentType === values.student.documentType &&
      values.guardian.documentNumber === values.student.documentNumber
    const estudiante = () => resolvePkUsuarioEstudiante(values, providedPkUsuarioEstudiante, gradoId)
    const acudiente = () => resolvePkUsuarioAcudiente(values, providedPkUsuarioAcudiente)
    const [pkUsuarioEstudiante, pkUsuarioAcudiente] = mismoDocumento
      ? [await estudiante(), await acudiente()]
      : await Promise.all([estudiante(), acudiente()])

    const body = toCreateMatriculaBody(values, {
      sedeId: sede.pk_sede,
      jornadaId: jornada.id,
      pkUsuarioEstudiante,
      pkUsuarioAcudiente,
    })

    const yaSalio = estado.enviado === true
    marcar({ enviado: true })
    let respuesta: RawCreateMatriculaResponse | { rows: RawCreateMatriculaResponse[] }
    try {
      respuesta = await postMultipart<RawCreateMatriculaResponse | { rows: RawCreateMatriculaResponse[] }>(
        "/eval-col/cobertura-academica/matricula",
        body,
        {
          DOCUMENTO_DE_IDENTIDAD_DEL_ESTUDIANTE: files.studentIdDocument[0] ?? null,
          CERTIFICADO_DE_ESTUDIOS_DEL_ANO_ANTERIOR: files.previousYearCertificate[0] ?? null,
          CERTIFICADO_MEDICO_DEL_ESTUDIANTE: files.medicalCertificate[0] ?? null,
          FOTO_DEL_ESTUDIANTE: files.studentPhoto[0] ?? null,
        },
      )
    } catch (error) {
      // Un envío anterior llegó al servidor pero la respuesta se perdió: no es un error del usuario.
      if (yaSalio && DUPLICADA.test(getErrorMessage(error))) {
        return { ...resultadoLocal(values, ""), nota: ALTA_YA_REGISTRADA }
      }
      throw error
    }

    // El back responde { rows: [fila] }; el mock, la fila sola. Sin esto el alta iba a /detalle/undefined/editar.
    const raw = "rows" in respuesta ? respuesta.rows[0] : respuesta
    if (raw?.pk_tmatricula == null) throw new Error("La matrícula se guardó, pero el servidor no devolvió su número.")
    marcar({ matriculaId: String(raw.pk_tmatricula) })
  }
  const matriculaId = estado.matriculaId as string

  const pendientes = files.otherDocuments.map((file, i) => ({ file, i })).filter(({ i }) => !estado.documentos.includes(i))
  const subidas = await Promise.allSettled(pendientes.map(({ file }) => addMatriculaDocumento(matriculaId, file)))
  marcar({ documentos: [...estado.documentos, ...pendientes.filter((_, j) => subidas[j].status === "fulfilled").map((p) => p.i)] })
  const failedOtherDocuments = pendientes.filter((_, j) => subidas[j].status === "rejected").map((p) => p.file)

  // Bloque 15: el alta ya matriculó las obligatorias; acá van la media técnica y lo elegido.
  let asignaturasError: string | undefined
  const asignaturas = { academic: values.academic, cambios: values.asignaturas ?? {} }
  if (!estado.asignaturas && hasAsignaturasParaGuardar(asignaturas)) {
    try {
      await saveMatriculaAsignaturas({ matriculaId, ...asignaturas })
      marcar({ asignaturas: true })
    } catch (error) {
      asignaturasError = getErrorMessage(error)
    }
  }

  // Solicitud de retiro del colegio anterior (traslado), si la pidió al matricular.
  let retiroError: string | undefined
  if (evidenciaRetiro && !estado.retiro) {
    try {
      await solicitarRetiro(matriculaId, evidenciaRetiro)
      marcar({ retiro: true })
    } catch (error) {
      retiroError = getErrorMessage(error)
    }
  }

  let contactoError: string | undefined
  if (!estado.contacto) {
    try {
      await actualizarContacto(values.student.documentNumber.trim(), values.studentContact)
      await actualizarContacto(values.guardian.documentNumber.trim(), values.guardianContact)
      marcar({ contacto: true })
    } catch (error) {
      contactoError = getErrorMessage(error)
    }
  }

  return { ...resultadoLocal(values, matriculaId), failedOtherDocuments, asignaturasError, retiroError, contactoError }
}

function resultadoLocal(values: CreateMatriculaInput, matriculaId: string): CreateMatriculaResult {
  const matricula: Matricula = {
    id: matriculaId,
    documentNumber: values.student.documentNumber,
    firstName: values.student.firstName,
    lastName: values.student.lastName,
    institution: "",
    campus: values.academic.campus,
    shift: values.academic.shift,
    educationLevel: "PREESCOLAR",
    grade: Number(values.academic.grade) || 0,
    group: values.academic.group,
    enrollmentDate: new Date().toISOString(),
    guardian: `${values.guardian.firstName} ${values.guardian.lastName}`.trim(),
    status: "Cursando",
    hasGrades: false,
  }
  return { matricula, homologation: null, failedOtherDocuments: [] }
}

/**
 * Fase 2 offline: el alta completa (cuentas, matrícula, documentos, asignaturas y solicitud de
 * retiro) es UNA op compuesta de la outbox, en ese orden. Sin red se guarda con sus archivos
 * cifrados en la cola y se hace al reconectar; los pasos ya hechos no se repiten (`AvanceAlta`).
 */
interface AltaPayload {
  values: CreateMatriculaInput
  pkUsuarioEstudiante: number | null
  pkUsuarioAcudiente: number | null
  /** Clave del archivo en la cola por campo (o null). */
  archivos: Record<"studentIdDocument" | "previousYearCertificate" | "medicalCertificate" | "studentPhoto", string | null>
  otros: string[]
  retiro: string | null
}

const CAMPOS_ARCHIVO = ["studentIdDocument", "previousYearCertificate", "medicalCertificate", "studentPhoto"] as const

registerOutboxHandler<AltaPayload>({
  kind: "matricula.crear",
  version: 1,
  entityKey: (p) => `matricula:nueva:${p.values.student.documentType}:${p.values.student.documentNumber}`,
  async send(p, ctx) {
    const archivo = (clave: string | null) => (clave ? ctx.getFile(clave) : Promise.resolve(null))
    const [principales, otros, retiro] = await Promise.all([
      Promise.all(CAMPOS_ARCHIVO.map((c) => archivo(p.archivos[c]))),
      Promise.all(p.otros.map((k) => ctx.getFile(k))),
      archivo(p.retiro),
    ])
    const files: MatriculaSupportFiles = {
      studentIdDocument: principales[0] ? [principales[0]] : [],
      previousYearCertificate: principales[1] ? [principales[1]] : [],
      medicalCertificate: principales[2] ? [principales[2]] : [],
      studentPhoto: principales[3] ? [principales[3]] : [],
      otherDocuments: otros,
      signedSheet: [],
    }
    // Online (envío directo) el avance vive en memoria; desde la cola, en el equipo por op.
    const avance = ctx.background ? avancePersistente(ctx.idempotencyKey) : avanceEnMemoria()
    return crearMatriculaPasos(p, files, retiro, avance)
  },
  noteOf: (r) => {
    const res = r as CreateMatriculaResult & { nota?: string; retiroError?: string; contactoError?: string }
    if (res?.nota) return res.nota
    if (res?.failedOtherDocuments?.length) return "Matrícula registrada, pero algunos documentos no se cargaron: agréguelos desde Editar matrícula."
    if (res?.retiroError) return `Matrícula registrada, pero no se envió la solicitud de retiro: ${res.retiroError}`
    if (res?.asignaturasError) return `Matrícula registrada, pero no se guardaron las asignaturas: ${res.asignaturasError}`
    if (res?.contactoError) return `Matrícula registrada, pero no se actualizó el teléfono o el correo: ${res.contactoError}`
    return null
  },
  invalidates: () => [matriculaKeys.all],
  describe: (p) => ({
    titulo: "Nueva matrícula",
    detalle: `${p.values.student.firstName} ${p.values.student.lastName} · ${p.values.student.documentNumber}`.trim(),
    ruta: "/app/cobertura/matricula",
  }),
})

async function createMatricula({
  files,
  evidenciaRetiro,
  ...datos
}: CreateMatriculaMutationInput): Promise<CreateMatriculaResult & { queued?: boolean; retiroError?: string; contactoError?: string }> {
  const archivos: Record<string, File> = {}
  const clave = (nombre: string, file: File | undefined) => {
    if (!file) return null
    archivos[nombre] = file
    return nombre
  }
  const payload: AltaPayload = {
    ...datos,
    archivos: {
      studentIdDocument: clave("studentIdDocument", files.studentIdDocument[0]),
      previousYearCertificate: clave("previousYearCertificate", files.previousYearCertificate[0]),
      medicalCertificate: clave("medicalCertificate", files.medicalCertificate[0]),
      studentPhoto: clave("studentPhoto", files.studentPhoto[0]),
    },
    otros: files.otherDocuments.map((f, i) => clave(`otro-${i}`, f) as string),
    retiro: clave("retiro", evidenciaRetiro ?? undefined),
  }
  const r = await runOrQueue<AltaPayload, CreateMatriculaResult & { retiroError?: string; contactoError?: string }>("matricula.crear", payload, { files: archivos })
  return r.queued ? { ...resultadoLocal(datos.values, ""), queued: true } : r.result
}

interface UseCreateMatriculaOptions {
  mutationConfig?: MutationConfig<typeof createMatricula>
}

export function useCreateMatricula({ mutationConfig }: UseCreateMatriculaOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: createMatricula,
    networkMode: "always",
    onSuccess: (...args) => {
      if (!args[0].queued) invalidarMatriculas(queryClient)
      onSuccess?.(...args)
    },
    ...restConfig,
  })
}
