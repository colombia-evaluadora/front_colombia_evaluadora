/**
 * Configuración de Evaluación del Desempeño en memoria (D.5): protocolos, cronogramas y parámetros, con las cifras de
 * las pantallas del prototipo (04/12/2026). Recargar la página la reinicia.
 */
import type { CompetenciaRow, CronogramaRow, ParametrosRow, ProtocoloDetalleRow } from "@/features/evaluacion-desempeno/api/rows"

/**
 * Protocolos (D.5.PRO.1). El prototipo dibuja cuatro competencias; con solo esas, el Docente orientador no tiene
 * comportamental ni el Rector funcional y el protocolo no sería válido (Sección 8.1). Se agregan dos para que lo sea
 * (pregunta abierta en el contrato).
 */
const COMPETENCIAS_CNSC: CompetenciaRow[] = [
  { id: 1, nombre: "Gestión académica", tipo: "FUNCIONAL", aplica_a: ["DOCENTE", "COORDINADOR"], area_gestion: "ACADEMICA", descriptor: "Planea, desarrolla y evalúa los procesos de enseñanza y aprendizaje.", peso: 2 },
  { id: 2, nombre: "Acompañamiento socioemocional y vocacional", tipo: "FUNCIONAL", aplica_a: ["DOCENTE_ORIENTADOR"], area_gestion: null, descriptor: "Orienta a los estudiantes en su desarrollo personal y vocacional.", peso: 2 },
  { id: 3, nombre: "Gestión administrativa", tipo: "FUNCIONAL", aplica_a: ["DOCENTE"], area_gestion: "ADMINISTRATIVA", descriptor: "Usa con eficiencia los recursos y registros a su cargo.", peso: 1 },
  { id: 4, nombre: "Liderazgo", tipo: "COMPORTAMENTAL", aplica_a: ["DOCENTE", "COORDINADOR", "RECTOR"], area_gestion: null, descriptor: "Motiva y orienta a la comunidad hacia metas comunes.", peso: 1 },
  { id: 5, nombre: "Gestión directiva", tipo: "FUNCIONAL", aplica_a: ["RECTOR"], area_gestion: null, descriptor: "Direcciona el establecimiento y su plan institucional.", peso: 2 },
  // La ficha de Juan Ramírez (D.2.FIC.2 y 3) usa «Trabajo en equipo» y «Comunicación» con un docente: se amplía la
  // primera y se agrega la segunda para que compromisos y evidencias salgan del protocolo congelado (fase 3).
  { id: 6, nombre: "Trabajo en equipo", tipo: "COMPORTAMENTAL", aplica_a: ["DOCENTE", "DOCENTE_ORIENTADOR"], area_gestion: null, descriptor: "Colabora con docentes, familias y profesionales de apoyo.", peso: 1 },
  { id: 7, nombre: "Comunicación", tipo: "COMPORTAMENTAL", aplica_a: ["DOCENTE", "COORDINADOR"], area_gestion: null, descriptor: "Se comunica con claridad y respeto con estudiantes, familias y colegas.", peso: 1 },
]

export const protocolosDb: ProtocoloDetalleRow[] = [
  {
    id: 2,
    nombre: "Protocolo CNSC",
    version: "1",
    acto_adopcion: "Resolución CNSC 2026-0412",
    vigente_desde: "2026-01-01",
    usado_en_ciclos: 1,
    estado: "ACTIVO",
    puede_editar: "N",
    competencias: COMPETENCIAS_CNSC,
  },
  {
    id: 1,
    nombre: "Protocolo CNSC",
    version: "0",
    acto_adopcion: "Circular 2024-15",
    vigente_desde: "2024-01-01",
    usado_en_ciclos: 2,
    estado: "INACTIVO",
    puede_editar: "N",
    competencias: COMPETENCIAS_CNSC.slice(0, 4).map((c) => ({ ...c, id: c.id + 100 })),
  },
]

