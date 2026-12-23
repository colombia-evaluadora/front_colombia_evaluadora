import { addDays, format } from "date-fns"

/*
 * Portal › Matrícula (W.6 y W.7): contrato en docs/portal/contrato-matricula.md, en fechas relativas a hoy. Dos
 * matrículas, las de `portal-prematricula`: 7001 (convocatoria Abierta, sin postulación: formulario) y 7002 (la
 * postula su establecimiento, En lista de espera). Los demás estados se ven fijando en la consola del navegador
 * `localStorage.setItem("portal-mock-postulacion", "<escenario>")` (o `portal-mock-constancia`) y recargando.
 * Recargar la página resetea lo enviado, cambiado o anulado.
 */
export const MATRICULAS_POSTULACION = [7001, 7002] as const

export const ESCENARIOS_POSTULACION = [
  "formulario",
  "inscrito",
  "registrado",
  "origen-registrado",
  "origen-espera",
  "cerrada",
  "sin-convocatoria",
] as const
export type EscenarioPostulacion = (typeof ESCENARIOS_POSTULACION)[number]

export const ESCENARIOS_CONSTANCIA = ["disponible", "sin-matricula", "nivel", "no-habilitada"] as const
export type EscenarioConstancia = (typeof ESCENARIOS_CONSTANCIA)[number]

const dia = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd")
const anio = new Date().getFullYear()

const guardado = (clave: string) => {
  try {
    return globalThis.localStorage?.getItem(clave) ?? null
  } catch {
    return null
  }
}

export function escenarioPostulacion(matricula: number): EscenarioPostulacion {
  const fijado = guardado("portal-mock-postulacion")
  const valido = ESCENARIOS_POSTULACION.find((e) => e === fijado)
  return valido ?? (matricula === 7002 ? "origen-espera" : "formulario")
}

export function escenarioConstancia(matricula: number): EscenarioConstancia {
  const fijado = guardado("portal-mock-constancia")
  const valido = ESCENARIOS_CONSTANCIA.find((e) => e === fijado)
  return valido ?? (matricula === 7002 ? "no-habilitada" : "disponible")
}

const ficha = (descripcion: string, actividades: string) => ({ descripcion, actividades })

const CUPOS = [
  { id: 101, receptor: 90, especialidad: 11, sede: "Sede Principal", jornada: "Tarde", nombre: "Contabilidad", cupo: 20, disponibles: 5, en_espera: 0 },
  { id: 102, receptor: 90, especialidad: 12, sede: "Sede Principal", jornada: "Tarde", nombre: "Sistemas", cupo: 20, disponibles: 0, en_espera: 2 },
  { id: 103, receptor: 90, especialidad: 12, sede: "Sede Norte", jornada: "Tarde", nombre: "Sistemas", cupo: 15, disponibles: 4, en_espera: 0 },
  { id: 104, receptor: 91, especialidad: 13, sede: "Sede Principal", jornada: "Tarde", nombre: "Electricidad", cupo: 12, disponibles: 3, en_espera: 0 },
]

const RECEPTORES: Record<number, string> = { 90: "ITC", 91: "IE San José" }

const opciones = () => ({
  especialidad_principal_id: 11,
  convocatorias: [90, 91].map((receptor) => ({
    id: receptor === 90 ? 1 : 2,
    receptor_id: receptor,
    receptor: RECEPTORES[receptor],
    cierre_postulacion: dia(10),
    limite_matricula: dia(45),
    especialidades: [
      ...(receptor === 90
        ? [
            { id: 11, nombre: "Contabilidad", ficha: ficha("Registro contable y financiero de una organización.", "Actividades: libros contables, nómina, declaraciones.") },
            { id: 12, nombre: "Sistemas", ficha: ficha("Desarrollo y soporte de software.", "Actividades: programación, bases de datos, redes.") },
          ]
        : [{ id: 13, nombre: "Electricidad", ficha: ficha("Instalaciones eléctricas residenciales.", "Actividades: circuitos, tableros, seguridad.") }]),
    ],
    cupos: CUPOS.filter((c) => c.receptor === receptor).map((c) => ({
      id: c.id,
      label: `${c.sede} · ${c.jornada} · ${c.nombre}`,
      especialidad_id: c.especialidad,
      cupo: c.cupo,
      disponibles: c.disponibles,
      en_espera: c.en_espera,
    })),
  })),
})

export const cupoPorId = (id: number) => CUPOS.find((c) => c.id === id)

/** Lo que el portal cambió en esta sesión: un cupo elegido, o `null` si se anuló. */
export const cambiosPostulacion = new Map<number, { cupoId: number | null }>()

