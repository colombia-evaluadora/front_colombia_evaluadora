import { CATALOGOS_MATRICULA_NUEVOS, METODOLOGIAS } from "@/mocks/db/metodologia"
import { http, HttpResponse, delay } from "msw"

import { JORNADAS_ORDEN, jornadasDb } from "../../db/academic-period/jornadas"
import { academicPeriodStatusesDb } from "../../db/academic-period/academic-period-statuses"
import { evaluationPeriodStatusesDb } from "../../db/academic-period/evaluation-period-statuses"
import { ratingScaleTypesDb } from "../../db/academic-period/rating-scale-types"
import { ratingSymbolsDb } from "../../db/academic-period/rating-symbols"
import { metodologiasDb } from "../../db/academic-period/metodologias"
import { GRADE_NAMES } from "../../db/academic-period/grades"
import { EVALUATION_CRITERIA_CATALOGS } from "../../db/academic-period/evaluation-criteria"
import { GRADES } from "../../db/reservations"
import { formatGrade } from "@/features/coverage/shared/api/ui-mappings"
import type { MatriculaStatus } from "@/features/coverage/matricula/api/types/matricula"

// Estados de la matrícula (lista ESTADO_MATRICULA); el `nombre` es el valor que usa el front.
const MATRICULA_STATUSES: MatriculaStatus[] = [
  "Cursando",
  "Aprobado",
  "Reprobado",
  "Retirado",
  "Graduado",
  "Promovido",
  "Promovido Anticipadamente",
  "Reubicado",
  "Trasladado",
  "Sin definir",
  "Desertor",
  "Esperando Aprobación",
  "Rechazado",
]

/** Lista de valores con código (VALOR) y nombre, como TLISTA_VALOR. */
const listaCodigos = (filas: [string, string][], base: number) =>
  filas.map(([valor, nombre], i) => ({ pk_lista_valor: base + i, nombre, valor, accion: null }))
import { iconosDb } from "@/mocks/db/listas-valor"
import {
  ESTADOS_CITACION_MOCK,
  ESTADOS_COMPROMISO_MOCK,
  MOTIVOS_CITACION_MOCK,
  RESPONSABLES_COMPROMISO_MOCK,
  TIPOS_COMPROMISO_MOCK,
  type CatalogoMock,
} from "@/mocks/db/citaciones-compromisos"
import { TIPOS_RECONOCIMIENTO_MOCK } from "@/mocks/db/reconocimientos"
import { LISTAS_VALOR_COMUNICADO } from "@/mocks/db/comunicaciones-listas-valor"
import { DESTINATARIOS_OBSERVACION_MOCK } from "@/mocks/handlers/observaciones-sugerencias"
import {
  AVISO_SM_MOCK,
  CAUSA_INASISTENCIA_MOCK,
  INSTANCIA_DISCIPLINARIA_MOCK,
  TIPO_COMPORTAMIENTO_MOCK,
  TIPO_SITUACION_MOCK,
} from "@/mocks/db/configuracion-ge"
import { LISTAS_JERARQUICAS } from "@/mocks/db/catalogs/listas-jerarquicas"
import { TEMAS_ORIENTACION_MOCK } from "@/mocks/db/temas-orientacion"

interface SelectCategoryRow {
  pk_lista_valor: number
  nombre: string
  valor: string
  accion: string | null
  etiqueta?: string | null
  fk_tlista_valor_padre?: number | null
}

const deMock = (lista: CatalogoMock[]): SelectCategoryRow[] =>
  lista.map((c) => ({ pk_lista_valor: c.pk, nombre: c.nombre, valor: c.valor, accion: null }))

/** Condiciones de la sede (Anexo A, formato de sede del SIMPADE; sso V445.1). Ids 9100+ para no chocar. */
const LISTAS_CONDICIONES_SEDE: Record<string, [string, string][]> = {
  ESTADO_INFRAESTRUCTURA: [["MUY_BUENO", "Muy bueno"], ["BUENO", "Bueno"], ["REGULAR", "Regular"], ["MALO", "Malo"], ["MUY_MALO", "Muy malo"]],
  ZONA_RIESGO_SEDE: [["INUNDACION", "Inundación"], ["DESLIZAMIENTO", "Deslizamiento"], ["FALLA_GEOLOGICA", "Falla geológica"], ["RELLENO_SANITARIO", "Relleno sanitario"], ["ZONA_PANTANOSA", "Zona pantanosa"], ["NO_APLICA", "No aplica"]],
  SERVICIO_SEDE: [["AGUA", "Agua"], ["ALCANTARILLADO", "Alcantarillado"], ["GAS", "Gas"], ["TELEFONO", "Teléfono"], ["RECOLECCION_BASURA", "Recolección de basura"], ["INTERNET", "Internet"], ["ENERGIA", "Energía"]],
  LABORATORIO_SEDE: [["CIENCIAS", "Ciencias"], ["COMPUTACION", "Computación"], ["FISICA", "Física"], ["QUIMICA", "Química"], ["MULTIMEDIA", "Multimedia"]],
  JORNADA_COMPLEMENTARIA: [["MUSICA", "Música"], ["APOYO_PEDAGOGICO", "Apoyo pedagógico"], ["ARTES", "Artes"], ["LECTURA", "Lectura"], ["DEPORTES", "Deportes"], ["DESARROLLO_HUMANO", "Desarrollo humano"], ["LUDICA", "Lúdica"], ["AMBIENTAL", "Ambiental"], ["CIENTIFICA", "Científica"], ["ESTILOS_VIDA_SALUDABLE", "Estilos de vida saludable"], ["REFUERZO_ESCOLAR", "Refuerzo escolar"], ["PREESCOLAR_INTEGRAL", "Preescolar integral"]],
}

