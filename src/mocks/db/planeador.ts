import type { Actividad } from "@/features/planeador/api/types/actividad"
import { MENSAJE_ACTIVIDAD_NO_EDITABLE } from "@/features/planeador/lib/actividad-editable"

/**
 * Seed determinista del Planeador. 12 actividades con fechas distribuidas
 * alrededor de agosto 2026 (algunas en meses vecinos para que el calendario
 * muestre variedad al navegar con las flechas) y `status` repartido entre
 * los 4 colores para que se vean los cuatro iconos.
 *
 * Las cuatro últimas (609-612) se solapan a propósito con las de agosto: el
 * 11 y el 18 quedan con tres actividades el mismo día —y el 18 con una
 * cuarta que cae en el "+N más"— para poder ver la celda del calendario
 * cargada, que con una sola fila por día no se distinguía del diseño viejo.
 *
 * Misma convención que `src/mocks/db/academic-periods.ts`: al refrescar la
 * página la DB en memoria se reinicia, así que sin seed no hay nada que
 * mostrar —la pantalla de Planeador aparecería vacía y los tests no
 * podrían asertar sobre datos.
 */
/** Campos de recuperación con `Actividad` completa (no los tipea el seed de
 *  abajo, ninguna de estas 12 actividades es una recuperación) — se
 *  completan con `.map()` en vez de repetirlos en cada literal. */
const RECUPERACION_VACIA: Pick<
  Actividad,
  | "recuperacionDestino"
  | "recuperacionActividadId"
  | "recuperacionTipoAplicacion"
  | "recuperacionTipoCalculo"
  | "recuperacionValorPonderacion"
> = {
  recuperacionDestino: "",
  recuperacionActividadId: undefined,
  recuperacionTipoAplicacion: "",
  recuperacionTipoCalculo: "",
  recuperacionValorPonderacion: undefined,
}

