import { format } from "date-fns"

import type { ItemLista } from "@/features/gestion-estudiantil/prevencion/api/types"
import type { DatosFamilia, OpcionFamilia } from "@/features/portal/seguimiento/familia/api/types"
import { escenario, ESTUDIANTE_PROPIO, ESTUDIANTES_SEGUIMIENTO, ESCENARIOS } from "@/mocks/db/portal/seguimiento"

// Portal › Seguimiento › Familia y vivienda (W.15), docs/portal/contrato-seguimiento.md. Escenarios: `portal-mock-familia`.
export type EscenarioFamilia = (typeof ESCENARIOS.familia)[number]

type Item = string | [valor: string, nombre: string]

const slug = (nombre: string) =>
  nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")

const SI_NO: Item[] = ["Sí", "No"]
const SI_NO_SIN: Item[] = ["Sí", "No", "Sin información"]

const ESTRATEGIAS = [
  "Alimentación escolar (PAE)", "Transporte escolar", "Útiles escolares", "Vestuario escolar",
  "Subsidios condicionados a la asistencia escolar", "Jornada escolar complementaria", "Atención integral",
  "Jornada única o extendida", "Apoyo psicosocial", "Tutorías y refuerzo", "Becas",
  "Programas de prevención de alcoholismo o drogadicción", "Programas para la sexualidad y la construcción de convivencia",
  "Programas para la prevención de la violencia intrafamiliar", "Programas de uso del tiempo libre", "Programas de nutrición",
  "Programas de adecuación, reparación o construcción", "Inducción a nuevos estudiantes", "Actividades extracurriculares",
  "Manejo de conflictos", "Seguimiento a la asistencia", "Actividades de recuperación",
  "Apoyo pedagógico para estudiantes con dificultades de aprendizaje", "Seguimiento a egresados",
  "Docentes que relacionan temas de clase con las condiciones laborales del entorno",
  "Adecuación de la práctica pedagógica a las especificidades sociales o culturales",
  "Opciones didácticas diversas para las áreas, asignaturas y proyectos", "Escuela de padres y madres",
  "Programas para el desarrollo de competencias socioculturales", "Programa para la construcción de proyectos de vida",
  "Proyectos de biblioteca escolar", "Programas de inclusión para niños y niñas con discapacidad",
  "Aulas especializadas con niños con discapacidad", "Educación para el riesgo de minas antipersonal",
  "Prevención de reclutamiento: entornos protectores", "Programas para el desarrollo de competencias socioemocionales",
  "Programas de inclusión para niños y adolescentes con talentos excepcionales", "Otra",
]

const LISTAS: Record<string, Item[]> = {
  PARENTESCO: ["Madre", "Padre", "Hermano", "Hermana", "Abuelo", "Abuela", "Tío", "Tía", "Otro familiar", "Otra persona"],
  NIVEL_ESTUDIO: ["Ninguno", "Primaria", "Secundaria", "Técnico o tecnológico", "Universitario", "Posgrado"],
  TIPO_EMPLEO: ["Empleo formal", "Empleo informal", "Independiente", "Pensionado", "Desempleado", "Oficios del hogar", "No aplica (estudiante)"],
  ESTADO_CIVIL_PADRES: ["Casados", "Unión libre", "Separados", "Solteros", "Viudo o viuda"],
  TIPOLOGIA_FAMILIAR: [
    "Familia nuclear",
    "Familia monoparental",
    "Familia extensa (el estudiante vive con papá, mamá, tíos, abuelos, primos, hermanos o sobrinos)",
    "Familia compuesta",
    "Otra",
  ],
  TIPO_VIVIENDA: ["Casa", "Apartamento", "Cuarto", "Finca", "Otra"],
  TENENCIA_VIVIENDA: ["Propia", "Arrendada", "Familiar", "Otra"],
  FRECUENCIA_DOMICILIO: ["Nunca", "Una vez al año", "Más de una vez al año"],
  INFO_SERVICIOS_VIVIENDA: [["SERVICIOS_IDENTIFICADOS", "Servicios identificados"], ["NO_DISPONE", "No dispone de ninguno"], "Sin información"],
  SERVICIO_BASICO_VIVIENDA: ["Acueducto", "Alcantarillado", "Energía eléctrica", "Gas", "Teléfono", "Internet", ["RECOLECCION_BASURAS", "Recolección de basuras"], "Otro"],
  RESPUESTA_DISPONIBILIDAD: SI_NO_SIN,
  RANGO_INGRESOS_HOGAR: ["Menos de 1 SMMLV", "De 1 a 2 SMMLV", "De 2 a 4 SMMLV", "Más de 4 SMMLV"],
  INFO_PROGRAMAS_SOCIALES: ["Ninguno", ["RECIBE_PROGRAMAS", "Recibe programas"], "Sin información"],
  PROGRAMA_SOCIAL_HOGAR: ["Renta Ciudadana", "Renta Joven", "Programas del ICBF", "Colombia Mayor", "Otro"],
  DISPONIBILIDAD_EQUIPO: SI_NO,
  TRABAJO_ESTUDIANTE: ["No trabaja", "Trabaja ocasionalmente", "Trabaja de forma regular"],
  RESPUESTA_ACOMPANAMIENTO: SI_NO_SIN,
  DESEMPENO_PERCIBIDO: ["Alto", "Medio", "Bajo"],
  HORAS_ESTUDIO: ["Menos de 1 hora", "Entre 1 y 2 horas", "Más de 2 horas"],
  TIPO_ESTRATEGIA_PERMANENCIA: ESTRATEGIAS,
}

