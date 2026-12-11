/**
 * Ficha de la evaluación en memoria (D.2.FIC, fase 3): compromisos, evidencias, seguimientos, el plan del ciclo
 * anterior y la anulación de cada evaluación de `evaluaciones.ts`, la entidad central. Se completan al cargar este
 * archivo con `completarEvaluaciones` (así `reiniciarEvaluaciones()` los restaura); las evaluaciones que se crean
 * después (abrir ciclo, agregar participante) los reciben vacíos al primer uso (`fichaDe`).
 *
 * ## Personas con datos propios (IE Central, ciclo 2026, etapas 11 a 16)
 *
 * | Evaluación | Compromisos | Evidencias | Seguimientos | Lo que sale en pantalla |
 * |---|---|---|---|---|
 * | Juan Ramírez (501) | Gestión académica (Martha López, concertado, sin evidencia) y Trabajo en equipo (él, en concertación) | 3: la suya, la de Carmen Medina (apoyo) y la de Martha López | Seguimiento I registrado el 12/06/2026 con observaciones del apoyo; Seguimiento II sin registrar | D.2.FIC.1 a 4: «2 (un seguimiento y una evidencia por aportar)», etapa Seguimiento II hasta el 30/09/2026 |
 * | Sandra Pineda (506) | 2 concertados sin evidencia | 1 | los dos registrados | D.2.FIC.1a: etapa Valoración final, 3 pendientes, plan del ciclo 2025 (No satisfactorio) |
 * | Marcela Torres (504) | 1 concertado con evidencia | 1 de Luis Herrera (apoyo) | Seguimiento II sin registrar | apoyo: Luis Herrera |
 * | Carmen Medina, Luisa Duarte, Andrés Lozano, Luis Herrera | 2, 1, 1, 1 | 2, 1, 1, 1 | registrados | |
 *
 * Las demás evaluaciones llevan datos genéricos: seguimientos registrados en las etapas ya iniciadas, un compromiso
 * concertado con su evidencia y una evidencia. En el ciclo 2026 de IE Central, la primera generada En seguimiento
 * tampoco tiene el Seguimiento II: con Juan Ramírez y Marcela Torres son los 3 pendientes de esa etapa en D.1.CIC.5.
 */
