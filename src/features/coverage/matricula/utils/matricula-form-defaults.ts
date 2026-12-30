import type {
  CreateMatriculaInput,
  MatriculaAcademicInfo,
  MatriculaContact,
  MatriculaDeptMunicipio,
  MatriculaResidence,
} from "@/features/coverage/matricula/api/types/matricula"
import { SUPPORT_FILE_FIELDS, type MatriculaSupportFiles } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import type { Municipality } from "@/features/establishment/institution/api/types/location"
import { MATRICULA_FIELD_CATALOG } from "@/features/coverage/matricula/utils/matricula-field-catalog"
import { isFieldRequired, isFieldVisible, type MatriculaFieldSettingsMap } from "@/features/coverage/matricula/utils/matricula-field-settings"
import { isPreescolarPrimariaGrado } from "@/features/coverage/matricula/utils/matricula-grado-rules"
import { CORREO_REGEX, MENSAJE_CORREO_INVALIDO } from "@/lib/email-address"
import {
  documentoValido,
  errorDeFormato,
  esVictima,
  MATRICULA_FORMATOS,
  type MatriculaValidacionOpciones,
} from "@/features/coverage/matricula/utils/matricula-formatos"

export function resolveMatriculaMunicipioDepartments(
  values: CreateMatriculaInput,
  municipalities: Municipality[],
): CreateMatriculaInput {
  const departmentByMunicipalityId = new Map(municipalities.map((m) => [String(m.id), m.department.name]))
  const resolve = (dm: MatriculaDeptMunicipio): MatriculaDeptMunicipio => {
    if (!dm.municipality || dm.department) return dm
    const department = departmentByMunicipalityId.get(dm.municipality)
    return department ? { department, municipality: dm.municipality } : dm
  }
  return {
    ...values,
    student: {
      ...values.student,
      documentExpedition: resolve(values.student.documentExpedition),
      birthPlace: resolve(values.student.birthPlace),
    },
    studentAddress: { ...values.studentAddress, ...resolve(values.studentAddress) },
    guardian: { ...values.guardian, documentExpedition: resolve(values.guardian.documentExpedition) },
    guardianAddress: { ...values.guardianAddress, ...resolve(values.guardianAddress) },
  }
}

export function createEmptyAcademic(): MatriculaAcademicInfo {
  return { campus: "", campusId: "", shift: "", grade: "", group: "", status: "", specialty: "" }
}

export function createEmptyResidence(): MatriculaResidence {
  return { department: "", municipality: "", address: "" }
}

export function createEmptyContact(): MatriculaContact {
  return { phone: "", email: "" }
}

export function createInitialMatriculaValues(): CreateMatriculaInput {
  return {
    academic: createEmptyAcademic(),
    student: {
      documentType: "",
      documentNumber: "",
      firstName: "",
      secondName: "",
      lastName: "",
      secondLastName: "",
      documentExpedition: { department: "", municipality: "" },
      birthDate: "",
      birthPlace: { department: "", municipality: "" },
      gender: "",
      ethnicity: "",
    },
    studentAddress: createEmptyResidence(),
    studentContact: createEmptyContact(),
    previousYear: {
      situation: "",
      condition: "",
      previousInstitution: "",
      welfareInstitution: "",
    },
    originSector: { fromPrivateSector: "", fromAnotherMunicipality: "", whichMunicipality: "" },
    conflictVictim: { population: "", lastExpellingMunicipality: "" },
    complementary: {
      socioeconomicStratum: "",
      sisben: "",
      eps: "",
      ars: "",
      specialConditions: "",
      talent: "",
    },
    benefits: {
      subsidized: "",
      fundingSource: "",
      headOfHouseholdStudent: "",
      headOfHouseholdChildren: "",
      publicForceVeteran: "",
      nationalHeroes: "",
    },
    guardian: {
      relationship: "",
      firstName: "",
      secondName: "",
      lastName: "",
      secondLastName: "",
      documentType: "",
      documentNumber: "",
      documentExpedition: { department: "", municipality: "" },
      gender: "",
    },
    guardianAddress: createEmptyResidence(),
    guardianContact: createEmptyContact(),
    guardianEmployment: {
      profession: "",
      entityName: "",
      entityAddress: "",
      entityPhone: "",
      entityPosition: "",
    },
  }
}

