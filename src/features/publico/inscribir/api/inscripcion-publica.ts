import { useQuery } from "@tanstack/react-query"

import type { CatalogosFijos } from "@/features/coverage/matricula/api/query/catalogos-fijos"
import {
  MATRICULA_CATALOG_CATEGORIA,
  type MatriculaCatalogKey,
  type MatriculaCatalogOption,
} from "@/features/coverage/matricula/api/query/use-matricula-catalog-select"
import type { CreateMatriculaInput } from "@/features/coverage/matricula/api/types/matricula"
import type { DepartmentOption } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import type { PeriodoOpcionCupo } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import { publicService } from "@/features/publico/consultar/api/consulta-publica"
import { aPersona } from "@/features/coverage/inscripcion-reservas/api/types/persona"
import { aSocioeconomico } from "@/features/coverage/inscripcion-reservas/api/types/socioeconomico"

/**
 * Inscripción pública (U.2, sso V425/V426): filas públicas de query-service por
 * `POST /eval-col/public/service`. El gate del registro es el código de 6 dígitos que
 * llega al correo del acudiente (15 min, 5 intentos); los límites por correo e IP los
 * aplica el backend. Captcha: las filas tienen `CAPTCHA='false'` hasta decidir el
 * proveedor; al encenderlo, el token del widget viaja en el header `X-Captcha-Token`
 * (ver `CaptchaVerifier` del SSO) y aquí solo hay que agregarlo a `publicService`.
 */
export const UUID_CONTEXTO = "eval-col-inscripcion-publica-contexto-v1"
export const UUID_REGISTRO_CODIGO = "eval-col-inscripcion-publica-registro-codigo-v1"
export const UUID_REGISTRAR = "eval-col-inscripcion-publica-registrar-v1"
export const UUID_HERMANO = "eval-col-inscripcion-publica-hermano-v1"
export const UUID_REGISTRO_AUTORIZAR = "eval-col-inscripcion-publica-registro-autorizar-v1"

/** Autorizar ahora justo después de guardar (U.2.CON.1b): mismo correo y código del registro (30 min). */
export async function autorizarTrasRegistro(correo: string, codigo: string, establecimientos: number[]) {
  const d = await publicService<{ encontrada: boolean; mensaje?: string }>(UUID_REGISTRO_AUTORIZAR, {
    "BODY.CORREO": correo.trim().toLowerCase(),
    "BODY.CODIGO": codigo,
    "BODY.ESTABLECIMIENTOS": establecimientos,
  })
  if (!d?.encontrada) throw new Error(d?.mensaje || "El código ya no es válido. Autorice desde Consultar inscripción.")
}

/** `verificado: false` = límite por IP superado: el registro lo vuelve a comprobar al guardar. */
export type ResultadoHermano = { verificado: true; encontrado: boolean } | { verificado: false; mensaje: string }

/** Paso 4 (U.2.PAS.5): ¿el hermano tiene matrícula vigente en algún establecimiento de las opciones? */
export async function comprobarHermano(documento: string, periodos: number[]): Promise<ResultadoHermano> {
  const d = await publicService<{ verificado: boolean; encontrado?: boolean; mensaje?: string }>(UUID_HERMANO, {
    "BODY.DOCUMENTO": documento,
    "BODY.OPCIONES": JSON.stringify(periodos.map((periodo) => ({ periodo }))),
  })
  if (!d?.verificado) return { verificado: false, mensaje: d?.mensaje ?? "" }
  return { verificado: true, encontrado: Boolean(d.encontrado) }
}

export function useComprobarHermano(documento: string, periodos: number[], habilitado: boolean) {
  return useQuery({
    queryKey: ["inscripcion-publica", "hermano", documento, periodos],
    queryFn: () => comprobarHermano(documento, periodos),
    enabled: habilitado,
    staleTime: Infinity,
  })
}

export interface CatalogosPublicosRow {
  listas?: Record<string, MatriculaCatalogOption[]>
  etnias?: CatalogItem[]
  discapacidades?: CatalogItem[]
  municipios?: { id: number; nombre: string; departamento: string }[]
}

