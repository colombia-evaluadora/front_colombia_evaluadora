/**
 * Ciclos de Evaluación del Desempeño en memoria (D.1): establecimientos de la instalación, usuarios territoriales,
 * ciclos de los establecimientos y el ciclo de rectores, con las cifras de las pantallas del prototipo (04/12/2026).
 * Las cantidades de cada ciclo (participantes, valoradas…) no se guardan: el handler las cuenta en las evaluaciones
 * (`evaluaciones.ts`), que son la entidad central. Recargar la página lo reinicia.
 */
import type { EstadoCiclo, TipoEtapa } from "@/features/evaluacion-desempeno/api/types"

export interface RectorMock {
  /** Usuario con que entra al sistema (evaluador de su establecimiento). */
  usuarioId: number
  funcionarioId: number
  nombre: string
  documento: string
  /** «15 rectores elegibles de 17» (D.1.REC.5): dos no cumplen para el ciclo de rectores. */
  elegible: boolean
}

export interface EstablecimientoMock {
  id: number
  nombre: string
  oficial: boolean
  rector: RectorMock
}

const rector = (id: number, nombre: string, documento: string, elegible = true): RectorMock => ({
  usuarioId: 100 + id,
  funcionarioId: 900 + id,
  nombre,
  documento,
  elegible,
})

/** 17 establecimientos oficiales y uno privado (que no entra al ciclo de rectores). */
export const ESTABLECIMIENTOS: EstablecimientoMock[] = [
  { id: 12, nombre: "IE Central", oficial: true, rector: rector(12, "Martha López", "43512876") },
  { id: 13, nombre: "IE Los Pinos", oficial: true, rector: rector(13, "Ricardo Vega", "79120455") },
  { id: 14, nombre: "IE San José", oficial: true, rector: rector(14, "Ana Torres", "52340119") },
  { id: 15, nombre: "IE Norte", oficial: true, rector: rector(15, "Hugo Prieto", "80456723") },
  { id: 16, nombre: "IE La Esperanza", oficial: true, rector: rector(16, "Gloria Pardo", "41887230") },
  { id: 17, nombre: "IE El Carmen", oficial: true, rector: rector(17, "Fernando Ríos", "79338104") },
  { id: 18, nombre: "IE Santa Rosa", oficial: true, rector: rector(18, "Liliana Cárdenas", "52611907") },
  { id: 19, nombre: "IE Villa del Sol", oficial: true, rector: rector(19, "Óscar Molina", "80112398") },
  { id: 20, nombre: "IE San Rafael", oficial: true, rector: rector(20, "Patricia Suárez", "39774512") },
  { id: 21, nombre: "IE Simón Bolívar", oficial: true, rector: rector(21, "Germán Ortiz", "19456320") },
  { id: 22, nombre: "IE Policarpa Salavarrieta", oficial: true, rector: rector(22, "Claudia Herrera", "51998743") },
  { id: 23, nombre: "IE La Paz", oficial: true, rector: rector(23, "Mauricio Rincón", "79901236") },
  { id: 24, nombre: "IE El Rosario", oficial: true, rector: rector(24, "Adriana Castro", "52007614") },
  { id: 25, nombre: "IE Antonio Nariño", oficial: true, rector: rector(25, "Julián Moreno", "80223571") },
  { id: 26, nombre: "IE Camilo Torres", oficial: true, rector: rector(26, "Natalia Vargas", "53110298") },
  { id: 27, nombre: "IE Francisco de Paula Santander", oficial: true, rector: rector(27, "Esteban Quiroga", "1018445210", false) },
  { id: 28, nombre: "IE Nueva Granada", oficial: true, rector: rector(28, "Beatriz Salcedo", "1032778104", false) },
  { id: 40, nombre: "Colegio Los Andes", oficial: false, rector: rector(40, "Mario Gaitán", "79554001") },
]

export const establecimiento = (id: number | null) => ESTABLECIMIENTOS.find((e) => e.id === id)

export interface UsuarioTerritorialMock {
  id: number
  nombre: string
  rol: "Supervisor territorial" | "Administrador territorial"
}