/**
 * TIC de la sede (Anexo A, C600 módulo VIII; sso V445.1): [categoría, id base, [valor, nombre][]]. NIVEL_USO_TIC
 * empieza en 9440 porque el mock de TIC ofrece primaria (9441) y media (9443).
 */
const LISTAS_TIC_SEDE: [string, number, [string, string][]][] = [
  ["TIPO_ENERGIA_SEDE", 9200, [["RED_CONVENCIONAL", "Red eléctrica convencional"], ["PANELES_SOLARES", "Paneles solares"], ["EOLICA", "Eólica"], ["TERMICA", "Térmica"], ["HIDRAULICA", "Hidráulica"], ["PLANTA_COMBUSTIBLE", "Planta de combustible"]]],
  ["MOTIVO_SIN_INTERNET", 9210, [["COSTOSO", "Es muy costoso"], ["SIN_DISPOSITIVOS", "No tiene dispositivos"], ["SIN_COBERTURA", "No hay cobertura (no llega señal)"], ["NO_NECESARIO", "No considera necesario el uso de internet"]]],
  ["PRESENCIA_WEB_SEDE", 9220, [["PAGINA_WEB", "Página web"], ["REDES_SOCIALES", "Redes sociales"], ["BLOGS", "Blogs"], ["NINGUNO", "La sede educativa no tiene presencia web"]]],
  ["TIPO_BIEN_TIC", 9230, [["ESCRITORIO", "Computadores de escritorio"], ["PORTATILES", "Computadores portátiles"], ["TABLETAS", "Tabletas"]]],
  ["CAUSA_CAMBIO_BIEN_TIC", 9240, [["SUMINISTRO", "Suministro de equipos (préstamo)"], ["DONACION", "Donación de equipos"], ["COMPRA", "Compra de equipos"], ["REPARACION", "Reparación de equipos"], ["ALQUILER", "Alquiler de equipos"], ["SIN_USO_BUEN_ESTADO", "Sin uso pero en buen estado"], ["OBSOLETOS", "Obsoletos o por daño en equipos"], ["HURTO", "Hurto de equipos"], ["OTRO", "Otro"]]],
  ["ORIGEN_BIEN_TIC", 9260, [["COMPUTADORES_EDUCAR", "Computadores para educar"], ["OBRAS_IMPUESTOS", "Proyectos obras por impuestos"], ["REGALIAS", "Proyectos de regalías"], ["MUNICIPIO", "Municipio"], ["GOBERNACION", "Gobernación"], ["SECTOR_PRIVADO", "Desde el sector privado"]]],
  ["ACTIVIDAD_USO_TIC", 9270, [["INTRANET", "Exposición y enseñanza de los contenidos curriculares en red (intranet)"], ["BUSCADORES", "Consulta de contenidos educativos, mediante buscadores en internet"], ["PLATAFORMA_VIRTUAL", "Aprendizaje y evaluación del aprendizaje utilizando una plataforma virtual"]]],
  ["NIVEL_USO_TIC", 9440, [["PREESCOLAR", "Preescolar"], ["BASICA_PRIMARIA", "Básica primaria"], ["BASICA_SECUNDARIA", "Básica secundaria"], ["MEDIA", "Media"], ["CLEI", "CLEI"]]],
  ["FRECUENCIA_USO_TIC", 9280, [["NINGUN_DIA", "Ningún día a la semana"], ["TODOS_LOS_DIAS", "Todos los días de la semana"], ["SEMANAL", "Al menos una vez a la semana"], ["MENSUAL", "Al menos una vez al mes"], ["OCASIONAL", "Una vez al mes pero no todos los meses del año"]]],
  ["ACTIVIDAD_DOCENTE_TIC", 9290, [["PLAN_ESTUDIOS", "Elaborar plan de estudios"], ["PLANIFICAR_CLASES", "Planificar clases"], ["ACTIVIDADES_ACADEMICAS", "Desarrollar actividades académicas con los estudiantes"], ["EVALUACIONES_AULA", "Realizar evaluaciones de aula"]]],
  ["ENTIDAD_ACTIVIDAD_TIC", 9300, [["MEN", "Ministerio de Educación"], ["MINTIC", "MinTIC"], ["SECRETARIA", "Secretaría de Educación"], ["UNIVERSIDADES", "Universidades privadas y oficiales"], ["EMPRESA_PRIVADA", "Empresa privada u organizaciones internacionales"], ["NINGUNO", "No ha participado"]]],
  ["ACCION_SEGUIMIENTO_TIC", 9310, [["EVALUACIONES_LINEA", "Evaluaciones académicas en línea para los estudiantes"], ["REPORTES_PADRES", "Envío de reportes de evaluaciones de estudiantes a los padres de familia a través de medio electrónico"], ["SEGUIMIENTO_APRENDIZAJE", "Seguimiento al aprendizaje de los estudiantes por parte de docentes o padres"], ["PLANEACION_CURRICULAR", "Seguimiento a los procesos de planeación curricular"], ["NINGUNO", "No realiza acciones de seguimiento y evaluación con TIC"]]],
  ["PROYECTO_USO_TIC", 9320, [["FORMACION_DOCENTE", "Formación docente en uso de TIC"], ["CONTENIDOS_DIGITALES", "Gestión y distribución de contenidos educativos digitales"], ["DOTACION", "Dotación en infraestructura tecnológica (dispositivos tecnológicos y conectividad)"], ["CONECTIVIDAD", "Servicios de conectividad"], ["NINGUNO", "No ha participado"]]],
  ["RECURSO_EDUCATIVO_TIC", 9330, [["LABORATORIOS_VIRTUALES", "Acceso a laboratorios experimentales virtuales o plataformas educativas"], ["RECURSOS_ABIERTOS", "Acceso a recursos educativos digitales abiertos"], ["LMS", "Sistema de gestión del aprendizaje LMS (Learning Management System)"], ["SOFTWARE_EDUCATIVO", "Software educativo"]]],
  ["SERVICIO_COLOMBIA_APRENDE", 9340, [["COMUNIDADES_PRACTICA", "Comunidades de práctica"], ["BANCO_CONTENIDOS", "Banco de contenidos educativos"], ["EXPERIENCIAS_TIC", "Experiencias TIC"], ["EDUSITIOS", "Edusitios"], ["CAMPUS_VIRTUAL", "Campus virtual (cursos virtuales)"], ["NINGUNO", "No se conoce el Portal Educativo Colombia Aprende"]]],
  ["CANAL_COMUNIDAD_TIC", 9350, [["FORMACION_DOCENTE", "Formación docente"], ["EVENTOS_ACADEMICOS", "Participación en eventos académicos"], ["DIVULGACION", "Divulgación de las actividades de la sede educativa"], ["COMPARTIR_INFORMACION", "Compartir información"]]],
  ["REPOSITORIO_EDUCATIVO", 9360, [["BANCO_CONTENIDOS", "Banco de contenidos"], ["PLATAFORMAS_EDUCATIVAS", "Plataformas educativas"], ["PORTALES_EDUCATIVOS", "Portales educativos"], ["BIBLIOTECAS_DIGITALES", "Bibliotecas digitales"], ["NINGUNO", "No tiene acceso a los repositorios"]]],
  ["COMPONENTE_PLAN_TIC", 9370, [["INFRAESTRUCTURA", "Infraestructura o conectividad de los bienes TIC"], ["FORMACION_DOCENTE", "Formación docente en uso y apropiación de TIC"], ["CONTENIDOS_PLATAFORMAS", "Gestión de contenidos educativos digitales y uso de plataformas"], ["SEGUIMIENTO_PLAN", "Seguimiento y evaluación a la implementación del plan de gestión TIC"]]],
  ["ESTRATEGIA_FLEXIBLE", 9380, [["NINGUNO", "No se aplica ninguna estrategia"], ["RADIO", "Radio"], ["TELEVISION", "Televisión"], ["PLATAFORMAS_VIRTUALES", "Plataformas virtuales (a través de internet en PC, portátil, Tablet o celular)"], ["APPS_COMUNICACION", "Aplicaciones de comunicación (a través de internet en PC, portátil, Tablet o celular)"], ["GUIAS_CORREO", "Guías de contenido pedagógico a través de correo electrónico"], ["GUIAS_FISICAS", "Guías físicas de contenidos pedagógicos"], ["LLAMADAS", "Llamadas telefónicas"], ["VISITAS", "Visitas presenciales"]]],
]