export interface ContextoInscripcion {
  habilitada: boolean
  maxOpciones?: number
  opciones: PeriodoOpcionCupo[]
  catalogos?: CatalogosPublicosRow
}

export async function fetchContextoInscripcion(): Promise<ContextoInscripcion> {
  const d = await publicService<ContextoInscripcion>(UUID_CONTEXTO, {})
  return { habilitada: Boolean(d?.habilitada), maxOpciones: d?.maxOpciones, opciones: d?.opciones ?? [], catalogos: d?.catalogos }
}

export const contextoInscripcionKey = ["inscripcion-publica", "contexto"] as const

export function useContextoInscripcionQuery() {
  return useQuery({ queryKey: contextoInscripcionKey, queryFn: fetchContextoInscripcion, staleTime: 5 * 60_000 })
}

/** Listas por categoría del backend → catálogos fijos de las secciones de matrícula. */
export function toCatalogosFijos(c: CatalogosPublicosRow | undefined): CatalogosFijos {
  const fijos: CatalogosFijos = { etnias: c?.etnias ?? [], discapacidades: c?.discapacidades ?? [] }
  for (const key of Object.keys(MATRICULA_CATALOG_CATEGORIA) as MatriculaCatalogKey[]) {
    fijos[key] = c?.listas?.[MATRICULA_CATALOG_CATEGORIA[key]] ?? []
  }
  return fijos
}

export const motivosAnulacionDe = (c: CatalogosPublicosRow | undefined) => c?.listas?.MOTIVO_ANULACION_INSCRIPCION ?? []

/** Municipios planos → departamentos con sus municipios (lo que piden las secciones de domicilio). */
export function toDepartamentos(municipios: CatalogosPublicosRow["municipios"]): DepartmentOption[] {
  const porDepto = new Map<string, DepartmentOption["municipalities"]>()
  for (const m of municipios ?? []) {
    const lista = porDepto.get(m.departamento) ?? []
    lista.push({ id: m.id, name: m.nombre })
    porDepto.set(m.departamento, lista)
  }
  return Array.from(porDepto, ([name, municipalities]) => ({ name, municipalities }))
}

/** Pide el código al correo del acudiente. Devuelve el mensaje si el backend no lo envió (límites o bloqueo de 15 min). */
export async function pedirCodigoRegistro(correo: string, captchaToken?: string | null): Promise<{ mensaje: string; bloqueado: boolean } | null> {
  const d = await publicService<{ enviado: boolean; mensaje?: string; bloqueado?: boolean }>(UUID_REGISTRO_CODIGO, {
    "BODY.CORREO": correo.trim().toLowerCase(),
  }, captchaToken)
  if (d?.enviado) return null
  return { mensaje: d?.mensaje || "No fue posible enviar el código. Intente de nuevo.", bloqueado: d?.bloqueado === true }
}

interface PersonaPublica {
  tipoDocumento: number
  documento: string
  primerNombre: string
  segundoNombre: string
  primerApellido: string
  segundoApellido: string
  genero: number
  fechaNacimiento: string | null
  telefono: string | null
}

export interface RegistroInput {
  datos: Pick<CreateMatriculaInput, "student" | "studentContact" | "guardian" | "guardianContact"> &
    Partial<
      Pick<
        CreateMatriculaInput,
        | "studentAddress"
        | "guardianAddress"
        | "guardianEmployment"
        | "previousYear"
        | "originSector"
        | "conflictVictim"
        | "complementary"
        | "benefits"
      >
    >
  correo: string
  codigo: string
  /** `{periodo, grado}` ya resueltos de la cascada. */
  opciones: { periodo: number; grado: number }[]
  documentoHermano: string | null
  paisOrigen: string | null
  lenguaMaterna: string | null
  condicionMigratoria: string | null
  autorizaDatos: boolean
}

export type ResultadoRegistro =
  | { registrada: true; numeroInscripcion: string; autorizacionPendiente: boolean; mensaje: string }
  | { registrada: false; mensaje: string; intentosRestantes: number | null }