export const opcionesFamiliaMock: OpcionFamilia[] = Object.entries(LISTAS).flatMap(([lista, items], l) =>
  items.map((item, i) => {
    const [valor, nombre] = typeof item === "string" ? [slug(item), item] : item
    return { lista, id: 3000 + l * 100 + i, valor, nombre, orden: i + 1 }
  }),
)

const lv = (lista: string, nombre: string): ItemLista => {
  const o = opcionesFamiliaMock.find((x) => x.lista === lista && x.nombre === nombre)
  if (!o) throw new Error(`Opción de mock inexistente: ${lista} · ${nombre}`)
  return { id: o.id, valor: o.valor, nombre: o.nombre }
}

export const listaValorPorId = (lista: string, id: unknown): ItemLista | null => {
  const o = opcionesFamiliaMock.find((x) => x.lista === lista && x.id === Number(id))
  return o ? { id: o.id, valor: o.valor, nombre: o.nombre } : null
}

const anio = new Date().getFullYear()

const estudianteDe = (matricula: number) => {
  const e = [...ESTUDIANTES_SEGUIMIENTO, ESTUDIANTE_PROPIO].find((x) => x.fk_tmatricula === matricula)
  return {
    nombre: e?.estudiante_nombre ?? (matricula === 7002 ? "Luis Felipe Díaz Ruiz" : "Ana Sofía Pérez Gómez"),
    grado_grupo: e?.grado_grupo ?? "6°A",
  }
}

const integrante = (orden: number, parentesco: string, nombre: string, edad: number, escolaridad: string, empleo: string, hijos: number | null = null) => ({
  id: 700 + orden,
  orden,
  parentesco: lv("PARENTESCO", parentesco),
  nombre,
  edad,
  escolaridad: lv("NIVEL_ESTUDIO", escolaridad),
  empleo: lv("TIPO_EMPLEO", empleo),
  vive_con_estudiante: true,
  es_cuidador_principal: null,
  es_acudiente: false,
  apoyo: null,
  numero_hijos: hijos,
  derivado: false,
})

const ACUDIENTE_DERIVADO = {
  id: null,
  orden: 1,
  parentesco: lv("PARENTESCO", "Madre"),
  nombre: "Rosa Rincón",
  edad: null,
  escolaridad: null,
  empleo: null,
  vive_con_estudiante: null,
  es_cuidador_principal: null,
  es_acudiente: false,
  apoyo: null,
  numero_hijos: null,
  derivado: true,
}

const MATRICULA = {
  direccion: "Cl 9 # 14-22, barrio San José",
  estrato: { id: 1, valor: "2", nombre: "2" },
  sisben: { id: 2, valor: "B1", nombre: "B1" },
  victima_conflicto: { id: 3, valor: "NO", nombre: "No" },
  subsidiado: true,
  acudiente: "Rosa Rincón",
  acudiente_parentesco: lv("PARENTESCO", "Madre"),
}

