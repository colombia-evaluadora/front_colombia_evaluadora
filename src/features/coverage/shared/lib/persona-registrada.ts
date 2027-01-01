import {
  conSocioeconomico,
  type InscripcionSocioeconomico,
} from "@/features/coverage/inscripcion-reservas/api/types/socioeconomico"
import type { CreateMatriculaInput } from "@/features/coverage/matricula/api/types/matricula"

type Id = number | null

/** JSON de `fn_inscripcion_persona_registrada_interno`: sirve para el aspirante y para el acudiente. */
export interface PersonaRegistrada {
  tipoDocumentoId?: Id
  direccion: string | null
  barrio: string | null
  ubicacion: string | null
  municipioDocumentoId: Id
  municipioNacimientoId: Id
  municipioResidenciaId: Id
  etniaId: Id
  estratoId: Id
  sisbenId: Id
  tipoSangreId: Id
  profesion: string | null
  entidad: string | null
  direccionEntidad: string | null
  telefonoEntidad: string | null
  cargoEntidad: string | null
  paisOrigen: string | null
  lenguaMaterna: string | null
  condicionMigratoria: string | null
  ultimaMatricula: { establecimiento: string; grado: string; anio: string | null; estado: string } | null
  /** De su última matrícula o, sin ella, de su última inscripción; correo y teléfono enmascarados. */
  acudiente: {
    documento: string
    tipoDocumentoId: Id
    nombre: string
    parentescoId: Id
    parentesco: string | null
    correo: string | null
    telefono: string | null
  } | null
  socioeconomico: InscripcionSocioeconomico | null
}

const SECCIONES_ASPIRANTE = [
  "studentAddress",
  "previousYear",
  "originSector",
  "conflictVictim",
  "complementary",
  "benefits",
] as const
const SECCIONES_ACUDIENTE = ["guardianAddress", "guardianEmployment"] as const

type SeccionAspirante = (typeof SECCIONES_ASPIRANTE)[number]
type Aspirante = Pick<CreateMatriculaInput, SeccionAspirante | "student">
type Acudiente = Pick<CreateMatriculaInput, (typeof SECCIONES_ACUDIENTE)[number] | "guardian">

const idTexto = (v: Id) => (v == null ? "" : String(v))
const municipio = (id: Id) => ({ department: "", municipality: idTexto(id) })

/** Id del valor de un catálogo por su nombre; vacío si no está. */
export function idPorNombre(catalogo: { id: number; nombre: string }[] | undefined, nombre: string | null | undefined) {
  const buscado = (nombre ?? "").trim().toLowerCase()
  const id = buscado ? catalogo?.find((x) => x.nombre.trim().toLowerCase() === buscado)?.id : undefined
  return id == null ? "" : String(id)
}

/** Lo que viene con valor gana; lo vacío deja lo que la persona ya había escrito. */
function rellenar<T extends object>(actual: T, nuevo: Partial<T>): T {
  const conValor = Object.entries(nuevo).filter(([, v]) => v != null && v !== "")
  return { ...actual, ...Object.fromEntries(conValor) }
}

/**
 * Domicilio, lugares, complementarios y socioeconómicos del aspirante ya registrado (Regla 8).
 * `origen`: país, lengua y condición migratoria, que llegan por nombre, ya como id del catálogo.
 */
export function conAspiranteRegistrado<T extends Aspirante>(
  d: T,
  p: PersonaRegistrada,
  origen: Pick<Aspirante["student"], "paisOrigen" | "lenguaMaterna" | "condicionMigratoria"> = {},
): T {
  const guardado = conSocioeconomico(d, p.socioeconomico)
  return {
    ...d,
    student: {
      ...rellenar(d.student, { ethnicity: idTexto(p.etniaId), ...origen }),
      documentExpedition: p.municipioDocumentoId != null ? municipio(p.municipioDocumentoId) : d.student.documentExpedition,
      birthPlace: p.municipioNacimientoId != null ? municipio(p.municipioNacimientoId) : d.student.birthPlace,
    },
    studentAddress: rellenar(d.studentAddress, {
      municipality: idTexto(p.municipioResidenciaId),
      address: p.direccion ?? "",
      neighborhood: p.barrio ?? "",
      location: p.ubicacion ?? "",
    }),
    previousYear: rellenar(d.previousYear, guardado.previousYear),
    originSector: rellenar(d.originSector, guardado.originSector),
    conflictVictim: rellenar(d.conflictVictim, guardado.conflictVictim),
    complementary: rellenar(d.complementary, {
      ...guardado.complementary,
      socioeconomicStratum: idTexto(p.estratoId),
      sisben: idTexto(p.sisbenId),
      tipoSangre: idTexto(p.tipoSangreId),
    }),
    benefits: rellenar(d.benefits, guardado.benefits),
  }
}

/** Domicilio y datos laborales del acudiente ya registrado (Reglas 8 y 19). */
export function conAcudienteRegistrado<T extends Acudiente>(d: T, p: PersonaRegistrada): T {
  return {
    ...d,
    guardian: {
      ...d.guardian,
      documentExpedition: p.municipioDocumentoId != null ? municipio(p.municipioDocumentoId) : d.guardian.documentExpedition,
    },
    guardianAddress: rellenar(d.guardianAddress, {
      municipality: idTexto(p.municipioResidenciaId),
      address: p.direccion ?? "",
    }),
    guardianEmployment: rellenar(d.guardianEmployment, {
      profession: p.profesion ?? "",
      entityName: p.entidad ?? "",
      entityAddress: p.direccionEntidad ?? "",
      entityPhone: p.telefonoEntidad ?? "",
      entityPosition: p.cargoEntidad ?? "",
    }),
  }
}

/** Devuelve lo que había antes de cargar al aspirante, para cuando cambian su documento. */
export function sinAspiranteRegistrado<T extends Aspirante>(d: T, antes: Aspirante): T {
  const { ethnicity, documentExpedition, birthPlace, paisOrigen, lenguaMaterna, condicionMigratoria } = antes.student
  return {
    ...d,
    ...Object.fromEntries(SECCIONES_ASPIRANTE.map((s) => [s, antes[s]])),
    student: { ...d.student, ethnicity, documentExpedition, birthPlace, paisOrigen, lenguaMaterna, condicionMigratoria },
  }
}

/** Lo mismo para el acudiente. */
export function sinAcudienteRegistrado<T extends Acudiente>(d: T, antes: Acudiente): T {
  return {
    ...d,
    ...Object.fromEntries(SECCIONES_ACUDIENTE.map((s) => [s, antes[s]])),
    guardian: { ...d.guardian, documentExpedition: antes.guardian.documentExpedition },
  }
}

/** Secciones a las que la persona registrada les puso algún dato («Cargado · revisar»). */
export function seccionesCargadas<T extends Aspirante & Acudiente>(
  vacio: T,
  aspirante: PersonaRegistrada | null,
  acudiente: PersonaRegistrada | null,
) {
  const conAspirante = aspirante ? conAspiranteRegistrado(vacio, aspirante) : vacio
  const lleno = acudiente ? conAcudienteRegistrado(conAspirante, acudiente) : conAspirante
  return new Set<SeccionAspirante | (typeof SECCIONES_ACUDIENTE)[number]>(
    [...SECCIONES_ASPIRANTE, ...SECCIONES_ACUDIENTE].filter((s) => JSON.stringify(lleno[s]) !== JSON.stringify(vacio[s])),
  )
}