export function createEmptySupportFiles(): MatriculaSupportFiles {
  return {
    studentIdDocument: [],
    previousYearCertificate: [],
    medicalCertificate: [],
    studentPhoto: [],
    signedSheet: [],
    otherDocuments: [],
  }
}

// Ids de campo (coinciden con los `id`/clave que usa cada sección en
// `form-create-matricula.tsx`, incluidas las claves de
// `MatriculaSupportFiles`) → etiqueta legible para el aviso. Los ids son lo
// que se le pasa a cada sección como `invalidFields` para pintar el input en
// rojo; las etiquetas son solo para el mensaje. Sale del catálogo — mismo
// texto que ya muestra cada campo — más los archivos de soporte, que se
// validan por su clave (`MatriculaSupportFiles`), no por el id del catálogo.
export const REQUIRED_MATRICULA_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(
    MATRICULA_FIELD_CATALOG.flatMap((section) => section.fields).map((field) => [field.id, field.label]),
  ),
  ...Object.fromEntries(SUPPORT_FILE_FIELDS.map((field) => [field.key, field.label])),
  // Campos que no están en la config del establecimiento (siempre visibles).
  "student-country": "País de origen",
  "complementary-srpa-start": "Fecha de inicio de la medida",
  "complementary-srpa-end": "Fecha de fin de la medida",
  "matricula-fecha-digitacion-simat": "Fecha de digitación en el SIMAT",
}

// Getter por campo NO bloqueado (los bloqueados ya se validan a mano abajo,
// siempre obligatorios) — necesario para poder validar "requerido" según lo
// que diga `fieldSettings` sin escribir un `if` por campo. Devuelve "" para
// los sub-campos de Depto/Municipio cuando no aplica (ver `department`/
// `municipality` abajo), igual que el resto: input vacío = falta.
const OPTIONAL_MATRICULA_FIELD_GETTERS: Record<string, (values: CreateMatriculaInput) => string> = {
  "matricula-specialty": (v) => v.academic.specialty,
  "student-second-name": (v) => v.student.secondName,
  "student-second-last-name": (v) => v.student.secondLastName,
  "student-document-expedition-department": (v) => v.student.documentExpedition.department,
  "student-document-expedition-municipality": (v) => v.student.documentExpedition.municipality,
  "student-birth-place-department": (v) => v.student.birthPlace.department,
  "student-birth-place-municipality": (v) => v.student.birthPlace.municipality,
  "student-ethnicity": (v) => v.student.ethnicity,
  "student-residence-address": (v) => v.studentAddress.address,
  "student-residence-department": (v) => v.studentAddress.department,
  "student-residence-municipality": (v) => v.studentAddress.municipality,
  "student-contact-phone": (v) => v.studentContact.phone,
  "student-contact-email": (v) => v.studentContact.email,
  "previous-year-situation": (v) => v.previousYear.situation,
  "previous-year-condition": (v) => v.previousYear.condition,
  "previous-institution": (v) => v.previousYear.previousInstitution,
  "welfare-institution": (v) => v.previousYear.welfareInstitution,
  "origin-private-sector": (v) => v.originSector.fromPrivateSector || "No", // interruptor: sin tocar es No
  "origin-another-municipality": (v) => v.originSector.fromAnotherMunicipality || "No", // interruptor: sin tocar es No
  "origin-which-municipality": (v) => v.originSector.whichMunicipality,
  "conflict-victim-population": (v) => v.conflictVictim.population,
  "conflict-last-expelling-municipality": (v) => v.conflictVictim.lastExpellingMunicipality,
  "complementary-stratum": (v) => v.complementary.socioeconomicStratum,
  "complementary-sisben": (v) => v.complementary.sisben,
  "complementary-eps": (v) => v.complementary.eps,
  "complementary-ars": (v) => v.complementary.ars,
  "complementary-special-conditions": (v) => v.complementary.specialConditions,
  "complementary-talent": (v) => v.complementary.talent,
  "complementary-srpa": (v) => v.complementary.srpa ?? "",
  "benefits-subsidized": (v) => v.benefits.subsidized || "No", // interruptor: sin tocar es No
  "benefits-funding-source": (v) => v.benefits.fundingSource,
  "benefits-head-household-student": (v) => v.benefits.headOfHouseholdStudent || "No", // interruptor: sin tocar es No
  "benefits-head-household-children": (v) => v.benefits.headOfHouseholdChildren || "No", // interruptor: sin tocar es No
  "benefits-public-force-veteran": (v) => v.benefits.publicForceVeteran || "No", // interruptor: sin tocar es No
  "benefits-national-heroes": (v) => v.benefits.nationalHeroes || "No", // interruptor: sin tocar es No
  "guardian-first-name": (v) => v.guardian.firstName,
  "guardian-second-name": (v) => v.guardian.secondName,
  "guardian-last-name": (v) => v.guardian.lastName,
  "guardian-second-last-name": (v) => v.guardian.secondLastName,
  "guardian-document-number": (v) => v.guardian.documentNumber,
  "guardian-document-expedition-department": (v) => v.guardian.documentExpedition.department,
  "guardian-document-expedition-municipality": (v) => v.guardian.documentExpedition.municipality,
  "guardian-gender": (v) => v.guardian.gender,
  "guardian-residence-address": (v) => v.guardianAddress.address,
  "guardian-residence-department": (v) => v.guardianAddress.department,
  "guardian-residence-municipality": (v) => v.guardianAddress.municipality,
  "guardian-contact-phone": (v) => v.guardianContact.phone,
  "guardian-contact-email": (v) => v.guardianContact.email,
  "guardian-employment-profession": (v) => v.guardianEmployment.profession,
  "guardian-employment-entity-name": (v) => v.guardianEmployment.entityName,
  "guardian-employment-entity-address": (v) => v.guardianEmployment.entityAddress,
  "guardian-employment-entity-phone": (v) => v.guardianEmployment.entityPhone,
  "guardian-employment-entity-position": (v) => v.guardianEmployment.entityPosition,
}

