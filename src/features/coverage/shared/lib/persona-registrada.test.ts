import { describe, expect, it } from "vitest"

import {
  conAcudienteRegistrado,
  conAspiranteRegistrado,
  seccionesCargadas,
  sinAspiranteRegistrado,
  type PersonaRegistrada,
} from "@/features/coverage/shared/lib/persona-registrada"
import { createInitialMatriculaValues } from "@/features/coverage/matricula/utils/matricula-form-defaults"

const VACIA: PersonaRegistrada = {
  direccion: null, barrio: null, ubicacion: null, municipioDocumentoId: null, municipioNacimientoId: null,
  municipioResidenciaId: null, etniaId: null, estratoId: null, sisbenId: null, tipoSangreId: null, profesion: null,
  entidad: null, direccionEntidad: null, telefonoEntidad: null, cargoEntidad: null, paisOrigen: null,
  lenguaMaterna: null, condicionMigratoria: null, ultimaMatricula: null, acudiente: null, socioeconomico: null,
}
const SOCIO = {
  fk_tlv_situacion_academica: 7, fk_tlv_condicion_promocion: null, institucion_origen: "IE Norte",
  fk_tlv_tipo_institucion_origen: null, proviene_sector_privado: "S" as const, proviene_otro_municipio: null,
  proviene_otro_municipio_cual: null, fk_tlv_victima_conflicto: null, fk_tmunicipio_victima: null,
  seguridad_social_eps: "Nueva EPS", seguridad_social_ars: null, estudiante_subsidiado: null,
  fk_tlv_fuente_recurso: null, beneficiario_cabeza_familia: null, ben_hijo_cabeza_familia: null,
  beneficiario_veterano: null, beneficiario_heroe: null,
}
const ASPIRANTE = { ...VACIA, direccion: "Calle 1", municipioNacimientoId: 50, estratoId: 3, socioeconomico: SOCIO }

describe("persona registrada", () => {
  it("carga domicilio, complementarios y socioeconómicos del aspirante", () => {
    const d = conAspiranteRegistrado(createInitialMatriculaValues(), ASPIRANTE)
    expect(d.studentAddress.address).toBe("Calle 1")
    expect(d.student.birthPlace.municipality).toBe("50")
    expect(d.complementary).toMatchObject({ eps: "Nueva EPS", socioeconomicStratum: "3" })
    expect(d.previousYear).toMatchObject({ situation: "7", previousInstitution: "IE Norte" })
    expect(d.originSector.fromPrivateSector).toBe("Sí")
  })

  it("lo que no está registrado no borra lo ya escrito", () => {
    const base = createInitialMatriculaValues()
    const escrito = { ...base, studentAddress: { ...base.studentAddress, address: "Mi calle" } }
    expect(conAspiranteRegistrado(escrito, VACIA)).toEqual(escrito)
    expect(conAcudienteRegistrado(escrito, VACIA)).toEqual(escrito)
  })

  it("al cambiar el documento vuelve lo que había y conserva el documento nuevo", () => {
    const base = createInitialMatriculaValues()
    const cargado = conAspiranteRegistrado(base, ASPIRANTE, { paisOrigen: "9", lenguaMaterna: "" })
    expect(cargado.student.paisOrigen).toBe("9")
    const otro = { ...cargado, student: { ...cargado.student, documentNumber: "999" } }
    expect(sinAspiranteRegistrado(otro, base)).toEqual({ ...base, student: { ...base.student, documentNumber: "999" } })
  })

  it("marca solo las secciones con datos cargados", () => {
    const vacio = createInitialMatriculaValues()
    const s = seccionesCargadas(vacio, ASPIRANTE, { ...VACIA, profesion: "Contadora" })
    expect([...s].sort()).toEqual(["complementary", "guardianEmployment", "originSector", "previousYear", "studentAddress"])
  })
})
