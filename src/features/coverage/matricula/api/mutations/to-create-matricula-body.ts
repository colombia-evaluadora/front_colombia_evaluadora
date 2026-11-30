import type { CreateMatriculaInput } from "@/features/coverage/matricula/api/types/matricula"

function toIntOrNull(value: string | undefined | null): number | null {
  if (!value) return null
  const parsed = Number(value)
  return Number.isNaN(parsed) ? null : parsed
}

function toTextOrNull(value: string | undefined | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

// Los Sí/No del alta se contestan con un interruptor: apagado (o sin tocar) es No.
function toBoolSN(value: string | undefined | null): "S" | "N" {
  return value === "Sí" ? "S" : "N"
}

export interface CreateMatriculaBodyContext {
  sedeId: number
  jornadaId: number
  pkUsuarioEstudiante: number
  pkUsuarioAcudiente: number
}

export function toCreateMatriculaBody(
  values: CreateMatriculaInput,
  context: CreateMatriculaBodyContext,
) {
  const { academic, student, studentAddress, previousYear, originSector, conflictVictim } = values
  const { complementary, benefits, guardian, guardianAddress, guardianEmployment } = values

  return {
    SEDE: context.sedeId,
    JORNADA: context.jornadaId,
    GRUPO: toIntOrNull(academic.group),
    CARACTER_ESPECIALIDAD_ENFASIS: toIntOrNull(academic.specialty),
    PK_USUARIO_ESTUDIANTE: context.pkUsuarioEstudiante,
    ETNIA_RESGUARDO: toIntOrNull(student.ethnicity),
    CONDICIONES_ESPECIALES_DEL_ESTUDIANTE: toIntOrNull(complementary.specialConditions),
    TALENTO_DEL_ESTUDIANTE: toIntOrNull(complementary.talent),
    LUGAR_EXPEDICION_DOCUMENTO_ESTUDIANTE_MUNICIPIO: toIntOrNull(student.documentExpedition.municipality),
    LUGAR_DE_NACIMIENTO_MUNICIPIO: toIntOrNull(student.birthPlace.municipality),
    LUGAR_DE_RESIDENCIA_MUNICIPIO_ESTUDIANTE: toIntOrNull(studentAddress.municipality),
    DIRECCION_DEL_ESTUDIANTE: toTextOrNull(studentAddress.address),
    BARRIO_DEL_ESTUDIANTE: toTextOrNull(studentAddress.neighborhood ?? ""),
    GEOREFERENCIACION: toTextOrNull(studentAddress.location ?? ""),
    ESTRATO_SOCIO_ECONOMICO_DEL_ESTUDIANTE: toIntOrNull(complementary.socioeconomicStratum),
    SISBEN: toIntOrNull(complementary.sisben),
    SITUACION_DEL_ANO_ANTERIOR: toIntOrNull(previousYear.situation),
    ESTUDIANTE_NUEVO: "S",
    CONDICION_DEL_ESTUDIANTE_FIN_DEL_ANO_ANTERIOR: toIntOrNull(previousYear.condition),
    NOMBRE_DE_LA_INSTITUCION_ANTERIOR: toTextOrNull(previousYear.previousInstitution),
    // BIGINT (catálogo), confirmado por la colección "editar y movimientos"
    // -- pero el form todavía lo captura como texto libre (no hay catálogo
    // asociado en la UI), así que esto va a mandar `null` salvo que el
    // valor ya sea numérico. Pendiente: convertir el campo a un select real.
    INSTITUCION_BIENESTAR_DE_ORIGEN: toIntOrNull(previousYear.welfareInstitution),
    PROVIENE_DE_SECTOR_PRIVADO: toBoolSN(originSector.fromPrivateSector),
    PROVIENE_DE_OTRO_MUNICIPIO: toBoolSN(originSector.fromAnotherMunicipality),
    CUAL: toTextOrNull(originSector.whichMunicipality),
    POBLACION_VICTIMA_CONFLICTO: toIntOrNull(conflictVictim.population),
    ULTIMO_MUNICIPIO_EXPULSOR: toIntOrNull(conflictVictim.lastExpellingMunicipality),
    EPS: toTextOrNull(complementary.eps),
    ARS: toTextOrNull(complementary.ars),
    SUBSIDIADO: toBoolSN(benefits.subsidized),
    FUENTE_DE_RECURSOS: toIntOrNull(benefits.fundingSource),
    ALUMNOS_MADRE_CABEZA_DE_FAMILIA: toBoolSN(benefits.headOfHouseholdStudent),
    HIJOS_DE_MADRE_CABEZA_DE_FAMILIA: toBoolSN(benefits.headOfHouseholdChildren),
    VETERANOS_DE_LA_FUERZA_PUBLICA: toBoolSN(benefits.publicForceVeteran),
    HEROES_DE_LA_NACION: toBoolSN(benefits.nationalHeroes),
    PK_USUARIO_ACUDIENTE: context.pkUsuarioAcudiente,
    PARENTESCO: toIntOrNull(guardian.relationship),
    LUGAR_EXPEDICION_DOCUMENTO_ACUDIENTE_MUNICIPIO: toIntOrNull(guardian.documentExpedition.municipality),
    LUGAR_DE_RESIDENCIA_MUNICIPIO_ACUDIENTE: toIntOrNull(guardianAddress.municipality),
    DIRECCION_DE_ACUDIENTE: toTextOrNull(guardianAddress.address),
    PROFESION_ACUDIENTE: toTextOrNull(guardianEmployment.profession),
    NOMBRE_DE_LA_ENTIDAD_ACUDIENTE: toTextOrNull(guardianEmployment.entityName),
    DIRECCION_DE_LA_ENTIDAD_ACUDIENTE: toTextOrNull(guardianEmployment.entityAddress),
    TELEFONO_DE_LA_ENTIDAD_ACUDIENTE: toTextOrNull(guardianEmployment.entityPhone),
    CARGO_ENTIDAD_ACUDIENTE: toTextOrNull(guardianEmployment.entityPosition),
    ...camposNuevosBody(values),
  }
}

/**
 * Bloques 2.1, 2.2 y 2.8 (internado, autorización, digitación SIMAT, país, lengua,
 * migratoria, apoyo, trastorno, IPS, tipo de sangre y SRPA). El SSO los declara en los endpoints de crear
 * y editar (V179); el núcleo es fn_matricula_datos_complementarios_guardar_interno.
 */
export function camposNuevosBody(values: CreateMatriculaInput) {
  const { academic, student, complementary } = values
  return {
    INTERNADO: toIntOrNull(academic.internado),
    AUTORIZACION_DATOS: academic.autorizacionDatos ? "S" : "N",
    FK_FUNCIONARIO_DIGITA_SIMAT: toIntOrNull(academic.funcionarioDigitaSimat ?? ""),
    FECHA_DIGITACION_SIMAT: toTextOrNull(academic.fechaDigitacionSimat ?? ""),
    PAIS_ORIGEN: toIntOrNull(student.paisOrigen),
    LENGUA_MATERNA: toIntOrNull(student.lenguaMaterna),
    CONDICION_MIGRATORIA: toIntOrNull(student.condicionMigratoria),
    APOYO_ACADEMICO_ESPECIAL: toIntOrNull(complementary.apoyoAcademico),
    TRASTORNO_ESPECIFICO: toIntOrNull(complementary.trastorno),
    IPS: toTextOrNull(complementary.ips ?? ""),
    GRUPO_SANGUINEO: toIntOrNull(complementary.tipoSangre ?? ""),
    SITUACION_SRPA: toIntOrNull(complementary.srpa),
    FECHA_INICIO_MEDIDA: toTextOrNull(complementary.srpaInicio),
    FECHA_FIN_MEDIDA: toTextOrNull(complementary.srpaFin),
  }
}