export interface MatriculaAccountsFound {
  student?: boolean
  guardian?: boolean
}

/**
 * Validación mínima: los campos marcados con * en cada sección. El resto de
 * la ficha es informativo y puede quedar vacío, igual que en el detalle de
 * pre-matrícula. Devuelve ids, no textos — cada sección los usa para pintar
 * el campo en rojo; el mensaje sale de `REQUIRED_MATRICULA_FIELD_LABELS`.
 *
 * `files` es opcional porque en edición no se vuelven a pedir los documentos
 * de soporte (esos se gestionan aparte, desde el botón "Archivos").
 */
/** Misma regla que el SSO: sin tildes ni ñ antes de la @ (ver `@/lib/email-address`). */
export const EMAIL_REGEX = CORREO_REGEX
export const DOCUMENT_REGEX = /^\d{5,20}$/

export function validateMatricula(
  values: CreateMatriculaInput,
  files?: MatriculaSupportFiles,
  fieldSettings?: MatriculaFieldSettingsMap,
  accountsFound?: MatriculaAccountsFound,
  opciones?: MatriculaValidacionOpciones,
): string[] {
  const extranjero = (tipo: string) => Boolean(opciones?.tiposDocExtranjero?.has(tipo))
  const missing: string[] = []
  if (files) {
    for (const field of SUPPORT_FILE_FIELDS) {
      if (!isFieldRequired(fieldSettings, field.fieldId) || !isFieldVisible(fieldSettings, field.fieldId)) continue
      if (files[field.key].length === 0) missing.push(field.key)
    }
  }
  if (!values.academic.campus) missing.push("matricula-campus")
  if (!values.academic.shift) missing.push("matricula-shift")
  if (!values.academic.grade) missing.push("matricula-grade")
  if (!values.academic.group) missing.push("matricula-group")
  if (values.academic.mediaTecnicaExterna && (values.academic.institucionExterna ?? "").trim().length < 3) {
    missing.push("matricula-institucion-externa")
  }
  // Quien digitó en el SIMAT exige la fecha.
  if (values.academic.funcionarioDigitaSimat && !values.academic.fechaDigitacionSimat) {
    missing.push("matricula-fecha-digitacion-simat")
  }
  if (!values.student.documentType) missing.push("student-document-type")
  const studentDocument = values.student.documentNumber.trim()
  if (!studentDocument) missing.push("student-document-number")
  else if (!documentoValido(studentDocument, extranjero(values.student.documentType))) {
    missing.push("student-document-number")
  }
  if (!values.student.firstName.trim()) missing.push("student-first-name")
  if (!values.student.lastName.trim()) missing.push("student-last-name")
  if (!values.student.birthDate) missing.push("student-birth-date")
  if (!values.student.gender) missing.push("student-gender")
  if (!values.guardian.relationship) missing.push("guardian-relationship")
  if (!values.guardian.documentType) missing.push("guardian-document-type")

  for (const [id, getValue] of Object.entries(OPTIONAL_MATRICULA_FIELD_GETTERS)) {
    if (!isFieldRequired(fieldSettings, id) || !isFieldVisible(fieldSettings, id)) continue
    // Acudiente ya registrado: sus datos vienen protegidos, no se piden (Regla 8).
    if (accountsFound?.guardian && id.startsWith("guardian-") && id !== "guardian-document-number") continue
    // "¿Cuál?" está deshabilitado mientras no venga de otro municipio.
    if (id === "origin-which-municipality" && values.originSector.fromAnotherMunicipality !== "Sí") continue
    // El municipio expulsor solo aplica a la población víctima (Regla 5).
    if (id === "conflict-last-expelling-municipality" && !esVictima(values.conflictVictim.population, opciones)) continue
    if (!getValue(values).trim()) missing.push(id)
  }

  // País de origen (2.2): obligatorio con documento de extranjero; con Colombia
  // no se admite un documento de extranjero.
  const pais = values.student.paisOrigen || opciones?.paisColombia || ""
  const docExtranjero = extranjero(values.student.documentType)
  if (docExtranjero && (!values.student.paisOrigen || pais === opciones?.paisColombia)) {
    missing.push("student-country")
  }
  // SRPA (2.8): con situación distinta de «No aplica», la fecha de inicio es obligatoria.
  const srpa = values.complementary.srpa ?? ""
  if (srpa && !opciones?.srpaNoAplica?.has(srpa) && !values.complementary.srpaInicio) {
    missing.push("complementary-srpa-start")
  }

  // Condicionales del doc, obligatorios aunque la config diga otra cosa.
  if (values.originSector.fromAnotherMunicipality === "Sí" && !values.originSector.whichMunicipality.trim()) {
    missing.push("origin-which-municipality")
  }
  if (
    isFieldVisible(fieldSettings, "conflict-last-expelling-municipality") &&
    esVictima(values.conflictVictim.population, opciones) &&
    !values.conflictVictim.lastExpellingMunicipality
  ) {
    missing.push("conflict-last-expelling-municipality")
  }

  // Oculto (preescolar/primaria, ver `applyGradeFieldRules`) no se valida:
  // un correo mal escrito antes de cambiar el grado bloquearía el guardado
  // con un error en un campo que ya no se ve.
  const studentEmail = values.studentContact.email.trim()
  if (isFieldVisible(fieldSettings, "student-contact-email")) {
    // Básica secundaria y Media: siempre (es su cuenta de acceso).
    if (!studentEmail && values.academic.grade && !isPreescolarPrimariaGrado(values.academic.grade)) {
      missing.push("student-contact-email")
    } else if (studentEmail && !EMAIL_REGEX.test(studentEmail)) {
      missing.push("student-contact-email")
    }
  }
  const guardianEmail = values.guardianContact.email.trim()
  // Bloque 2.12: siempre obligatorio.
  if (!guardianEmail) {
    missing.push("guardian-contact-email")
  } else if (guardianEmail && !EMAIL_REGEX.test(guardianEmail)) {
    missing.push("guardian-contact-email")
  }

  // El documento del acudiente ya se valida "requerido" arriba (via
  // `OPTIONAL_MATRICULA_FIELD_GETTERS`), pero el formato (3-15 dígitos)
  // aplica siempre que haya un valor, sea o no obligatorio.
  const guardianDocument = values.guardian.documentNumber.trim()
  if (guardianDocument && !documentoValido(guardianDocument, extranjero(values.guardian.documentType))) {
    missing.push("guardian-document-number")
  }

  // Formatos (largos, caracteres, rangos) de lo que ya tiene valor.
  for (const id of Object.keys(MATRICULA_FORMATOS)) {
    if (!missing.includes(id) && errorDeFormato(id, values)) missing.push(id)
  }
  return [...new Set(missing)]
}