/** Cronogramas por año y calendario (D.5.CRO.1): el de 2026 · A en borrador de su versión 2. */
export const cronogramasDb: CronogramaRow[] = [
  {
    id: 4,
    anio: 2026,
    calendario: "A",
    version: 2,
    estado: "BORRADOR",
    protocolo: { id: 2, nombre: "Protocolo CNSC", version: "1" },
    etapas: [
      { id: 10, tipo: "PLANEACION", nombre: null, inicio: "2026-02-03", fin: "2026-02-28", peso: null },
      { id: 11, tipo: "SEGUIMIENTO", nombre: "Seguimiento I", inicio: "2026-06-01", fin: "2026-06-30", peso: null },
      { id: 12, tipo: "SEGUIMIENTO", nombre: "Seguimiento II", inicio: "2026-09-01", fin: "2026-09-30", peso: null },
      { id: 13, tipo: "VALORACION_INTERMEDIA", nombre: "Valoración I", inicio: "2026-10-01", fin: "2026-10-15", peso: 40 },
      { id: 14, tipo: "VALORACION_FINAL", nombre: null, inicio: "2026-11-10", fin: "2026-11-30", peso: 60 },
      { id: 15, tipo: "NOTIFICACION_RECURSOS", nombre: null, inicio: "2026-11-25", fin: "2026-12-18", peso: null },
    ],
    // La versión 1 se publicó el 15/01/2026; es la que quedó congelada en los ciclos 2026 · A.
    publicado_el: "2026-01-15",
  },
  {
    // Calendario B 2026 publicado y ya en su fecha de apertura (03/08/2026): con él se puede probar «Abrir ciclo»
    // (D.1.CIC.3) y «Abrir ciclo de rectores» (D.1.REC.5), porque los de 2026 · A ya existen.
    id: 5,
    anio: 2026,
    calendario: "B",
    version: 1,
    estado: "PUBLICADO",
    protocolo: { id: 2, nombre: "Protocolo CNSC", version: "1" },
    etapas: [
      { id: 20, tipo: "PLANEACION", nombre: null, inicio: "2026-08-03", fin: "2026-08-28", peso: null },
      { id: 21, tipo: "SEGUIMIENTO", nombre: "Seguimiento I", inicio: "2026-11-02", fin: "2026-11-27", peso: null },
      { id: 22, tipo: "SEGUIMIENTO", nombre: "Seguimiento II", inicio: "2027-02-01", fin: "2027-02-26", peso: null },
      { id: 23, tipo: "VALORACION_FINAL", nombre: null, inicio: "2027-05-03", fin: "2027-05-21", peso: 100 },
      { id: 24, tipo: "NOTIFICACION_RECURSOS", nombre: null, inicio: "2027-05-17", fin: "2027-06-11", peso: null },
    ],
    publicado_el: "2026-07-15",
  },
]

/** Parámetros de la instalación (D.5.PAR.1). */
export const parametrosDb: ParametrosRow = {
  dias_resolver_recursos: 15,
  dias_decidir_impedimento: 5,
  dias_decidir_recusacion: 10,
  plazo_interponer_recursos: 10,
  dias_abrir_notificacion_electronica: 5,
  dias_fijacion_edicto: 10,
  dias_recordatorio_recurso: 10,
  grupo_minimo_resultados: 5,
}

/** Copia inicial para reiniciar entre pruebas. */
const inicial = structuredClone({ protocolosDb, cronogramasDb, parametrosDb })
export function reiniciarConfiguracionDesempeno() {
  protocolosDb.splice(0, protocolosDb.length, ...structuredClone(inicial.protocolosDb))
  cronogramasDb.splice(0, cronogramasDb.length, ...structuredClone(inicial.cronogramasDb))
  Object.assign(parametrosDb, structuredClone(inicial.parametrosDb))
}

let siguienteId = 1000
export const nuevoId = () => siguienteId++