/** Body del uuid de registro (exportado para probar el contrato). */
export function toRegistroParams(input: RegistroInput): Record<string, unknown> {
  const { student, studentContact, guardian, guardianContact } = input.datos
  const aspirante: PersonaPublica = {
    tipoDocumento: Number(student.documentType),
    documento: student.documentNumber.trim(),
    primerNombre: student.firstName.trim(),
    segundoNombre: student.secondName.trim(),
    primerApellido: student.lastName.trim(),
    segundoApellido: student.secondLastName.trim(),
    genero: Number(student.gender),
    fechaNacimiento: student.birthDate || null,
    telefono: studentContact.phone || null,
  }
  const acudiente: PersonaPublica = {
    tipoDocumento: Number(guardian.documentType),
    documento: guardian.documentNumber.trim(),
    primerNombre: guardian.firstName.trim(),
    segundoNombre: guardian.secondName.trim(),
    primerApellido: guardian.lastName.trim(),
    segundoApellido: guardian.secondLastName.trim(),
    genero: Number(guardian.gender),
    fechaNacimiento: null,
    telefono: guardianContact.phone || null,
  }
  // JSONB viaja como texto JSON; los opcionales vacíos no se mandan (el validador de longitudes los rechazaría).
  const params: Record<string, unknown> = {
    "BODY.CORREO": input.correo.trim().toLowerCase(),
    "BODY.CODIGO": input.codigo,
    "BODY.ASPIRANTE": JSON.stringify(aspirante),
    "BODY.ACUDIENTE": JSON.stringify(acudiente),
    "BODY.FK_TLV_PARENTESCO": Number(guardian.relationship),
    "BODY.OPCIONES": JSON.stringify(input.opciones),
    "BODY.AUTORIZA_DATOS": input.autorizaDatos,
  }
  if (input.documentoHermano) params["BODY.DOCUMENTO_HERMANO"] = input.documentoHermano
  if (input.paisOrigen) params["BODY.PAIS_ORIGEN"] = input.paisOrigen
  if (input.lenguaMaterna) params["BODY.LENGUA_MATERNA"] = input.lenguaMaterna
  if (input.condicionMigratoria) params["BODY.CONDICION_MIGRATORIA"] = input.condicionMigratoria
  // Lo leen los criterios de prioridad (sso TINSCRIPCION_SOCIOECONOMICO).
  const { previousYear, originSector, conflictVictim, complementary, benefits } = input.datos
  const { studentAddress, guardianAddress, guardianEmployment } = input.datos
  // El back solo la guarda en las personas que crea: a las que ya existen no las toca (Regla 31).
  if (studentAddress && guardianAddress && guardianEmployment && complementary) {
    params["BODY.PERSONA"] = JSON.stringify(
      aPersona({ student, studentAddress, studentContact, complementary, guardian, guardianAddress, guardianContact, guardianEmployment }),
    )
  }
  if (previousYear && originSector && conflictVictim && complementary && benefits) {
    params["BODY.SOCIOECONOMICO"] = JSON.stringify(
      aSocioeconomico({ previousYear, originSector, conflictVictim, complementary, benefits }),
    )
  }
  return params
}

export async function registrarInscripcion(input: RegistroInput): Promise<ResultadoRegistro> {
  const d = await publicService<{
    registrada: boolean
    numeroInscripcion?: string
    autorizacionPendiente?: boolean
    mensaje?: string
    intentosRestantes?: number | null
  }>(UUID_REGISTRAR, toRegistroParams(input))
  if (!d?.registrada) {
    return {
      registrada: false,
      mensaje: d?.mensaje || "No fue posible registrar la inscripción.",
      intentosRestantes: d?.intentosRestantes ?? null,
    }
  }
  const numero = d.numeroInscripcion ?? ""
  return {
    registrada: true,
    numeroInscripcion: numero,
    autorizacionPendiente: d.autorizacionPendiente === true,
    mensaje: d.mensaje || `Inscripción ${numero} registrada.`,
  }
}