const PLANEADOR_SEED: Omit<Actividad, keyof typeof RECUPERACION_VACIA>[] = [
  {
    id: 601,
    nombre: "Proyecto final: Diseño de prototipo 1",
    tipo: "Proyecto",
    esRecuperacion: false,
    unidad: { id: 1, nombre: "Unidad 1" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "3º",
    grupo: "A",
    fechaInicio: "2026-08-04",
    fechaCierre: "2026-08-28",
    status: "en-curso",
    evaluados: 12,
    totalEstudiantes: 35,
    materiales: "Cartulina, marcadores, tijeras, pegante, compás.",
    recursos: [
      {
        id: 100,
        titulo: "Recurso 1",
        fuente: "YouTube — DesignCourse",
        tipo: "URL",
        url: "https://ejemplo.com/video-intro",
        descripcion: "Video introductorio.",
      },
      {
        id: 101,
        titulo: "Recurso 2",
        fuente: "Behance",
        tipo: "Unidad virtual",
        url: "https://behance.net/galeria",
        descripcion: "Galería de referencia.",
      },
    ],
    duracionEstimada: "20",
    semana: "3",
    modalidad: "Presencial",
    esEvaluativa: true,
    instrumento: "Rúbrica",
    ponderacion: 20,
    generaEvidencias: true,
    tipoEvidencia: "Archivo",
    requiereValidacion: false,
    observaciones: "Actividad integradora. Revisar rúbrica antes de entregar.",
    contenidos: ["Introducción al diseño", "Metodologías de prototipado", "Evaluación de propuestas"],
    objetivos: [
      "Aplicar técnicas de diseño centrado en el usuario",
      "Desarrollar un prototipo funcional",
    ],
    descripcionUnidad: [
      "Unidad dedicada al proceso de diseño y prototipado, enfocada en la resolución de problemas reales.",
    ],
    adaptaciones: [],
    rubrica: {
      id: 102,
      criterios: [
        {
          id: 103,
          nombre: "Diseño",
          descripcion: "",
          excelente: "Cumple con todos los criterios de diseño y aporta innovación.",
          ponderacion: 30,
          niveles: [],
        },
        {
          id: 104,
          nombre: "Funcionalidad",
          descripcion: "",
          excelente: "El prototipo resuelve el problema identificado.",
          ponderacion: 40,
          niveles: [],
        },
        {
          id: 105,
          nombre: "Presentación",
          descripcion: "",
          excelente: "Comunicación clara y profesional.",
          ponderacion: 30,
          niveles: [],
        },
      ],
    },
    listaCotejo: { id: 106, items: [] },
    escalaValoracion: {
      id: 107,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 602,
    nombre: "Académico diseño de prototipo 2",
    tipo: "Práctica",
    esRecuperacion: false,
    unidad: { id: 1, nombre: "Unidad 1" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "3º",
    grupo: "A",
    fechaInicio: "2026-08-05",
    fechaCierre: "2026-08-31",
    status: "programada",
    evaluados: 0,
    totalEstudiantes: 32,
    materiales: "Cuaderno de bocetos, lápices de grafito.",
    recursos: [
      {
        id: 108,
        titulo: "Recurso 1",
        fuente: "Miro — tablero de diseño",
        tipo: "Unidad virtual",
        url: "https://miro.com/app/board/abc",
        descripcion: "Lienzo colaborativo para bocetos.",
      },
    ],
    duracionEstimada: "12",
    semana: "3",
    modalidad: "Híbrida",
    esEvaluativa: false,
    instrumento: "—",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Sincronizar con el equipo de diseño.",
    contenidos: ["Bocetado rápido", "Iteración"],
    objetivos: ["Practicar el flujo iterativo de diseño"],
    descripcionUnidad: ["Sesiones prácticas de bocetado."],
    adaptaciones: [],
    rubrica: {
      id: 109,
      criterios: [
        {
          id: 103,
          nombre: "Calidad del boceto",
          descripcion: "",
          excelente: "Trazo limpio, proporciones correctas.",
          ponderacion: 50,
          niveles: [],
        },
        {
          id: 104,
          nombre: "Iteración",
          descripcion: "",
          excelente: "Múltiples versiones progresivas.",
          ponderacion: 50,
          niveles: [],
        },
      ],
    },
    listaCotejo: { id: 110, items: [] },
    escalaValoracion: {
      id: 111,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 603,
    nombre: "Plan de estudio diseño de prototipo 3",
    tipo: "Proyecto",
    esRecuperacion: false,
    unidad: { id: 1, nombre: "Unidad 1" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "3º",
    grupo: "A",
    fechaInicio: "2026-08-11",
    fechaCierre: "2026-09-04",
    status: "completada",
    evaluados: 35,
    totalEstudiantes: 35,
    materiales: "Documento de plan, plantilla entregable.",
    recursos: [],
    duracionEstimada: "8",
    semana: "4",
    modalidad: "Virtual",
    esEvaluativa: false,
    instrumento: "—",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Plan cerrado y aprobado por coordinación.",
    contenidos: ["Planificación", "Hitos"],
    objetivos: ["Documentar el cronograma del proyecto"],
    descripcionUnidad: ["Etapa de planificación."],
    adaptaciones: [],
    rubrica: {
      id: 112,
      criterios: [
        {
          id: 103,
          nombre: "Coherencia",
          descripcion: "",
          excelente: "Hitos alineados con objetivos.",
          ponderacion: 100,
          niveles: [],
        },
      ],
    },
    listaCotejo: { id: 113, items: [] },
    escalaValoracion: {
      id: 114,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 604,
    nombre: "Rendimiento diseño de prototipo",
    tipo: "Otro",
    // Única del seed marcada como recuperación: es sumativa
    // (`esEvaluativa: true`), así que el toggle "Es una recuperación"
    // se muestra activado al abrir su edición — demuestra el caso "on".
    esRecuperacion: true,
    unidad: { id: 1, nombre: "Unidad 1" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "3º",
    grupo: "A",
    fechaInicio: "2026-08-18",
    fechaCierre: "2026-08-22",
    status: "retrasada",
    evaluados: 8,
    totalEstudiantes: 30,
    materiales: "Sin materiales asignados.",
    recursos: [],
    duracionEstimada: "2",
    semana: "5",
    modalidad: "Presencial",
    esEvaluativa: true,
    instrumento: "Lista de cotejo",
    ponderacion: 20,
    generaEvidencias: false,
    tipoEvidencia: "—",
    requiereValidacion: true,
    observaciones: "Cancelada por recorte de cronograma.",
    contenidos: ["Pruebas de uso"],
    objetivos: ["Medir el rendimiento del prototipo"],
    descripcionUnidad: ["Sesión cancelada."],
    adaptaciones: [],
    rubrica: {
      id: 115,
      criterios: [],
    },
    // Actividad sumativa con "Lista de cotejo" como instrumento: cada ítem
    // trae su `ponderacion` (sumando 100 entre los dos) para que el form
    // muestre el campo de ponderación al lado de la descripción — ver
    // `ListaCotejoItemCard` en `form-editar-actividad.tsx`.
    listaCotejo: {
      id: 116,
      items: [
        {
          id: 117,
          descripcion: "Identifica correctamente las fallas de funcionamiento del prototipo.",
          ponderacion: 60,
        },
        {
          id: 118,
          descripcion: "Registra los resultados de las pruebas con evidencia fotográfica.",
          ponderacion: 40,
        },
      ],
    },
    escalaValoracion: {
      id: 119,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 605,
    nombre: "Taller de ideación",
    tipo: "Práctica",
    esRecuperacion: false,
    unidad: { id: 2, nombre: "Unidad 2" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "3º",
    grupo: "B",
    fechaInicio: "2026-09-02",
    fechaCierre: "2026-09-10",
    status: "programada",
    evaluados: 5,
    totalEstudiantes: 28,
    materiales: "Post-its, marcadores, pizarra.",
    recursos: [],
    duracionEstimada: "4",
    semana: "6",
    modalidad: "Presencial",
    esEvaluativa: false,
    instrumento: "—",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Sesión grupal.",
    contenidos: ["Lluvia de ideas"],
    objetivos: ["Generar al menos 10 ideas por equipo"],
    descripcionUnidad: ["Dinámica de ideación."],
    adaptaciones: [],
    rubrica: {
      id: 120,
      criterios: [],
    },
    listaCotejo: { id: 121, items: [] },
    escalaValoracion: {
      id: 122,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 606,
    nombre: "Evaluación intermedia",
    tipo: "Otro",
    esRecuperacion: false,
    unidad: { id: 2, nombre: "Unidad 2" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "3º",
    grupo: "B",
    fechaInicio: "2026-09-15",
    fechaCierre: "2026-09-22",
    status: "en-curso",
    evaluados: 19,
    totalEstudiantes: 34,
    materiales: "Enunciado impreso, computador.",
    recursos: [
      {
        id: 123,
        titulo: "Recurso 1",
        fuente: "Drive — enunciado",
        tipo: "Unidad virtual",
        url: "https://drive.google.com/file/enunciado",
        descripcion: "Documento con el enunciado.",
      },
    ],
    duracionEstimada: "3",
    semana: "7",
    modalidad: "Virtual",
    esEvaluativa: true,
    // Única del seed con instrumento "Escala de valoración": demuestra
    // `EscalaValoracionSection` (ver `form-editar-actividad.tsx`) con
    // niveles poblados y su `ponderacion` (suman 100 entre los tres,
    // igual que un criterio de rúbrica).
    instrumento: "Escala de valoración",
    ponderacion: 20,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: true,
    observaciones: "Aplicar protocolo de validación.",
    contenidos: ["Conceptos clave de la unidad"],
    objetivos: ["Medir comprensión de los temas"],
    descripcionUnidad: ["Evaluación de mitad de unidad."],
    adaptaciones: [],
    rubrica: {
      id: 124,
      criterios: [],
    },
    listaCotejo: { id: 125, items: [] },
    escalaValoracion: {
      id: 126,
      tipo: "Cualitativa",
      // Escala por criterio (Reglas 40-42): cada criterio con sus propios niveles. El
      // segundo agrega "En proceso" solo para él (cambio local de la actividad).
      criterios: [
        {
          id: 1261,
          nombre: "Comprensión",
          interpretacion: "",
          niveles: [
          { id: 127, nombre: "Bajo", descripcion: "No logra explicar los conceptos.", ponderacion: 1 },
          { id: 128, nombre: "Básico", descripcion: "Explica parcialmente los conceptos.", ponderacion: 3 },
          { id: 129, nombre: "Alto", descripcion: "Explica los conceptos con claridad.", ponderacion: 4 },
          { id: 1291, nombre: "Superior", descripcion: "Explica y relaciona los conceptos.", ponderacion: 5 },
          ],
        },
        {
          id: 1262,
          nombre: "Aplicación",
          interpretacion: "",
          niveles: [
          { id: 1301, nombre: "Bajo", descripcion: "No aplica lo aprendido.", ponderacion: 1 },
          { id: 1302, nombre: "En proceso", descripcion: "Aplica con ayuda.", ponderacion: 2 },
          { id: 1303, nombre: "Básico", descripcion: "Aplica en casos sencillos.", ponderacion: 3 },
          { id: 1304, nombre: "Alto", descripcion: "Aplica en casos nuevos.", ponderacion: 4 },
          { id: 1305, nombre: "Superior", descripcion: "Aplica y propone soluciones propias.", ponderacion: 5 },
          ],
        },
      ],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 607,
    nombre: "Proyecto integrador",
    tipo: "Proyecto",
    esRecuperacion: false,
    // Unidad 3 tiene enfoque formativo (ver `unidades-tematicas.ts`):
    // sus actividades no admiten `esEvaluativa: true`, así que esta
    // queda no-sumativa desde el seed —no la corrige el form al
    // abrirla, ya nace consistente con la regla de negocio.
    unidad: { id: 3, nombre: "Unidad 3" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "4º",
    grupo: "A",
    fechaInicio: "2026-10-01",
    fechaCierre: "2026-10-30",
    status: "programada",
    evaluados: 0,
    totalEstudiantes: 31,
    materiales: "Bitácora, software de diseño.",
    recursos: [],
    duracionEstimada: "40",
    semana: "10",
    modalidad: "Híbrida",
    esEvaluativa: false,
    instrumento: "Rúbrica analítica",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Maqueta",
    requiereValidacion: true,
    observaciones: "Entrega final del semestre.",
    contenidos: ["Integración de contenidos", "Síntesis"],
    objetivos: ["Integrar todos los conceptos del semestre"],
    descripcionUnidad: ["Proyecto final."],
    adaptaciones: [],
    rubrica: {
      id: 130,
      criterios: [
        {
          id: 103,
          nombre: "Calidad técnica",
          descripcion: "",
          excelente: "Solución robusta y escalable.",
          ponderacion: 50,
          niveles: [],
        },
        {
          id: 104,
          nombre: "Calidad estética",
          descripcion: "",
          excelente: "Diseño visual coherente y atractivo.",
          ponderacion: 30,
          niveles: [],
        },
        {
          id: 105,
          nombre: "Documentación",
          descripcion: "",
          excelente: "Bitácora completa y bien escrita.",
          ponderacion: 20,
          niveles: [],
        },
      ],
    },
    listaCotejo: { id: 131, items: [] },
    escalaValoracion: {
      id: 132,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 608,
    nombre: "Cierre y autoevaluación",
    tipo: "Otro",
    esRecuperacion: false,
    unidad: { id: 3, nombre: "Unidad 3" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Diseño",
    grado: "4º",
    grupo: "A",
    fechaInicio: "2026-11-03",
    fechaCierre: "2026-11-07",
    status: "completada",
    evaluados: 29,
    totalEstudiantes: 29,
    materiales: "Formato de autoevaluación.",
    recursos: [],
    duracionEstimada: "2",
    semana: "12",
    modalidad: "Virtual",
    esEvaluativa: false,
    instrumento: "Autoevaluación",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Actividad de cierre del ciclo.",
    contenidos: ["Reflexión", "Metacognición"],
    objetivos: ["Identificar logros y áreas de mejora"],
    descripcionUnidad: ["Cierre del semestre."],
    adaptaciones: [],
    rubrica: {
      id: 133,
      criterios: [
        {
          id: 103,
          nombre: "Reflexión",
          descripcion: "",
          excelente: "Reflexión profunda y autocrítica honesta.",
          ponderacion: 100,
          niveles: [],
        },
      ],
    },
    listaCotejo: { id: 134, items: [] },
    escalaValoracion: {
      id: 135,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 609,
    nombre: "Taller de comprensión lectora",
    tipo: "Práctica",
    esRecuperacion: false,
    unidad: { id: 1, nombre: "Unidad 1" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Lengua castellana",
    grado: "3º",
    grupo: "A",
    fechaInicio: "2026-08-11",
    fechaCierre: "2026-08-18",
    status: "en-curso",
    evaluados: 12,
    totalEstudiantes: 30,
    materiales: "Sin materiales asignados.",
    recursos: [],
    duracionEstimada: "2",
    semana: "3",
    modalidad: "Presencial",
    esEvaluativa: false,
    instrumento: "Lista de cotejo",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Comparte semana con la evaluación de rendimiento.",
    contenidos: ["Lengua castellana"],
    objetivos: ["Cumplir con la actividad programada"],
    descripcionUnidad: ["Taller de comprensión lectora."],
    adaptaciones: [],
    rubrica: {
      id: 136,
      criterios: [],
    },
    // Actividad NO sumativa con "Lista de cotejo": los ítems no traen
    // `ponderacion` — el form no muestra ese campo cuando `esEvaluativa`
    // es `false` (ver el mockup: "¿Es actividad evaluativa? No").
    listaCotejo: {
      id: 137,
      items: [
        {
          id: 138,
          descripcion: "Identifica la idea principal de cada párrafo del texto.",
        },
        {
          id: 139,
          descripcion: "Responde correctamente las preguntas de comprensión literal.",
        },
      ],
    },
    escalaValoracion: {
      id: 140,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 610,
    nombre: "Laboratorio de ecosistemas",
    tipo: "Práctica",
    esRecuperacion: false,
    unidad: { id: 1, nombre: "Unidad 1" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Ciencias naturales",
    grado: "3º",
    grupo: "A",
    fechaInicio: "2026-08-18",
    fechaCierre: "2026-08-28",
    status: "programada",
    evaluados: 0,
    totalEstudiantes: 30,
    materiales: "Sin materiales asignados.",
    recursos: [],
    duracionEstimada: "2",
    semana: "4",
    modalidad: "Presencial",
    esEvaluativa: false,
    instrumento: "Rúbrica",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Salida al laboratorio.",
    contenidos: ["Ciencias naturales"],
    objetivos: ["Cumplir con la actividad programada"],
    descripcionUnidad: ["Laboratorio de ecosistemas."],
    adaptaciones: [],
    rubrica: {
      id: 141,
      criterios: [],
    },
    listaCotejo: { id: 142, items: [] },
    escalaValoracion: {
      id: 143,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 611,
    nombre: "Mural colaborativo",
    tipo: "Proyecto",
    esRecuperacion: false,
    unidad: { id: 2, nombre: "Unidad 2" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Artística",
    grado: "3º",
    grupo: "B",
    fechaInicio: "2026-08-11",
    fechaCierre: "2026-08-11",
    status: "completada",
    evaluados: 28,
    totalEstudiantes: 28,
    materiales: "Sin materiales asignados.",
    recursos: [],
    duracionEstimada: "2",
    semana: "3",
    modalidad: "Presencial",
    esEvaluativa: false,
    instrumento: "Rúbrica",
    ponderacion: 0,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Inicia y cierra el mismo día.",
    contenidos: ["Artística"],
    objetivos: ["Cumplir con la actividad programada"],
    descripcionUnidad: ["Mural colaborativo."],
    adaptaciones: [],
    rubrica: {
      id: 144,
      criterios: [],
    },
    listaCotejo: { id: 145, items: [] },
    escalaValoracion: {
      id: 146,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
  {
    id: 612,
    nombre: "Quiz de fracciones",
    tipo: "Otro",
    esRecuperacion: false,
    unidad: { id: 2, nombre: "Unidad 2" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: "Matemáticas",
    grado: "4º",
    grupo: "A",
    fechaInicio: "2026-08-18",
    fechaCierre: "2026-08-31",
    status: "retrasada",
    evaluados: 0,
    totalEstudiantes: 32,
    materiales: "Sin materiales asignados.",
    recursos: [],
    duracionEstimada: "2",
    semana: "4",
    modalidad: "Virtual",
    esEvaluativa: true,
    // Única del seed con escala NUMÉRICA: demuestra la rama
    // `valorMinimo`/`valorMaximo`/`interpretacionRangos` de
    // `EscalaValoracionSection` (la 606 ya cubre la rama "Cualitativa"
    // con `niveles`).
    instrumento: "Escala de valoración",
    ponderacion: 20,
    generaEvidencias: true,
    tipoEvidencia: "Documento",
    requiereValidacion: false,
    observaciones: "Cancelada por jornada pedagógica.",
    contenidos: ["Matemáticas"],
    objetivos: ["Cumplir con la actividad programada"],
    descripcionUnidad: ["Quiz de fracciones."],
    adaptaciones: [],
    rubrica: {
      id: 147,
      criterios: [],
    },
    listaCotejo: { id: 148, items: [] },
    escalaValoracion: {
      id: 149,
      tipo: "Numérica",
      criterios: [
        {
          id: 1491,
          nombre: "Exactitud",
          valorMinimo: 0,
          valorMaximo: 5,
          interpretacion: "1-2: Insuficiente. 3: Aceptable. 4-5: Sobresaliente.",
          niveles: [],
        },
        { id: 1492, nombre: "Procedimiento", valorMinimo: 0, valorMaximo: 10, interpretacion: "", niveles: [] },
      ],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  },
]

export const planeadorDb: Actividad[] = PLANEADOR_SEED.map((actividad) => ({
  ...actividad,
  ...RECUPERACION_VACIA,
}))

/**
 * Quita una actividad por id. Devuelve `true` si la encontró y borró,
 * `false` si no existía. La mutación de delete usa esto directamente;
 * tener la operación encapsulada evita que el handler quede acoplado a
 * detalles del array (mismo patrón que `matricula/deleteMatriculaById`).
 */
export function deleteActividadById(id: number): boolean {
  const index = planeadorDb.findIndex((row) => row.id === id)
  if (index === -1) return false
  planeadorDb.splice(index, 1)
  return true
}

/**
 * Agrega una actividad nueva al frente del listado (más reciente primero,
 * mismo criterio que `matriculaDb.unshift` en `mocks/db/matricula.ts`). El
 * handler de creación le asigna el `id` antes de llamar a esto — acá no se
 * genera ninguno.
 */
export function addActividad(actividad: Actividad): Actividad {
  planeadorDb.unshift(actividad)
  return actividad
}

// ── Subida de un material tipo Archivo (paso 1 de 2, V426) ─────────────────
// El paso 2 (PUT .../materiales) solo manda el `fkTarchivo`: el nombre del
// archivo se pierde ahí, igual que en el real. Se guarda acá para poder
// seguir mostrándolo en la lista de recursos — mismo truco que
// `registrarArchivoSubido` en el mock de asistencia.
//
// Se guarda además un object URL del binario para que la VISTA PREVIA de un
// archivo ya "guardado" funcione también con el mock: el real la resuelve
// acuñando un token contra `file-service`, y acá ese token se responde con
// esta URL (ver el handler de `/files/view-token/:id`). Vale mientras viva
// la pestaña — el mock no tiene dónde persistir bytes, así que los del seed
// no tienen ninguna y caen al estado de error, que es la verdad.
interface ArchivoMaterialMock {
  nombre: string
  url: string
}

const archivosMaterial = new Map<number, ArchivoMaterialMock>()
let siguientePkArchivoMaterial = 700000

export function registrarArchivoMaterial(archivo: File): number {
  const pk = siguientePkArchivoMaterial++
  archivosMaterial.set(pk, { nombre: archivo.name, url: URL.createObjectURL(archivo) })
  return pk
}

export function nombreArchivoMaterial(pk: number): string {
  return archivosMaterial.get(pk)?.nombre ?? `Archivo ${pk}`
}

/** `null` si ese id no se subió en esta sesión — no hay bytes que servir. */
export function urlArchivoMaterial(pk: number): string | null {
  return archivosMaterial.get(pk)?.url ?? null
}

// ── Regla 37 (sso `fn_actividad_motivo_no_editable`) ─────────────────────────
// Con un resultado (nota, observación, "No presentó") o siendo base de una
// recuperación, la actividad ya no se edita: el real responde 409 en todas
// sus escrituras y lo expone en el detalle y los listados. El seed no tiene
// filas de resultado por actividad: cuenta `evaluados` del seed más lo que se
// califique u observe en la sesión (planilla/panel).
const conResultadoEnSesion = new Set<number>()

export function registrarResultadoMock(actividadId: number): void {
  conResultadoEnSesion.add(actividadId)
}

export const MENSAJE_BASE_RECUPERACION_MOCK =
  "No puedes editar esta actividad porque es la base de una recuperación."

/** Reglas 38/39: con resultados la actividad no se elimina (sso `tiene_resultados`). */
export function tieneResultadosMock(actividadId: number): boolean {
  const actividad = planeadorDb.find((row) => row.id === actividadId)
  return Boolean(actividad && (actividad.evaluados > 0 || conResultadoEnSesion.has(actividadId)))
}

export function motivoNoEditableMock(actividadId: number): string | undefined {
  const actividad = planeadorDb.find((row) => row.id === actividadId)
  if (!actividad) return undefined
  if (actividad.evaluados > 0 || conResultadoEnSesion.has(actividadId)) return MENSAJE_ACTIVIDAD_NO_EDITABLE
  if (planeadorDb.some((row) => row.esRecuperacion && row.recuperacionActividadId === actividadId)) {
    return MENSAJE_BASE_RECUPERACION_MOCK
  }
  return undefined
}
