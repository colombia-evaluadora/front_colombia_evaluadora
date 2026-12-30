import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { postMultipart } from "@/lib/files"

import { resolvePkUsuarioAcudiente } from "@/features/coverage/matricula/api/mutations/create-matricula"
import { registerMatriculaPersona } from "@/features/coverage/matricula/api/mutations/register-matricula-persona"
import { registerUsuarioAdministrado } from "@/features/coverage/matricula/api/mutations/register-usuario-administrado"
import { findMatriculaUsuarioPorDocumento } from "@/features/coverage/matricula/api/query/use-matricula-usuario-por-documento"
import type { CreateMatriculaInput } from "@/features/coverage/matricula/api/types/matricula"
import { isPreescolarPrimariaGrado } from "@/features/coverage/matricula/utils/matricula-grado-rules"

import {
  INSCRIPCIONES_BASE,
  fetchOpcionesCupo,
  inscripcionesKeys,
  type PeriodoOpcionCupo,
} from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import { aSocioeconomico } from "@/features/coverage/inscripcion-reservas/api/types/socioeconomico"
import { aPersona } from "@/features/coverage/inscripcion-reservas/api/types/persona"
import type {
  EditarInscripcionInput,
  OpcionCupoInput,
} from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"

// El back (sso V425) recibe usuarios e ids: aquí se resuelven desde lo que llena el formulario.

/** Una opción (establecimiento, sede y jornada por nombre) del grado → `{periodo, grado}`, con la cascada del back. */
export async function resolverOpcion(o: OpcionCupoInput, grado: string, n = 1) {
  return resolverEn(await fetchOpcionesCupo(), o, grado, n)
}

async function resolverOpciones(input: EditarInscripcionInput) {
  const nuevas = input.opciones.some((o) => !o.guardada)
  const periodos = nuevas ? await fetchOpcionesCupo() : []
  return input.opciones.map((o, i) => o.guardada ?? resolverEn(periodos, o, input.grado, i + 1))
}

function resolverEn(
  periodos: PeriodoOpcionCupo[],
  o: OpcionCupoInput,
  nombreGrado: string,
  n: number,
) {
  const periodo = periodos.find(
    (p) => p.establecimiento === o.establecimiento && p.sede === o.sede && p.jornada === o.jornada,
  )
  if (!periodo) {
    throw new Error(
      `Opción ${n}: ${o.establecimiento} · ${o.sede} · ${o.jornada} ya no recibe inscripciones.`,
    )
  }
  const grado = periodo.grados.find((g) => g.nombre === nombreGrado)
  if (!grado)
    throw new Error(`Opción ${n}: ${o.sede} · ${o.jornada} no ofrece el grado ${nombreGrado}.`)
  return { periodo: periodo.periodoId, grado: grado.id }
}

/** Usuario del aspirante: el existente por documento o uno nuevo (administrado si no tiene correo). */
async function resolverUsuarioAspirante(input: EditarInscripcionInput, gradoId: number) {
  const { student, studentContact } = input.datos
  const found = await findMatriculaUsuarioPorDocumento(
    Number(student.documentType),
    student.documentNumber,
  )
  if (found) return found.pkTusuario
  const base = {
    documentTypeId: Number(student.documentType),
    documentNumber: student.documentNumber,
    firstName: student.firstName,
    secondName: student.secondName,
    lastName: student.lastName,
    secondLastName: student.secondLastName,
    genderId: Number(student.gender),
    birthDate: student.birthDate,
  }
  if (isPreescolarPrimariaGrado(input.grado) || !studentContact.email) {
    return (await registerUsuarioAdministrado({ ...base, gradoId })).pkTusuario
  }
  return (
    await registerMatriculaPersona({
      ...base,
      phone: studentContact.phone,
      email: studentContact.email,
    })
  ).pkTusuario
}

// `resolvePkUsuarioAcudiente` solo lee las secciones de la persona, no `academic`.
const usuarioAcudiente = (input: EditarInscripcionInput) =>
  resolvePkUsuarioAcudiente(input.datos as CreateMatriculaInput, null)

const camposComunes = (
  input: EditarInscripcionInput,
  opciones: { periodo: number; grado: number }[],
) => ({
  FK_TLV_PARENTESCO: input.datos.guardian.relationship
    ? Number(input.datos.guardian.relationship)
    : null,
  DOCUMENTO_HERMANO: input.documentoHermano,
  PAIS_ORIGEN: input.paisOrigen || null,
  LENGUA_MATERNA: input.lenguaMaterna || null,
  CONDICION_MIGRATORIA: input.condicionMigratoria || null,
  // Lo leen los criterios de prioridad (sso TINSCRIPCION_SOCIOECONOMICO).
  SOCIOECONOMICO: JSON.stringify(aSocioeconomico(input.datos)),
  PERSONA: JSON.stringify(aPersona(input.datos)),
  // JSONB viaja como texto JSON.
  OPCIONES: JSON.stringify(opciones),
})

// Multipart por la foto: file-service la guarda y pasa su `pk_tarchivo` en `FK_ARCHIVO_FOTO`.
async function editarInscripcion(input: EditarInscripcionInput, _req?: AxiosRequestConfig) {
  const [opciones, acudiente] = await Promise.all([
    resolverOpciones(input),
    usuarioAcudiente(input),
  ])
  await postMultipart(
    `/eval-col${INSCRIPCIONES_BASE}/${input.id}/editar`,
    { FK_TUSUARIO_ACUDIENTE: acudiente, ...camposComunes(input, opciones) },
    { FK_ARCHIVO_FOTO: input.foto },
  )
}

export function useEditarInscripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: editarInscripcionCola,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inscripcionesKeys.all }),
  })
}

// Nueva inscripción: el back asigna número y estado Inscrita.
async function crearInscripcion(input: EditarInscripcionInput, _req?: AxiosRequestConfig) {
  const opciones = await resolverOpciones(input)
  const estudiante = await resolverUsuarioAspirante(input, opciones[0].grado)
  const acudiente = await usuarioAcudiente(input)
  const r = await postMultipart<{
    rows: { datos: { id: number; numeroInscripcion: string; autorizacionPendiente?: boolean } }[]
  }>(
    `/eval-col${INSCRIPCIONES_BASE}`,
    {
      FK_TUSUARIO_ESTUDIANTE: estudiante,
      FK_TUSUARIO_ACUDIENTE: acudiente,
      AUTORIZA_DATOS: input.autorizaDatos,
      ...camposComunes(input, opciones),
    },
    { FK_ARCHIVO_FOTO: input.foto },
  )
  const d = r.rows[0]?.datos
  return {
    id: d?.id ?? null,
    numeroInscripcion: d?.numeroInscripcion ?? "",
    // Regla 81: true si quedó algún establecimiento de las opciones sin autorización.
    autorizacionPendiente: d?.autorizacionPendiente === true,
  }
}

export function useCrearInscripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: crearInscripcionCola,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inscripcionesKeys.all }),
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const editarInscripcionCola = encolable({
  kind: "cobertura.editarInscripcion",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Editar inscripcion", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [inscripcionesKeys.all],
  send: editarInscripcion,
})

const crearInscripcionCola = encolable({
  kind: "cobertura.crearInscripcion",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Crear inscripcion", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [inscripcionesKeys.all],
  send: crearInscripcion,
})