/** Usuarios con rol territorial: los únicos que pueden ser evaluador de rectores o superior jerárquico. */
export const USUARIOS_TERRITORIALES: UsuarioTerritorialMock[] = [
  { id: 88, nombre: "Jorge Salazar", rol: "Supervisor territorial" },
  { id: 89, nombre: "Pilar Quintero", rol: "Supervisor territorial" },
  { id: 90, nombre: "Elena Aguirre", rol: "Administrador territorial" },
  { id: 91, nombre: "Raúl Méndez", rol: "Administrador territorial" },
]

export interface EtapaCongelada {
  id: number
  tipo: TipoEtapa
  /** Nombre con que la muestra el avance del ciclo (el de la versión congelada del cronograma). */
  nombre: string
  inicio: string
  fin: string
}

export interface CicloMock {
  id: number
  tipo: "ESTABLECIMIENTO" | "RECTORES"
  /** null en el ciclo de rectores (es de la instalación). */
  establecimientoId: number | null
  anio: number
  calendario: string
  estado: EstadoCiclo
  /** Cronograma y protocolo congelados al abrir (Regla 6). */
  cronograma: { version: number; publicadoEl: string; etapas: EtapaCongelada[] }
  protocolo: { id: number; nombre: string; version: string }
  abiertoEl: string
  cerradoEl: string | null
  /**
   * Pendientes de las etapas de seguimiento por id de etapa. Mientras no haya seguimientos en los datos (fase 3), el
   * avance los toma de aquí; las demás etapas se cuentan en las evaluaciones.
   */
  pendientesSeguimiento: Record<number, number>
  /** Apoyos designados para todo el ciclo: también se suman a los participantes que se agreguen después. */
  apoyosCiclo: { id: number; nombre: string; cargo: string }[]
  historial: { fecha: string; accion: "APERTURA" | "CIERRE" | "REAPERTURA"; motivo: string | null; por: string }[]
}

/** Etapas del cronograma de un año con las fechas de D.1.CIC.5 (versión congelada en el ciclo). */
export function etapasDelAnio(anio: number, base = 0): EtapaCongelada[] {
  const f = (md: string) => `${anio}-${md}`
  return [
    { id: base + 1, tipo: "PLANEACION", nombre: "Planeación", inicio: f("02-03"), fin: f("02-28") },
    { id: base + 2, tipo: "SEGUIMIENTO", nombre: "Seguimiento I", inicio: f("06-01"), fin: f("06-30") },
    { id: base + 3, tipo: "SEGUIMIENTO", nombre: "Seguimiento II", inicio: f("09-01"), fin: f("09-30") },
    { id: base + 4, tipo: "VALORACION_INTERMEDIA", nombre: "Valoración intermedia", inicio: f("10-01"), fin: f("10-15") },
    { id: base + 5, tipo: "VALORACION_FINAL", nombre: "Valoración final", inicio: f("11-10"), fin: f("11-30") },
    { id: base + 6, tipo: "NOTIFICACION_RECURSOS", nombre: "Notificación y recursos", inicio: f("11-25"), fin: f("12-18") },
  ]
}

const PROTOCOLO_V1 = { id: 2, nombre: "Protocolo CNSC", version: "1" }
const PROTOCOLO_V0 = { id: 1, nombre: "Protocolo CNSC", version: "0" }

function ciclo(id: number, establecimientoId: number | null, anio: number, estado: EstadoCiclo, extra: Partial<CicloMock> = {}): CicloMock {
  const cerrado = estado === "CERRADO"
  return {
    id,
    tipo: establecimientoId == null ? "RECTORES" : "ESTABLECIMIENTO",
    establecimientoId,
    anio,
    calendario: "A",
    estado,
    cronograma: { version: anio === 2026 ? 1 : 2, publicadoEl: `${anio}-01-15`, etapas: etapasDelAnio(anio, id * 10) },
    protocolo: anio === 2026 ? PROTOCOLO_V1 : PROTOCOLO_V0,
    abiertoEl: `${anio}-02-03`,
    cerradoEl: cerrado ? `${anio + 1}-01-20` : null,
    pendientesSeguimiento: {},
    apoyosCiclo: [],
    historial: [
      { fecha: `${anio}-02-03`, accion: "APERTURA", motivo: null, por: "Administrador del establecimiento" },
      ...(cerrado ? [{ fecha: `${anio + 1}-01-20`, accion: "CIERRE" as const, motivo: null, por: "Administrador del establecimiento" }] : []),
    ],
    ...extra,
  }
}