function conDatos(matricula: number): DatosFamilia {
  const integrantes = [
    ACUDIENTE_DERIVADO,
    integrante(2, "Padre", "Jorge Pérez Díaz", 41, "Técnico o tecnológico", "Independiente", 3),
    integrante(3, "Hermana", "Mariana Pérez Rincón", 14, "Secundaria", "No aplica (estudiante)"),
    integrante(4, "Abuela", "Carmen Díaz", 67, "Primaria", "Pensionado"),
  ]
  return {
    fk_tmatricula: matricula,
    existe: false,
    id: null,
    anio,
    estado: "POR_CONFIRMAR",
    estado_nombre: "Por confirmar",
    fecha_confirmacion: null,
    confirmada_por: null,
    actualizada_en: null,
    copiada_de_anio: anio - 1,
    puede_modificar: true,
    estudiante: estudianteDe(matricula),
    matricula: MATRICULA,
    hogar: {
      personas_hogar: 5,
      vive_solo: false,
      estado_civil_padres: lv("ESTADO_CIVIL_PADRES", "Unión libre"),
      motivo_no_vive_padres: null,
      aportantes_convivientes: 2,
      aportantes_externos: null,
      ingresos: lv("RANGO_INGRESOS_HOGAR", "De 1 a 2 SMMLV"),
      tipologia_familiar: lv("TIPOLOGIA_FAMILIAR", LISTAS.TIPOLOGIA_FAMILIAR[2] as string),
      temas_escuela_padres: "Pautas de crianza y uso del tiempo libre",
      convivientes_identificados: 4,
      diferencia_hogar: 1,
      integrantes,
    },
    vivienda: {
      tipo_vivienda: lv("TIPO_VIVIENDA", "Casa"),
      tenencia_vivienda: lv("TENENCIA_VIVIENDA", "Arrendada"),
      descripcion_otra_vivienda: null,
      info_servicios: { id: opcionesFamiliaMock.find((o) => o.valor === "SERVICIOS_IDENTIFICADOS")!.id, valor: "SERVICIOS_IDENTIFICADOS", nombre: "Servicios identificados" },
      servicios: ["Acueducto", "Alcantarillado", "Energía eléctrica", "Gas", "Recolección de basuras"].map((n) => lv("SERVICIO_BASICO_VIVIENDA", n)),
      internet_hogar: lv("RESPUESTA_DISPONIBILIDAD", "No"),
      internet_estudiar: lv("RESPUESTA_DISPONIBILIDAD", "No"),
      frecuencia_domicilio: lv("FRECUENCIA_DOMICILIO", "Una vez al año"),
    },
    socioeconomica: {
      info_programas: lv("INFO_PROGRAMAS_SOCIALES", "Recibe programas"),
      programas: [lv("PROGRAMA_SOCIAL_HOGAR", "Renta Ciudadana")],
      equipo_estudiar: lv("DISPONIBILIDAD_EQUIPO", "Sí"),
    },
    situacion: {
      trabajo_estudiante: lv("TRABAJO_ESTUDIANTE", "No trabaja"),
      padre_temprana_edad: lv("RESPUESTA_ACOMPANAMIENTO", "No"),
      que_desea_estudiar: "Ingeniería de sistemas",
      lugar_hermanos: 2,
      proteccion_estado: null,
      desempeno_percibido: lv("DESEMPENO_PERCIBIDO", "Alto"),
      lugar_estudio: lv("RESPUESTA_DISPONIBILIDAD", "Sí"),
      horas_estudio: lv("HORAS_ESTUDIO", "Entre 1 y 2 horas"),
      programas_complementarios: null,
      medio_transporte: "Bus",
      tiempo_desplazamiento: 25,
      otra_informacion: null,
    },
    estrategias_requeridas: [lv("TIPO_ESTRATEGIA_PERMANENCIA", "Alimentación escolar (PAE)"), lv("TIPO_ESTRATEGIA_PERMANENCIA", "Tutorías y refuerzo")],
    trayectoria: {
      declarada: {
        curso_preescolar: lv("RESPUESTA_ACOMPANAMIENTO", "Sí"),
        anios_preescolar: 2,
        retiros_previos: 0,
        interrupciones_previas: 0,
        meses_fuera_sistema: 0,
        fuente: null,
        fecha_referencia: null,
        asistencia_anterior_pct: null,
        asistencia_anterior_periodo: null,
        asistencia_anterior_institucion: null,
        asistencia_anterior_fuente: null,
        dificultades: lv("RESPUESTA_ACOMPANAMIENTO", "Sí"),
        dificultades_cuales: "Dislexia leve diagnosticada, con apoyo de refuerzo",
        dificultades_fuente: null,
        dificultades_fecha: null,
        causas_repitencia: "Una enfermedad prolongada y un cambio de ciudad a mitad de año",
      },
      calculada: { repitente: true, matricula_anio_anterior: false },
    },
  }
}