// Ids de campo de correo que `validateMatricula` marca como "invalid" tanto
// si están vacíos (obligatorio) como si tienen un valor con formato inválido
// — el id no distingue el motivo, así que el mensaje se decide acá viendo el
// valor actual.
const EMAIL_FIELD_IDS = new Set(["student-contact-email", "guardian-contact-email"])
const DOCUMENT_FIELD_IDS = new Set(["student-document-number", "guardian-document-number"])

export function getMatriculaFieldErrorMessage(id: string, values: CreateMatriculaInput): string {
  const label = REQUIRED_MATRICULA_FIELD_LABELS[id] ?? id
  if (EMAIL_FIELD_IDS.has(id)) {
    const email =
      id === "student-contact-email"
        ? values.studentContact.email.trim()
        : values.guardianContact.email.trim()
    if (email && !EMAIL_REGEX.test(email)) {
      return `${label}: ${MENSAJE_CORREO_INVALIDO}`
    }
  }
  if (DOCUMENT_FIELD_IDS.has(id)) {
    const document =
      id === "student-document-number"
        ? values.student.documentNumber.trim()
        : values.guardian.documentNumber.trim()
    if (document && !/^[A-Z0-9]{5,20}$/i.test(document)) {
      return `${label}: debe tener entre 5 y 20 caracteres; solo dígitos, o letras y dígitos si es de extranjero.`
    }
    if (document && /[A-Z]/i.test(document)) {
      return `${label}: solo admite letras si el tipo de documento es de extranjero (PPT, PEP, pasaporte o NES).`
    }
  }
  if (id === "student-country") {
    return values.student.paisOrigen
      ? "País de origen: con Colombia no se admite un documento de extranjero (PPT, PEP, pasaporte o NES)."
      : "Falta el campo obligatorio: País de origen (el documento es de extranjero)."
  }
  const formato = errorDeFormato(id, values)
  if (formato) return `${label}: ${formato}.`
  return `Falta el campo obligatorio: ${label}.`
}