/** Id del ciclo 2026 de IE Central (el de las pantallas D.1.CIC.5 y D.1.PAR.*). */
export const CICLO_IE_CENTRAL_2026 = 1
/** Id del ciclo de rectores 2026 (D.1.REC.1). */
export const CICLO_RECTORES_2026 = 50

/**
 * Los 15 ciclos de los establecimientos de D.1.REC.2 (IE Central, IE Los Pinos, IE San José, IE Norte e IE La
 * Esperanza, de 2024 a 2026) y el ciclo de rectores 2026. IE Central tiene los tres de D.1.CIC.1.
 */
export const ciclosDb: CicloMock[] = [
  // Seguimiento II del ciclo 2026 de IE Central: 3 pendientes (D.1.CIC.5).
  ciclo(CICLO_IE_CENTRAL_2026, 12, 2026, "ABIERTO", { pendientesSeguimiento: { 13: 3 } }),
  ciclo(2, 12, 2025, "CERRADO"),
  ciclo(3, 12, 2024, "CERRADO"),
  ciclo(4, 13, 2026, "ABIERTO", { pendientesSeguimiento: { 43: 2 } }),
  ciclo(5, 13, 2025, "CERRADO"),
  ciclo(6, 13, 2024, "CERRADO"),
  ciclo(7, 14, 2026, "ABIERTO", { pendientesSeguimiento: { 73: 1 } }),
  ciclo(8, 14, 2025, "CERRADO"),
  ciclo(9, 14, 2024, "CERRADO"),
  ciclo(10, 15, 2026, "ABIERTO"),
  ciclo(11, 15, 2025, "CERRADO"),
  ciclo(12, 15, 2024, "CERRADO"),
  ciclo(13, 16, 2026, "ABIERTO"),
  ciclo(14, 16, 2025, "CERRADO"),
  ciclo(15, 16, 2024, "CERRADO"),
  ciclo(CICLO_RECTORES_2026, null, 2026, "ABIERTO", {
    historial: [{ fecha: "2026-02-10", accion: "APERTURA", motivo: null, por: "Elena Aguirre" }],
    abiertoEl: "2026-02-10",
  }),
]

export interface DesignacionSuperiorMock {
  id: number
  aplicaA: "CICLO_RECTORES" | "ESTABLECIMIENTOS"
  cicloId: number | null
  establecimientos: number[]
  usuarioId: number
  acto: string | null
  fecha: string
}

/**
 * Superiores jerárquicos (Regla 10, son designaciones). Raúl Méndez resuelve las apelaciones de los ciclos de los
 * establecimientos (la de Rosa Beltrán en D.3.REC.1); el ciclo de rectores 2026 aún no tiene (D.1.REC.7 lo asigna).
 */
export const superioresDb: DesignacionSuperiorMock[] = [
  {
    id: 1,
    aplicaA: "ESTABLECIMIENTOS",
    cicloId: null,
    establecimientos: ESTABLECIMIENTOS.filter((e) => e.oficial).map((e) => e.id),
    usuarioId: 91,
    acto: "Resolución 0118 de 2026",
    fecha: "2026-02-05",
  },
]

const inicial = structuredClone({ ciclosDb, superioresDb })
export function reiniciarCiclos() {
  ciclosDb.splice(0, ciclosDb.length, ...structuredClone(inicial.ciclosDb))
  superioresDb.splice(0, superioresDb.length, ...structuredClone(inicial.superioresDb))
}

let siguienteId = 100
export const nuevoIdCiclo = () => siguienteId++