const sinDiligenciar = (base: DatosFamilia): DatosFamilia => ({
  ...base,
  estado: "SIN_DILIGENCIAR",
  estado_nombre: "Sin diligenciar",
  copiada_de_anio: null,
  hogar: {
    ...base.hogar,
    personas_hogar: null,
    vive_solo: null,
    estado_civil_padres: null,
    aportantes_convivientes: null,
    ingresos: null,
    tipologia_familiar: null,
    temas_escuela_padres: null,
    convivientes_identificados: 1,
    diferencia_hogar: null,
    integrantes: [ACUDIENTE_DERIVADO],
  },
  vivienda: {
    tipo_vivienda: null,
    tenencia_vivienda: null,
    descripcion_otra_vivienda: null,
    info_servicios: null,
    servicios: [],
    internet_hogar: null,
    internet_estudiar: null,
    frecuencia_domicilio: null,
  },
  socioeconomica: { info_programas: null, programas: [], equipo_estudiar: null },
  situacion: {
    trabajo_estudiante: null,
    padre_temprana_edad: null,
    que_desea_estudiar: null,
    lugar_hermanos: null,
    proteccion_estado: null,
    desempeno_percibido: null,
    lugar_estudio: null,
    horas_estudio: null,
    programas_complementarios: null,
    medio_transporte: null,
    tiempo_desplazamiento: null,
    otra_informacion: null,
  },
  estrategias_requeridas: [],
  trayectoria: {
    declarada: {
      ...base.trayectoria.declarada,
      curso_preescolar: null,
      anios_preescolar: null,
      retiros_previos: null,
      interrupciones_previas: null,
      meses_fuera_sistema: null,
      dificultades: null,
      dificultades_cuales: null,
      causas_repitencia: null,
    },
    calculada: { repitente: false, matricula_anio_anterior: false },
  },
})

const confirmada = (base: DatosFamilia): DatosFamilia => ({
  ...base,
  existe: true,
  id: 55,
  estado: "CONFIRMADA",
  estado_nombre: "Confirmada",
  fecha_confirmacion: `${anio}-03-05`,
  confirmada_por: "Acudiente",
  actualizada_en: `${anio}-03-05T10:15:00`,
  copiada_de_anio: null,
})

export const escenarioFamilia = () => escenario("familia", "por-confirmar") as EscenarioFamilia

export function familiaMock(matricula: number, e: EscenarioFamilia): DatosFamilia {
  const base = conDatos(matricula)
  if (e === "sin-diligenciar") return sinDiligenciar(base)
  if (e === "confirmada") return confirmada(base)
  if (e === "no-modificable") return { ...confirmada(base), puede_modificar: false }
  return base
}

type Datos = Record<string, unknown>

const lvUno = (lista: string, id: unknown) => (id == null ? null : listaValorPorId(lista, id))
const lvVarios = (lista: string, ids: unknown) =>
  (Array.isArray(ids) ? ids : []).map((id) => listaValorPorId(lista, id)).filter((x): x is ItemLista => x != null)