function tieneMotivoEspecifico(id: string, values: CreateMatriculaInput): boolean {
  return !getMatriculaFieldErrorMessage(id, values).startsWith("Falta el campo obligatorio")
}

export function pickMatriculaErrorField(missing: string[], values: CreateMatriculaInput): string {
  return missing.find((id) => tieneMotivoEspecifico(id, values)) ?? missing[0]!
}

/** «A», «A y B», «A, B y C». */
function enumerar(nombres: string[]): string {
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : (nombres[0] ?? "")
}

/**
 * Aviso de la pantalla mientras falte algo: un dato mal escrito se dice tal cual (es lo que hay que corregir);
 * si solo faltan obligatorios y son varios, cuántos y cuáles, en el orden del formulario
 * («Faltan 3 campos obligatorios: Sede, Jornada y Grado.»); con uno, cuál.
 */
export function getMatriculaPendingMessage(missing: string[], values: CreateMatriculaInput): string {
  const especifico = missing.find((id) => tieneMotivoEspecifico(id, values))
  if (especifico) return getMatriculaFieldErrorMessage(especifico, values)
  if (missing.length === 1) return getMatriculaFieldErrorMessage(missing[0]!, values)
  const nombres = missing.map((id) => REQUIRED_MATRICULA_FIELD_LABELS[id] ?? id)
  return `Faltan ${missing.length} campos obligatorios: ${enumerar(nombres)}.`
}