import type { EstadoCompromiso, FuncionEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { CICLO_IE_CENTRAL_2026, ciclosDb, type CicloMock } from "@/mocks/db/evaluacion-desempeno/ciclos"
import { protocolosDb } from "@/mocks/db/evaluacion-desempeno/configuracion"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"
import { completarEvaluaciones, EVALUACION, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"

export interface AutoriaMock {
  nombre: string
  funcion: FuncionEvaluacion
}

export interface CompromisoMock {
  id: number
  competenciaId: number
  competencia: string
  compromiso: string
  evidenciaEsperada: string
  fechaRevision: string | null
  propuestoPor: AutoriaMock
  estado: EstadoCompromiso
  observaciones: string | null
  /** La evidencia esperada ya se aportó (cuenta para los pendientes). */
  evidenciaAportada: boolean
  creado: string
  decidido: string | null
}

export interface EvidenciaMock {
  id: number
  fecha: string
  /** Código de `ED_TIPO_EVIDENCIA`. */
  tipo: string
  competencias: { id: number; nombre: string }[]
  descripcion: string
  aportadaPor: AutoriaMock
  /** Nombres de los archivos (el back guarda ids del file-service). */
  archivos: string[]
  aportadaEl: string
  /** Retirada: no se elimina, deja de mostrarse y queda en la Bitácora (D.2.FIC.13). */
  retirada: { fecha: string; por: string } | null
}

/** Un ítem de seguimiento por cada etapa de Seguimiento del cronograma congelado. */
export interface SeguimientoMock {
  id: number
  etapaId: number
  registrado: boolean
  fecha: string | null
  observacionesEvaluador: string | null
  acuerdos: string | null
  observacionesApoyo: string | null
  fechaApoyo: string | null
  apoyo: string | null
  observacionesEvaluado: string | null
}

export interface PlanAnteriorMock {
  ciclo: number
  /** Código de `ED_NIVEL_DESEMPENO`. */
  nivel: string
  /** Código de `ED_ESTADO_PLAN`. */
  estadoPlan: string
  acciones: { competencia: string; accion: string; fechaLimite: string; estado: string }[]
}

export interface AnulacionMock {
  fecha: string
  motivo: string
  por: string
  soportes: string[]
  /** Por decisión de autoridad sobre una En firme (D.2.LIS.6). */
  autoridad: boolean
  /** Estado que tenía al anularse. */
  estadoAnterior: string
}

// --- Competencias del protocolo congelado -------------------------------------------------------------------

const cicloDe = (e: EvaluacionMock) => ciclosDb.find((c) => c.id === e.cicloId) as CicloMock | undefined

/** Competencias del protocolo congelado en el ciclo que aplican al tipo de evaluado (contrato §4.3). */
export function competenciasDe(e: EvaluacionMock) {
  const protocolo = protocolosDb.find((p) => p.id === cicloDe(e)?.protocolo.id)
  return (protocolo?.competencias ?? []).filter((c) => c.aplica_a.includes(e.tipoEvaluado))
}

const competencia = (id: number) => {
  for (const p of protocolosDb) {
    const c = p.competencias.find((x) => x.id === id)
    if (c) return { id: c.id, nombre: c.nombre }
  }
  throw new Error(`Competencia ${id} no encontrada`)
}

// --- Ids ------------------------------------------------------------------------------------------------------

let siguienteCompromiso = 5000
let siguienteEvidencia = 7000
export const nuevoIdCompromiso = () => siguienteCompromiso++
export const nuevoIdEvidencia = () => siguienteEvidencia++

/** Ítems de seguimiento vacíos para las etapas de Seguimiento del ciclo (id = evaluación × 10 + orden). */
function seguimientosVacios(e: EvaluacionMock): SeguimientoMock[] {
  const etapas = (cicloDe(e)?.cronograma.etapas ?? []).filter((x) => x.tipo === "SEGUIMIENTO").sort((a, b) => a.inicio.localeCompare(b.inicio))
  return etapas.map((x, i) => ({
    id: e.id * 10 + i + 1,
    etapaId: x.id,
    registrado: false,
    fecha: null,
    observacionesEvaluador: null,
    acuerdos: null,
    observacionesApoyo: null,
    fechaApoyo: null,
    apoyo: null,
    observacionesEvaluado: null,
  }))
}

/** La ficha de una evaluación, creada vacía si es nueva (abrir ciclo o agregar participante después de cargar). */
export function fichaDe(e: EvaluacionMock) {
  e.compromisos ??= []
  e.evidencias ??= []
  e.seguimientos ??= seguimientosVacios(e)
  e.planAnterior ??= null
  e.anulacion ??= null
  return { compromisos: e.compromisos, evidencias: e.evidencias, seguimientos: e.seguimientos }
}

// --- Datos ----------------------------------------------------------------------------------------------------

const MARTHA: AutoriaMock = { nombre: "Martha López", funcion: "EVALUADOR" }
const evaluado = (e: EvaluacionMock): AutoriaMock => ({ nombre: e.funcionario.nombre, funcion: "EVALUADO" })
const apoyo = (nombre: string): AutoriaMock => ({ nombre, funcion: "APOYO" })

function compromiso(
  c: number,
  texto: string,
  evidenciaEsperada: string,
  fechaRevision: string | null,
  propuestoPor: AutoriaMock,
  estado: EstadoCompromiso,
  evidenciaAportada = false,
): CompromisoMock {
  return {
    id: nuevoIdCompromiso(),
    competenciaId: c,
    competencia: competencia(c).nombre,
    compromiso: texto,
    evidenciaEsperada,
    fechaRevision,
    propuestoPor,
    estado,
    observaciones: null,
    evidenciaAportada,
    creado: "2026-02-20",
    decidido: estado === "EN_CONCERTACION" ? null : "2026-02-27",
  }
}

function evidencia(fecha: string, tipo: string, competencias: number[], descripcion: string, por: AutoriaMock, archivos: string[]): EvidenciaMock {
  return {
    id: nuevoIdEvidencia(),
    fecha,
    tipo,
    competencias: competencias.map(competencia),
    descripcion,
    aportadaPor: por,
    archivos,
    aportadaEl: fecha,
    retirada: null,
  }
}

/** Registra el seguimiento de una etapa (por orden: 0 = Seguimiento I) con sus textos. */
function registrar(
  s: SeguimientoMock[],
  orden: number,
  fecha: string,
  observaciones: string,
  acuerdos: string | null,
  deApoyo?: { nombre: string; fecha: string; texto: string },
) {
  const item = s[orden]
  if (!item) return
  Object.assign(item, { registrado: true, fecha, observacionesEvaluador: observaciones, acuerdos })
  if (deApoyo) Object.assign(item, { observacionesApoyo: deApoyo.texto, fechaApoyo: deApoyo.fecha, apoyo: deApoyo.nombre })
}

const CON_NOMBRE = new Set<number>(Object.values(EVALUACION))

/** Datos de las personas del prototipo (IE Central, ciclo 2026). */
function datosConNombre(e: EvaluacionMock) {
  const { seguimientos: s } = fichaDe(e)
  switch (e.id) {
    case EVALUACION.JUAN_RAMIREZ:
      e.compromisos = [
        compromiso(1, "Aplicar rúbricas comunes en las evaluaciones de cada período.", "Rúbricas y registros de cada período", "2026-06-30", MARTHA, "CONCERTADO"),
        compromiso(6, "Liderar una jornada de planeación con el área.", "Acta de la jornada", "2026-09-30", evaluado(e), "EN_CONCERTACION"),
      ]
      e.evidencias = [
        evidencia("2026-03-12", "PLANEACION", [1], "Plan de aula del primer período", evaluado(e), ["plan-de-aula-primer-periodo.pdf"]),
        evidencia("2026-05-22", "OBSERVACION_CLASE", [1, 7], "Registro de la visita al grupo 7A", apoyo("Carmen Medina"), [
          "registro-visita-grupo-7a.pdf",
          "tablero-grupo-7a.jpg",
        ]),
        evidencia("2026-06-18", "SEGUIMIENTO", [4], "Acta de la reunión de área", MARTHA, ["acta-reunion-area.pdf"]),
      ]
      registrar(
        s,
        0,
        "2026-06-12",
        "Cumple con la entrega oportuna de planes de aula; se acuerda fortalecer el trabajo con el área.",
        "Jornada de planeación del área en el tercer período.",
        {
          nombre: "Carmen Medina",
          fecha: "2026-06-10",
          texto: "En la visita al grupo 7A se observó buen manejo del tablero; conviene variar las estrategias. Compromiso de planeación: avance del 60 %.",
        },
      )
      return
    case EVALUACION.SANDRA_PINEDA:
      e.compromisos = [
        compromiso(1, "Ajustar la planeación de aula a los resultados de la prueba diagnóstica.", "Planes de aula ajustados", "2026-08-28", MARTHA, "CONCERTADO"),
        compromiso(4, "Coordinar el proyecto de lectura del grado sexto.", "Informe del proyecto de lectura", "2026-10-30", evaluado(e), "CONCERTADO"),
      ]
      e.evidencias = [
        evidencia("2026-04-20", "PLANEACION_REGISTRO", [3], "Registro de asistencia y notas del primer período", evaluado(e), ["registro-primer-periodo.xlsx"]),
      ]
      registrar(s, 0, "2026-06-15", "Avanza en la planeación de aula; requiere acompañamiento en la evaluación formativa.", "Acompañamiento de clase entre pares en julio.")
      registrar(
        s,
        1,
        "2026-09-22",
        "Mejoró la retroalimentación a los estudiantes; mantiene dificultades en la comunicación con las familias.",
        "Taller de comunicación con familias en octubre.",
      )
      // Viene de un No satisfactorio en 2025: el Resumen muestra el seguimiento de su plan (D.2.FIC.1a).
      e.planAnterior = {
        ciclo: 2025,
        nivel: "NO_SATISFACTORIO",
        estadoPlan: "CONCERTADO",
        acciones: [
          { competencia: "Liderazgo", accion: "Curso de liderazgo pedagógico.", fechaLimite: "2026-05-30", estado: "CUMPLIDA" },
          { competencia: "Comunicación", accion: "Taller de comunicación con familias.", fechaLimite: "2026-08-30", estado: "EN_CURSO" },
          { competencia: "Gestión académica", accion: "Acompañamiento de clase entre pares.", fechaLimite: "2026-09-30", estado: "NO_CUMPLIDA" },
        ],
      }
      return
    case EVALUACION.MARCELA_TORRES:
      e.compromisos = [
        compromiso(2, "Implementar el programa de orientación vocacional de grado once.", "Informe del programa vocacional", "2026-08-31", MARTHA, "CONCERTADO", true),
      ]
      e.evidencias = [
        evidencia("2026-05-08", "OBSERVACION_CLASE", [2, 6], "Registro del taller de proyecto de vida en grado once", apoyo("Luis Herrera"), ["taller-proyecto-de-vida.pdf"]),
      ]
      registrar(s, 0, "2026-06-19", "Lleva el registro de casos al día y articula con las familias.", "Ampliar los talleres a grado décimo.", {
        nombre: "Luis Herrera",
        fecha: "2026-06-17",
        texto: "Los estudiantes de grado once valoran los talleres; conviene programarlos fuera de la jornada de evaluaciones.",
      })
      return
    case EVALUACION.CARMEN_MEDINA:
      e.compromisos = [
        compromiso(1, "Acompañar a los docentes nuevos en la planeación por áreas.", "Actas de acompañamiento", "2026-07-31", MARTHA, "CONCERTADO", true),
        compromiso(4, "Liderar el comité de convivencia del segundo semestre.", "Actas del comité", "2026-10-15", evaluado(e), "CONCERTADO", true),
      ]
      e.evidencias = [
        evidencia("2026-07-28", "SEGUIMIENTO", [1], "Actas de acompañamiento a docentes nuevos", evaluado(e), ["actas-acompanamiento.pdf"]),
        evidencia("2026-10-09", "SEGUIMIENTO", [4, 7], "Actas del comité de convivencia", evaluado(e), ["actas-comite-convivencia.pdf"]),
      ]
      registrar(s, 0, "2026-06-11", "Acompaña con constancia a los docentes nuevos.", "Formalizar el acompañamiento con actas.")
      registrar(s, 1, "2026-09-16", "El comité de convivencia sesiona según lo previsto.", null)
      return
    default:
      generica(e)
  }
}

/** Datos genéricos: seguimientos de las etapas ya iniciadas, un compromiso concertado con su evidencia y una evidencia. */
function generica(e: EvaluacionMock, sinSeguimientoII = false) {
  const { seguimientos: s } = fichaDe(e)
  if (e.estado === "EXCLUIDA") return
  const c = cicloDe(e)
  const anio = c?.anio ?? 2026
  const hoy = HOY_DESEMPENO
  const etapas = c?.cronograma.etapas ?? []
  s.forEach((item, i) => {
    const etapa = etapas.find((x) => x.id === item.etapaId)
    if (!etapa || etapa.inicio > hoy || (sinSeguimientoII && i === 1)) return
    registrar(
      s,
      i,
      `${etapa.inicio.slice(0, 8)}${String(15 + (e.id % 10)).padStart(2, "0")}`,
      "Cumple con lo planeado para la etapa; se mantienen los acuerdos del seguimiento anterior.",
      "Revisar los avances en el siguiente seguimiento.",
    )
  })
  const propias = competenciasDe(e)
  const funcional = propias.find((x) => x.tipo === "FUNCIONAL")
  const comportamental = propias.find((x) => x.tipo === "COMPORTAMENTAL")
  const autor = e.evaluador ? { nombre: e.evaluador.nombre, funcion: "EVALUADOR" as const } : evaluado(e)
  if (comportamental) {
    e.compromisos = [
      {
        ...compromiso(comportamental.id, "Participar en las jornadas de planeación institucional del año.", "Actas de las jornadas", `${anio}-09-30`, autor, "CONCERTADO", true),
        creado: `${anio}-02-20`,
        decidido: `${anio}-02-27`,
      },
    ]
  }
  if (funcional) {
    e.evidencias = [evidencia(`${anio}-05-14`, "PLANEACION", [funcional.id], "Plan de aula del primer período", evaluado(e), ["plan-de-aula.pdf"])]
  }
}

// La primera generada En seguimiento del ciclo 2026 de IE Central tampoco registró el Seguimiento II: con Juan Ramírez
// y Marcela Torres son los 3 pendientes de esa etapa en D.1.CIC.5.
let sinSeguimientoII = true
completarEvaluaciones((e) => {
  if (e.id === EVALUACION.PEDRO_GOMEZ) fichaDe(e)
  else if (CON_NOMBRE.has(e.id)) datosConNombre(e)
  else {
    const primera = sinSeguimientoII && e.cicloId === CICLO_IE_CENTRAL_2026 && e.estado === "EN_SEGUIMIENTO"
    if (primera) sinSeguimientoII = false
    generica(e, primera)
  }
})