/** Lo que guarda el PUT: la lectura siguiente refleja `DATOS` y queda Confirmada por el acudiente. */
export function aplicarGuardado(base: DatosFamilia, d: Datos): DatosFamilia {
  const personas = (clave: string) => (d[clave] ?? null) as number | null
  const texto = (clave: string) => (d[clave] ?? null) as string | null
  const integrantes = ((d.integrantes as Datos[] | undefined) ?? []).map((i, n) => ({
    id: 800 + n,
    orden: n + 2,
    parentesco: lvUno("PARENTESCO", i.fk_parentesco),
    nombre: (i.nombre ?? null) as string | null,
    edad: (i.edad ?? null) as number | null,
    escolaridad: lvUno("NIVEL_ESTUDIO", i.fk_escolaridad),
    empleo: lvUno("TIPO_EMPLEO", i.fk_empleo),
    vive_con_estudiante: (i.vive_con_estudiante ?? null) as boolean | null,
    es_cuidador_principal: (i.es_cuidador_principal ?? null) as boolean | null,
    es_acudiente: i.es_acudiente === true,
    apoyo: (i.apoyo ?? null) as string | null,
    numero_hijos: (i.numero_hijos ?? null) as number | null,
    derivado: false,
  }))
  const hayAcudiente = integrantes.some((i) => i.es_acudiente)
  const internetSi = lvUno("RESPUESTA_DISPONIBILIDAD", d.fk_internet_hogar)?.valor === "SI"
  const servicios = lvVarios("SERVICIO_BASICO_VIVIENDA", d.servicios)
  const internet = opcionesFamiliaMock.find((o) => o.lista === "SERVICIO_BASICO_VIVIENDA" && o.valor === "INTERNET")
  const convivientes = integrantes.filter((i) => i.vive_con_estudiante === true).length
  const declarada = base.trayectoria.declarada
  return {
    ...base,
    existe: true,
    id: base.id ?? 55,
    estado: "CONFIRMADA",
    estado_nombre: "Confirmada",
    fecha_confirmacion: format(new Date(), "yyyy-MM-dd"),
    confirmada_por: "Acudiente",
    actualizada_en: new Date().toISOString(),
    copiada_de_anio: null,
    hogar: {
      ...base.hogar,
      personas_hogar: personas("personas_hogar"),
      vive_solo: (d.vive_solo ?? null) as boolean | null,
      estado_civil_padres: lvUno("ESTADO_CIVIL_PADRES", d.fk_estado_civil_padres),
      motivo_no_vive_padres: texto("motivo_no_vive_padres"),
      aportantes_convivientes: personas("aportantes_convivientes"),
      ingresos: lvUno("RANGO_INGRESOS_HOGAR", d.fk_ingresos),
      tipologia_familiar: lvUno("TIPOLOGIA_FAMILIAR", d.fk_tipologia_familiar),
      temas_escuela_padres: texto("temas_escuela_padres"),
      convivientes_identificados: 1 + convivientes,
      diferencia_hogar: personas("personas_hogar") == null ? null : (personas("personas_hogar") as number) - 1 - convivientes,
      integrantes: [...(hayAcudiente ? [] : base.hogar.integrantes.filter((i) => i.derivado)), ...integrantes],
    },
    vivienda: {
      tipo_vivienda: lvUno("TIPO_VIVIENDA", d.fk_tipo_vivienda),
      tenencia_vivienda: lvUno("TENENCIA_VIVIENDA", d.fk_tenencia_vivienda),
      descripcion_otra_vivienda: texto("descripcion_otra_vivienda"),
      info_servicios: lvUno("INFO_SERVICIOS_VIVIENDA", d.fk_info_servicios),
      servicios: internetSi && internet ? [...servicios, ...lvVarios("SERVICIO_BASICO_VIVIENDA", [internet.id])] : servicios,
      internet_hogar: lvUno("RESPUESTA_DISPONIBILIDAD", d.fk_internet_hogar),
      internet_estudiar: lvUno("RESPUESTA_DISPONIBILIDAD", d.fk_internet_estudiar),
      frecuencia_domicilio: lvUno("FRECUENCIA_DOMICILIO", d.fk_frecuencia_domicilio),
    },
    socioeconomica: {
      info_programas: lvUno("INFO_PROGRAMAS_SOCIALES", d.fk_info_programas),
      programas: lvVarios("PROGRAMA_SOCIAL_HOGAR", d.programas),
      equipo_estudiar: lvUno("DISPONIBILIDAD_EQUIPO", d.fk_equipo_estudiar),
    },
    situacion: {
      ...base.situacion,
      trabajo_estudiante: lvUno("TRABAJO_ESTUDIANTE", d.fk_trabajo_estudiante),
      padre_temprana_edad: lvUno("RESPUESTA_ACOMPANAMIENTO", d.fk_padre_temprana_edad),
      que_desea_estudiar: texto("que_desea_estudiar"),
      desempeno_percibido: lvUno("DESEMPENO_PERCIBIDO", d.fk_desempeno_percibido),
      lugar_estudio: lvUno("RESPUESTA_DISPONIBILIDAD", d.fk_lugar_estudio),
      horas_estudio: lvUno("HORAS_ESTUDIO", d.fk_horas_estudio),
    },
    estrategias_requeridas: lvVarios("TIPO_ESTRATEGIA_PERMANENCIA", d.estrategias),
    trayectoria: {
      ...base.trayectoria,
      declarada: {
        ...declarada,
        curso_preescolar: lvUno("RESPUESTA_ACOMPANAMIENTO", d.fk_curso_preescolar),
        anios_preescolar: personas("anios_preescolar"),
        retiros_previos: personas("retiros_previos"),
        interrupciones_previas: personas("interrupciones_previas"),
        meses_fuera_sistema: personas("meses_fuera_sistema"),
        asistencia_anterior_pct: personas("asistencia_anterior_pct"),
        asistencia_anterior_periodo: texto("asistencia_anterior_periodo"),
        asistencia_anterior_institucion: texto("asistencia_anterior_institucion"),
        asistencia_anterior_fuente: texto("asistencia_anterior_fuente"),
        dificultades: lvUno("RESPUESTA_ACOMPANAMIENTO", d.fk_dificultades),
        dificultades_cuales: texto("dificultades_cuales"),
        causas_repitencia: texto("causas_repitencia"),
      },
    },
  }
}