const opcion = (cupoId: number, receptorOrigen = false) => {
  const c = cupoPorId(cupoId) ?? CUPOS[0]
  return {
    orden: 1,
    receptor: receptorOrigen ? "IE Central" : RECEPTORES[c.receptor],
    es_adscripcion: true,
    sede: receptorOrigen ? "IE Central" : c.sede,
    jornada: c.jornada,
    grado: "Décimo",
    especialidad: c.nombre,
    cupo_id: c.id,
  }
}

const convocatoria = (
  forma: "ABIERTA" | "ORIGEN",
  estado: string,
  receptor: string,
  extra: Record<string, unknown> = {},
) => ({
  id: 1,
  receptor,
  forma,
  estado,
  inicio: dia(-5),
  cierre: dia(10),
  publicacion: dia(17),
  limite_matricula: dia(45),
  lista_espera: false,
  ...extra,
})

const postulacion = (estado: string, cupoId: number, extra: Record<string, unknown> = {}, origen = false) => ({
  id: 47,
  numero: "0047",
  estado,
  registrada_por: origen ? "ESTABLECIMIENTO" : "ESTUDIANTE",
  registro: dia(-2),
  resultado_publicado: false,
  posicion: null,
  limite_matricula: dia(45),
  motivo_anulacion: null,
  opcion: opcion(cupoId, origen),
  ...extra,
})

export function postulacionDe(matricula: number) {
  const cambio = cambiosPostulacion.get(matricula)
  const escenario: EscenarioPostulacion =
    cambio === undefined ? escenarioPostulacion(matricula) : cambio.cupoId == null ? "formulario" : "inscrito"
  const origen = escenario.startsWith("origen")
  const base = {
    anio,
    grado: "Décimo",
    grupo: origen ? "10°C" : "10°B",
    jornada: "Mañana",
    establecimiento: origen ? "IE Norte" : "IE Central",
    convocatoria: null as unknown,
    postulacion: null as unknown,
    puede_postular: false,
    puede_modificar: false,
    puede_anular: false,
    opciones: null as unknown,
  }
  switch (escenario) {
    case "formulario":
      return {
        ...base,
        convocatoria: convocatoria("ABIERTA", "EN_POSTULACION", "ITC"),
        puede_postular: true,
        opciones: opciones(),
      }
    case "inscrito":
      return {
        ...base,
        convocatoria: convocatoria("ABIERTA", "EN_POSTULACION", "ITC"),
        postulacion: postulacion("INSCRITO", cambio?.cupoId ?? 101),
        puede_modificar: true,
        puede_anular: true,
        opciones: opciones(),
      }
    case "registrado":
      return {
        ...base,
        convocatoria: convocatoria("ABIERTA", "PUBLICADA", "ITC"),
        postulacion: postulacion("REGISTRADO", 101, { resultado_publicado: true }),
        puede_anular: true,
      }
    case "origen-registrado":
      return {
        ...base,
        convocatoria: convocatoria("ORIGEN", "PUBLICADA", "IE Central"),
        postulacion: postulacion("REGISTRADO", 101, { resultado_publicado: true }, true),
      }
    case "origen-espera":
      return {
        ...base,
        convocatoria: convocatoria("ORIGEN", "EN_POSTULACION", "IE Central", { lista_espera: true }),
        postulacion: postulacion("EN_LISTA_ESPERA", 102, { posicion: 1 }, true),
      }
    case "cerrada":
      return { ...base, convocatoria: convocatoria("ABIERTA", "CERRADA", "ITC", { cierre: dia(-20) }) }
    case "sin-convocatoria":
      return base
  }
}

export function constanciaDe(matricula: number) {
  const escenario = escenarioConstancia(matricula)
  const luis = matricula === 7002
  const disponible = escenario === "disponible"
  return {
    estudiante: luis ? "Luis Felipe Díaz Ruiz" : "Ana Sofía Pérez Gómez",
    establecimiento: "IE Central",
    grado: luis ? "Transición" : "Sexto",
    grupo: luis ? "Transición A" : "6°A",
    jornada: "Mañana",
    anio,
    estado: escenario === "sin-matricula" ? "Retirado" : "Cursando",
    disponible,
    motivo: disponible
      ? null
      : { "sin-matricula": "SIN_MATRICULA", nivel: "NIVEL", "no-habilitada": "NO_HABILITADA" }[escenario],
    dirigida_a_defecto: "A quien interese",
  }
}

export const MOTIVOS_ANULACION_POSTULACION = [
  { pk_lista_valor: 9401, valor: "FAMILIA_DESISTE", nombre: "La familia desiste", accion: null },
  { pk_lista_valor: 9402, valor: "CAMBIO_DE_PLANES", nombre: "Cambio de planes", accion: null },
  { pk_lista_valor: 9403, valor: "OTRO", nombre: "Otro", accion: null },
]