/** Estatuto docente (pk, nombre). El 1278 es el de los funcionarios del prototipo. */
export const ESTATUTOS_DOCENTES: [number, string][] = [
  [9501, "Decreto 2277 de 1979"],
  [9502, "Decreto 1278 de 2002"],
]

/** Grado escalafón, hijo del estatuto: 1A a 3D en el 1278 (2A = 9514) y grados 1 a 14 en el 2277. */
export const GRADOS_ESCALAFON: SelectCategoryRow[] = [
  ...["1A", "1B", "1C", "1D", "2A", "2B", "2C", "2D", "3A", "3B", "3C", "3D"].map((nombre, i) => ({
    pk_lista_valor: 9510 + i,
    nombre,
    valor: nombre,
    accion: null,
    fk_tlista_valor_padre: 9502,
  })),
  ...Array.from({ length: 14 }, (_, i) => ({
    pk_lista_valor: 9530 + i,
    nombre: `Grado ${i + 1}`,
    valor: String(i + 1),
    accion: null,
    fk_tlista_valor_padre: 9501,
  })),
]

export const CATALOGS_BY_CATEGORIA: Record<string, () => SelectCategoryRow[]> = {
  ...Object.fromEntries(
    LISTAS_TIC_SEDE.map(([k, base, filas]) => [
      k,
      () => filas.map(([valor, nombre], j) => ({ pk_lista_valor: base + j, nombre, valor, accion: null, orden: j + 1 })),
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(LISTAS_CONDICIONES_SEDE).map(([k, filas], i) => [
      k,
      () => filas.map(([valor, nombre], j) => ({ pk_lista_valor: 9100 + i * 20 + j, nombre, valor, accion: null, orden: j + 1 })),
    ]),
  ),
  TEMA_ORIENTACION_TERRITORIAL: () => deMock(TEMAS_ORIENTACION_MOCK),
  // Funcionarios (E.3.DOC.2): Estatuto docente y su lista hija Grado escalafón (`?padre=`).
  ESTATUTO_DOCENTE: () => ESTATUTOS_DOCENTES.map(([pk, nombre]) => ({ pk_lista_valor: pk, nombre, valor: nombre, accion: null })),
  ESCALAFON: () => GRADOS_ESCALAFON,
  ...Object.fromEntries(Object.entries(LISTAS_JERARQUICAS).map(([k, filas]) => [k, () => filas])),
  ...Object.fromEntries(Object.entries(LISTAS_VALOR_COMUNICADO).map(([k, filas]) => [k, () => filas])),
  METODOLOGIA: () => METODOLOGIAS.map((m) => ({ ...m, valor: m.nombre, accion: null })),
  ...Object.fromEntries(
    Object.entries(CATALOGOS_MATRICULA_NUEVOS).map(([k, filas]) => [
      k,
      () => filas.map((f) => ({ ...f, valor: f.nombre, accion: null })),
    ]),
  ),
  // Citaciones y compromisos (V609): pk estables para que los filtros por pk funcionen.
  ESTADO_CITACION: () => deMock(ESTADOS_CITACION_MOCK),
  MOTIVO_CITACION: () => deMock(MOTIVOS_CITACION_MOCK),
  TIPO_COMPROMISO: () => deMock(TIPOS_COMPROMISO_MOCK),
  RESPONSABLE_COMPROMISO: () => deMock(RESPONSABLES_COMPROMISO_MOCK),
  // Observaciones y sugerencias (V631): pk estables para el filtro «Dirigida a».
  DESTINATARIOS_OBSERVACION: () => DESTINATARIOS_OBSERVACION_MOCK,
  ESTADO_COMPROMISO: () => deMock(ESTADOS_COMPROMISO_MOCK),
  TIPO_RECONOCIMIENTO: () => deMock(TIPOS_RECONOCIMIENTO_MOCK),
  // Configuración de Gestión estudiantil (mocks/db/configuracion-ge): pk estables 84xx.
  TIPO_COMPORTAMIENTO: () => TIPO_COMPORTAMIENTO_MOCK,
  TIPO_SITUACION: () => TIPO_SITUACION_MOCK,
  INSTANCIA_DISCIPLINARIA: () => INSTANCIA_DISCIPLINARIA_MOCK,
  AVISO_ACUDIENTE_SM_SEGUIMIENTO: () => AVISO_SM_MOCK,
  CAUSA_INASISTENCIA: () => CAUSA_INASISTENCIA_MOCK,
  // En el orden del prototipo: Completa, Mañana, Tarde, Nocturna, Fin de semana, Única.
  JORNADA: () =>
    [...jornadasDb].sort((a, b) => JORNADAS_ORDEN.indexOf(a.id) - JORNADAS_ORDEN.indexOf(b.id)).map((jornada) => ({
      pk_lista_valor: jornada.id,
      nombre: jornada.name,
      valor: jornada.name,
      accion: null,
    })),
  ESTADOPERIODO: () =>
    academicPeriodStatusesDb.map((status) => ({
      pk_lista_valor: status.id,
      nombre: status.label,
      valor: status.key,
      accion: null,
    })),
  ESTADOPERIODOEVALUACION: () =>
    evaluationPeriodStatusesDb.map((status) => ({
      pk_lista_valor: status.id,
      nombre: status.label,
      valor: status.key,
      accion: null,
    })),

  TIPO_VALORACION: () =>
    ratingScaleTypesDb.map((option, i) => ({
      pk_lista_valor: i + 1,
      nombre: option.label,
      valor: option.key,
      accion: null,
    })),
  // Iconografía (Administración): la misma del mock de Lista de Valores, solo los activos y en su orden.
  ICONOGRAFIA: () =>
    iconosDb
      .filter((icono) => icono.active && icono.habilitado)
      .sort((a, b) => a.orden - b.orden)
      .map((icono) => ({
        pk_lista_valor: icono.pkIcono,
        nombre: icono.nombre,
        valor: icono.valor,
        accion: null,
      })),
  GRAFICA_CARITA: () =>
    ratingSymbolsDb
      .filter((symbol) => symbol.categoria === "carita")
      .map((symbol, i) => ({
        pk_lista_valor: i + 1,
        nombre: symbol.label,
        valor: symbol.valor,
        accion: null,
      })),
  GRAFICA_SIMBOLO: () =>
    ratingSymbolsDb
      .filter((symbol) => symbol.categoria === "valoracion")
      .map((symbol, i) => ({
        pk_lista_valor: i + 1,
        nombre: symbol.label,
        valor: symbol.valor,
        accion: null,
      })),
  MODELO_PEDAGOGICO: () =>
    metodologiasDb.map((option, i) => ({
      pk_lista_valor: i + 1,
      nombre: option.label,
      valor: option.key,
      accion: null,
    })),
  // Nombres como en la Lista de Valores real ("Sexto"), VALOR "0".."11".
  GRADOS: () => [
    ...GRADES.map((grade, i) => ({
      pk_lista_valor: i + 1,
      nombre: GRADE_NAMES[grade] ?? formatGrade(grade),
      valor: String(grade),
      accion: null,
    })),
    // Ciclos de adultos (grados 21 a 26), con el mismo pk = VALOR + 1.
    ...[21, 22, 23, 24, 25, 26].map((valor) => ({ pk_lista_valor: valor + 1, nombre: `Ciclo ${valor}`, valor: String(valor), accion: null })),
  ],
  TIPO_DOCUMENTO: () =>
    ["Registro civil", "Tarjeta de identidad", "Cédula de ciudadanía", "Cédula de extranjería", "Pasaporte"].map(
      (nombre, i) => ({ pk_lista_valor: i + 1, nombre, valor: nombre, accion: null }),
    ),
  GENERO: () =>
    ["Masculino", "Femenino"].map((nombre, i) => ({
      pk_lista_valor: i + 1,
      nombre,
      valor: nombre,
      accion: null,
    })),
  PARENTESCO: () =>
    ["Padre", "Madre", "Abuelo/a", "Tío/a", "Hermano/a", "Tutor legal"].map((nombre, i) => ({
      pk_lista_valor: i + 1,
      nombre,
      valor: nombre,
      accion: null,
    })),
  ESTADO_RESERVA: () =>
    listaCodigos([["RESERVADA", "Reservada"], ["SIN_CONTINUIDAD", "Sin continuidad"], ["LIBERADA", "Liberada"], ["MATRICULADA", "Matriculada"]], 9100),
  ESTADO_TRASLADO_RESERVA: () =>
    listaCodigos([["PENDIENTE", "Pendiente"], ["ACEPTADO", "Aceptado"], ["RECHAZADO", "Rechazado"], ["CANCELADO", "Cancelado"]], 9110),
  ESTADO_OPCION_INSCRIPCION: () =>
    listaCodigos(
      [["PENDIENTE", "Pendiente"], ["EN_LISTA_ESPERA", "En lista de espera"], ["ADMITIDA", "Admitida"], ["NO_ADMITIDA", "No admitida"], ["DESCARTADA", "Descartada"]],
      9120,
    ),
  SITUACION_EDAD: () =>
    listaCodigos(
      [["EN_EDAD", "En edad"], ["PREEXTRAEDAD", "Preextraedad"], ["EXTRAEDAD", "Extraedad"], ["BAJA_EDAD", "Baja edad"], ["SIN_CALCULAR", "Sin calcular"]],
      9130,
    ),
  MODALIDAD_MATRICULA: () =>
    listaCodigos([["ANUAL", "Anual"], ["SEMESTRAL", "Semestral"], ["TRIMESTRAL", "Trimestral"], ["BIMESTRAL", "Bimestral"]], 9140),
  MOTIVO_NOVEDAD_RETIRO: () =>
    listaCodigos(
      [
        ["SOLICITUD_ACUDIENTE", "Solicitud del acudiente o del estudiante mayor de edad"],
        ["DECISION_ESTABLECIMIENTO", "Decisión del establecimiento"],
        ["REQUERIMIENTO_OTRA_ENTIDAD", "Requerimiento de otra entidad territorial o establecimiento"],
        ["FALLECIMIENTO", "Fallecimiento"],
        ["INASISTENCIA_CONTINUA", "Inasistencia continua de más de 30 días calendario sin justificación válida"],
        ["SISTEMA_CAMBIO_GRADO", "Cambio de grado sin la especialidad en jornada contraria"],
      ],
      9150,
    ),
  FORMA_POSTULACION: () => listaCodigos([["ABIERTA", "Abierta"], ["ORIGEN", "Por el establecimiento de origen"]], 9200),
  MODO_PROCESO: () => listaCodigos([["MANUAL", "Manual"], ["AUTOMATICA", "Automática"]], 9210),
  DESEMPATE: () => listaCodigos([["SORTEO", "Sorteo"], ["ORDEN", "Orden de inscripción"]], 9220),
  ESTADO_CONVOCATORIA: () =>
    listaCodigos(
      [["PROGRAMADA", "Programada"], ["EN_POSTULACION", "En postulación"], ["EN_SELECCION", "En selección"], ["PUBLICADA", "Publicada"], ["CERRADA", "Cerrada"]],
      9230,
    ),
  ESTADO_CONTINUIDAD: () =>
    listaCodigos([["PREVISTA", "Prevista"], ["PENDIENTE_GRUPO", "Pendiente de grupo"], ["CREADA", "Creada"], ["SIN_CONTINUIDAD", "Sin continuidad"]], 9240),
  TIPO_CAMBIO_GRADO: () =>
    listaCodigos([["PROMOCION", "Promoción anticipada"], ["REUBICACION", "Reubicación"], ["CORRECCION", "Corrección"]], 9250),
  DECISION_REGISTROS_EXISTENTES: () => listaCodigos([["HOMOLOGAR", "Homologar"], ["DESCARTAR", "Descartar"]], 9260),
  DECISION_REGISTROS_NUEVA: () => listaCodigos([["HOMOLOGAR", "Homologar de vuelta"], ["DESCARTAR", "Descartar"]], 9270),
  PRESENTACION_CALIFICACIONES: () => listaCodigos([["ESCALA", "Escala de valoración"], ["FORMATO", "Formato de calificación"]], 9280),
  FORMA_LIBRO: () => listaCodigos([["GRUPO", "Por grupo"], ["ESTUDIANTE", "Por estudiante"]], 9290),
  AGRUPACION_ESTADISTICA_EDADES: () =>
    listaCodigos(
      [
        ["GRADO", "Grado"],
        ["GRUPO", "Grupo"],
        ["SEDE", "Sede"],
        ["JORNADA", "Jornada"],
        ["NIVEL", "Nivel de enseñanza"],
        ["METODOLOGIA", "Metodología"],
        ["ESTADO", "Estado de la matrícula"],
        ["ESTABLECIMIENTO", "Establecimiento"],
      ],
      9300,
    ),
  COLUMNAS_ESTADISTICA_EDADES: () =>
    listaCodigos([["AUTOMATICO", "Automático"], ["EDAD", "Edad por año"], ["RANGO", "Rango de edad"], ["SITUACION", "Situación de edad"]], 9310),
  ESTADO_MATRICULA: () =>
    MATRICULA_STATUSES.map((nombre, i) => ({
      pk_lista_valor: i + 1,
      nombre,
      valor: String(i + 1),
      accion: null,
    })),
  // Catálogo `TIPO_ACTIVIDAD` real que resuelve `FK_TLV_TIPO_ACTIVIDAD` en
  // `fn_actividad_crear`/`_actualizar` (V224, colección Postman
  // `planeador-actividad`) — el Planeador ya no lo hardcodea en el `<Select>`.
  TIPO_ACTIVIDAD: () =>
    ["Proyecto", "Exposición", "Práctica", "Ensayo", "Debate", "Simulación", "Otro"].map(
      (nombre, i) => ({ pk_lista_valor: i + 1, nombre, valor: nombre, accion: null }),
    ),
  // Catálogo `INSTRUMENTO_EVALUACION` real que resuelve
  // `FK_TLV_INSTRUMENTO_EVALUACION` (V226/V240, colección Postman
  // `planeador-instrumentos`). `nombre`/`valor` calcados de una respuesta
  // real: el label de "Otro" es "Otro (personalizado)", no "Otro" —
  // `use-instrumento-evaluacion-catalog.ts` resuelve por `valor`
  // precisamente porque el label no coincide con el código.
  INSTRUMENTO_EVALUACION: () =>
    [
      { nombre: "Rúbrica", valor: "RUBRICA" },
      { nombre: "Lista de cotejo", valor: "LISTA_COTEJO" },
      { nombre: "Escala de valoración", valor: "ESCALA_VALORACION" },
      { nombre: "Cuestionario en línea", valor: "CUESTIONARIO_EN_LINEA" },
      { nombre: "Otro (personalizado)", valor: "OTRO" },
    ].map(({ nombre, valor }, i) => ({
      pk_lista_valor: i + 1,
      nombre,
      valor,
      accion: null,
    })),
  // Listas del cuestionario en línea (V553.3): `NOMBRE` y `VALOR` son el mismo texto.
  TIPO_PREGUNTA: () =>
    ["Selección única", "Verdadero o falso", "Selección múltiple", "Respuesta abierta", "Archivo"].map(
      (nombre, i) => ({ pk_lista_valor: 7100 + i, nombre, valor: nombre, accion: null }),
    ),
  ORDEN_CUESTIONARIO: () =>
    ["Fijo", "Aleatorio por intento"].map((nombre, i) => ({
      pk_lista_valor: 7110 + i,
      nombre,
      valor: nombre,
      accion: null,
      predeterminado: i === 0,
    })),
  RETROALIMENTACION_CUESTIONARIO: () =>
    ["Resultado y comentarios", "Resultado, comentarios y soluciones"].map((nombre, i) => ({
      pk_lista_valor: 7120 + i,
      nombre,
      valor: nombre,
      accion: null,
      predeterminado: i === 0,
    })),
  ADAPTACION_CUESTIONARIO: () =>
    ["Tiempo adicional", "Apertura o cierre particulares", "Versión alternativa de preguntas"].map((nombre, i) => ({
      pk_lista_valor: 7130 + i,
      nombre,
      valor: nombre,
      accion: null,
    })),
  // Catálogo `ELEMENTO_CALCULO_DEF` real — resuelve un campo de Periodos
  // Académicos (`use-evaluation-criteria-options.ts`), sin relación con el
  // Planeador. No confundir con `AGRUPACION_PLANILLA` (abajo): comparten el
  // patrón "dos opciones de agrupación", pero son catálogos distintos.
  ELEMENTO_CALCULO_DEF: () =>
    [
      { nombre: "Instrumentos", valor: "1" },
      { nombre: "Actividades", valor: "2" },
    ].map((opt, i) => ({ pk_lista_valor: i + 1, nombre: opt.nombre, valor: opt.valor, accion: null })),
  // Catálogo `AGRUPACION_PLANILLA` real — resuelve el "Ver por" de la
  // Planilla de calificación (agrupar columnas por unidad temática o
  // dejarlas sueltas por actividad); el Planeador ya no lo hardcodea en el
  // `<Select>`. `valor` calcado de una respuesta real (colección Postman
  // `planeador-delta-cambios`, punto 7): `ACTIVIDAD`/`UNIDAD`, no el label —
  // `use-agrupacion-planilla-catalog.ts` empareja por acá.
  AGRUPACION_PLANILLA: () =>
    [
      { nombre: "Actividades", valor: "ACTIVIDAD" },
      { nombre: "Unidad", valor: "UNIDAD" },
    ].map(({ nombre, valor }, i) => ({
      pk_lista_valor: i + 1,
      nombre,
      valor,
      accion: null,
    })),
  // Catálogo `TIPO_RECURSO` real que resuelve `tipoRecurso` de
  // `PUT /planeador/actividades/:id/materiales` (colección Postman
  // `planeador-guia-completa`, 4.7) — `use-tipo-recurso-catalog.ts` resuelve
  // por `nombre` (substring), no hay `valor` confirmado todavía.
  TIPO_RECURSO: () =>
    [
      { nombre: "URL / Sitio web", valor: "URL" },
      { nombre: "Archivo", valor: "ARCHIVO" },
      { nombre: "Unidad virtual / Repositorio", valor: "REPOSITORIO" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  // Catálogo `TIPO_ESCALA` real — resuelve `tipoEscala` de
  // `PUT /planeador/actividades/:id/instrumento` cuando el instrumento es
  // "Escala de valoración" (colección Postman
  // `planeador-instrumentos-tipos-completo`, 3.3/4.2: NUMERICA/CUALITATIVA).
  TIPO_ESCALA: () =>
    [
      { nombre: "Numérica", valor: "NUMERICA" },
      { nombre: "Cualitativa", valor: "CUALITATIVA" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  // Catálogo `TIPO_EVIDENCIA_OTRO` real — resuelve `tipoEvidencia` cuando el
  // instrumento es "Otro" (misma colección, 5.3: ARCHIVO | ENLACE |
  // OBSERVACION_DIRECTA | REGISTRO_CAMPO).
  TIPO_EVIDENCIA_OTRO: () =>
    [
      { nombre: "Archivo", valor: "ARCHIVO" },
      { nombre: "Enlace", valor: "ENLACE" },
      { nombre: "Observación directa", valor: "OBSERVACION_DIRECTA" },
      { nombre: "Registro en campo", valor: "REGISTRO_CAMPO" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  // Catálogo `TIPO_ADAPTACION` real — resuelve `tipoAdaptacion` de
  // `PUT /planeador/actividades/:id/adaptaciones` (colección Postman
  // `planeador-guia-completa`, 4.8).
  TIPO_ADAPTACION: () =>
    [
      "Discapacidad visual",
      "Discapacidad auditiva",
      "Dificultades cognitivas",
      "Estilo de aprendizaje",
      "Modalidad",
      "Nivel de desempeño",
      "Otro",
    ].map((nombre, i) => ({ pk_lista_valor: i + 1, nombre, valor: nombre, accion: null })),
  // Catálogo `FORMATO_ADAPTACION` real — resuelve `formatoAdaptacion` de la
  // misma ruta cuando `usaVersionModificada = "S"` (seed real: V224).
  FORMATO_ADAPTACION: () =>
    [
      { nombre: "Archivo", valor: "ARCHIVO" },
      { nombre: "Enlace", valor: "ENLACE" },
      { nombre: "Biblioteca", valor: "BIBLIOTECA" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  // Catálogo `APLICA_A` real — resuelve `aplicaA` de la misma ruta.
  APLICA_A: () =>
    [
      { nombre: "A todo el grupo", valor: "TODO_EL_GRUPO" },
      { nombre: "Estudiantes específicos", valor: "ESTUDIANTES_SELECCIONADOS" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  // Catálogo de asistencias -- el valor 4 no existe (ver Postman de
  // `SSO - Asistencias`).
  TIPO_ASISTENCIA: () =>
    [
      { valor: 1, nombre: "Asistió" },
      { valor: 2, nombre: "No asistió" },
      { valor: 3, nombre: "No asistió (justificado)" },
      { valor: 5, nombre: "Llegó tarde" },
      { valor: 6, nombre: "Llegó tarde (justificado)" },
    ].map((opt, i) => ({ pk_lista_valor: i + 1, nombre: opt.nombre, valor: String(opt.valor), accion: null })),
  // Lista blanca de "Materiales de apoyo" (Regla 82, `use-dominio-material-
  // catalog.ts`) — sin esto, el catálogo real resuelve `[]` (categoría
  // desconocida, no 404: ver el fallback del handler) y bloqueaba CUALQUIER
  // URL con mocks activos, no solo las que de verdad hay que rechazar.
  // Regla 96, planillas auxiliares (sso V747). Calificaciones y Rúbricas
  // están en la lista aunque el modal todavía no las ofrece.
  TIPO_PLANILLA_AUXILIAR: () =>
    [
      { nombre: "Listado de estudiantes", valor: "LISTADO" },
      { nombre: "Asistencia", valor: "ASISTENCIA" },
      { nombre: "Calificaciones", valor: "CALIFICACIONES" },
      { nombre: "Rúbricas", valor: "RUBRICAS" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  CONTENIDO_PLANILLA: () =>
    [
      { nombre: "En blanco", valor: "EN_BLANCO", predeterminado: true },
      { nombre: "Con lo registrado", valor: "CON_REGISTRADO", predeterminado: false },
    ].map((o, i) => ({ pk_lista_valor: i + 1, accion: null, ...o })),
  // Regla 109: fuente de la justificación sin archivo (sso V542.3).
  FUENTE_JUSTIFICACION: () =>
    ["Llamada del acudiente", "Mensaje del acudiente", "Aviso del establecimiento", "Otra"].map((nombre, i) => ({
      pk_lista_valor: i + 1,
      nombre,
      valor: nombre,
      accion: null,
    })),
  // Regla 117: modo de registro de asistencia del grupo (valor = código que guarda el grupo).
  MODO_ASISTENCIA: () =>
    [
      { nombre: "Por clase", valor: "POR_CLASE" },
      { nombre: "Diaria", valor: "DIARIA" },
    ].map(({ nombre, valor }, i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })),
  // Reportes externos (R.3.REP.4; sso V830.23).
  UNIDAD_REPORTE: () => listaCodigos([["ESTUDIANTE", "Estudiante"], ["MATRICULA", "Matrícula"], ["ESTABLECIMIENTO", "Establecimiento"]], 9600),
  FORMATO_ARCHIVO_REPORTE: () => listaCodigos([["EXCEL", "Excel"], ["CSV", "CSV"], ["TXT", "TXT"]], 9610),
  DOMINIO_MATERIAL_URL: () =>
    ["classroom.google.com", "youtube.com", "wikipedia.org", "moodle.org", "khanacademy.org"].map(
      (dominio, i) => ({ pk_lista_valor: i + 1, nombre: dominio, valor: dominio, accion: null }),
    ),
  DOMINIO_MATERIAL_REPOSITORIO: () =>
    ["drive.google.com", "dropbox.com", "onedrive.live.com", "mega.nz", "sharepoint.com"].map(
      (dominio, i) => ({ pk_lista_valor: i + 1, nombre: dominio, valor: dominio, accion: null }),
    ),
}

export const selectCatalogHandlers = [
  http.get("*/api/eval-col/select/:categoria", async ({ params, request }) => {
    await delay(150)
    const categoria = String(params.categoria).toUpperCase()
    const criteria = EVALUATION_CRITERIA_CATALOGS[categoria as keyof typeof EVALUATION_CRITERIA_CATALOGS]
    const rows =
      CATALOGS_BY_CATEGORIA[categoria]?.() ??
      criteria?.map((o) => ({ pk_lista_valor: o.id, nombre: o.nombre, valor: o.nombre, accion: null })) ??
      []
    // Grado escalafón se pide con su Estatuto docente (`?padre=`): solo los hijos de ese padre.
    const padre = categoria === "ESCALAFON" ? new URL(request.url).searchParams.get("padre") : null
    if (padre) {
      return HttpResponse.json({ rows: rows.filter((row) => String(row.fk_tlista_valor_padre) === padre) })
    }
    return HttpResponse.json({ rows })
  }),
]