const ENTERO = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max

/** Primer error del contrato (mismos textos que el back) o `null` si `DATOS` es válido. */
export function validarGuardado(d: unknown): string | null {
  if (d == null || typeof d !== "object" || Array.isArray(d)) return "Los datos de la familia y vivienda no son válidos."
  const x = d as Datos
  for (const i of (x.integrantes as Datos[] | undefined) ?? []) {
    if (i.fk_parentesco == null) return "Seleccione el parentesco de cada integrante"
    if (typeof i.vive_con_estudiante !== "boolean") return "Indique si cada integrante vive con el estudiante"
    if (i.edad != null && !ENTERO(i.edad, 0, 120)) return "Edad del integrante: indique un valor entre 0 y 120"
  }
  if (!ENTERO(x.personas_hogar, 1, 30)) return "Personas en el hogar: indique un valor entre 1 y 30"
  if (typeof x.vive_solo !== "boolean") return "Indique si el estudiante vive solo"
  if (x.fk_tipo_vivienda == null) return "Seleccione el tipo de vivienda"
  if (x.fk_tenencia_vivienda == null) return "Seleccione la tenencia de la vivienda"
  if (x.fk_internet_hogar == null) return "Indique la disponibilidad de internet en el hogar"
  if (x.fk_internet_estudiar == null) return "Indique si el estudiante tiene internet utilizable para estudiar"
  if (x.fk_info_servicios == null) return "Indique si la vivienda tiene servicios básicos"
  if (x.fk_info_programas == null) return "Indique si el hogar recibe programas sociales"
  if (x.fk_equipo_estudiar == null) return "Indique la disponibilidad de computador o tableta para estudiar"
  if (x.fk_trabajo_estudiante == null) return "Indique si el estudiante trabaja"
  if (x.fk_padre_temprana_edad == null) return "Indique si es madre o padre a temprana edad"
  if (x.fk_curso_preescolar == null) return "Indique si cursó preescolar"
  if (x.fk_dificultades == null) return "Indique si tiene dificultades de aprendizaje diagnosticadas"
  return null
}
