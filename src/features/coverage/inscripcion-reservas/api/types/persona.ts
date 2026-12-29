import type { CreateMatriculaInput } from "@/features/coverage/matricula/api/types/matricula"

type Secciones = Pick<
  CreateMatriculaInput,
  "student" | "studentAddress" | "studentContact" | "complementary" | "guardian" | "guardianAddress" | "guardianContact" | "guardianEmployment"
>

const id = (v: string | undefined) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined)
const texto = (v: string | undefined) => v?.trim() || undefined

/**
 * PERSONA del alta y la edición (sso `fn_inscripcion_persona_guardar_interno`): datos del formulario que
 * quedan en la persona. Lo vacío no viaja: el back conserva lo que ya tenía.
 */
export function aPersona(d: Secciones) {
  return {
    estudiante: {
      fk_tresguardo: id(d.student.ethnicity),
      fk_tdiscapacidad: id(d.complementary.specialConditions),
      fk_tlv_talento: id(d.complementary.talent),
      georeferenciacion: texto(d.studentAddress.location),
      fk_tmunicipio_documento: id(d.student.documentExpedition.municipality),
      fk_tmunicipio_nacimiento: id(d.student.birthPlace.municipality),
      fk_tmunicipio_residencia: id(d.studentAddress.municipality),
      direccion_residencia: texto(d.studentAddress.address),
      barrio_residencia: texto(d.studentAddress.neighborhood),
      fk_tlv_estrato: id(d.complementary.socioeconomicStratum),
      fk_tlv_sisben: id(d.complementary.sisben),
      fk_tlv_tipo_sangre: id(d.complementary.tipoSangre),
      telefono: texto(d.studentContact.phone),
    },
    acudiente: {
      fk_tmunicipio_documento: id(d.guardian.documentExpedition.municipality),
      fk_tmunicipio_residencia: id(d.guardianAddress.municipality),
      direccion_residencia: texto(d.guardianAddress.address),
      profesion: texto(d.guardianEmployment.profession),
      entidad: texto(d.guardianEmployment.entityName),
      direccion_entidad: texto(d.guardianEmployment.entityAddress),
      telefono_entidad: texto(d.guardianEmployment.entityPhone),
      cargo_entidad: texto(d.guardianEmployment.entityPosition),
      telefono: texto(d.guardianContact.phone),
    },
  }
}
