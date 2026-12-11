/**
 * Evaluaciones de Evaluación del Desempeño en memoria: la ENTIDAD CENTRAL del módulo. Un participante de un ciclo ES
 * una evaluación (D.1.PAR.1); el listado de Evaluaciones (D.2), la ficha, Mi evaluación (D.6), los recursos y las
 * solicitudes (D.3) y el consolidado (D.4) salen de este mismo arreglo. Las cantidades de los ciclos (D.1.CIC.1,
 * D.1.REC.2) se cuentan aquí, así que siempre cuadran entre pantallas. Recargar la página lo reinicia.
 *
 * ## Personas del prototipo (IE Central, ciclo 2026 · A, id de ciclo 1; evaluadora: Martha López, rectora)
 *
 * | Evaluación | Persona | Documento | Tipo de evaluado | Estado | Notas |
 * |---|---|---|---|---|---|
 * | 501 | Juan Ramírez | CC 79.445.120 | Docente | En seguimiento | 10,0 meses. Apoyo: Carmen Medina (solo esta evaluación). Es el «Docente evaluado» de «Ver como» (Mi evaluación) y el de la ficha D.2.FIC.1. |
 * | 502 | Carmen Medina | CC 52.118.904 | Coordinador | Valorada | 10,0 meses. Es el «Coordinador · apoyo del evaluador» de «Ver como». |
 * | 503 | Luisa Duarte | CC 41.330.762 | Docente | En recurso | 7,5 meses. Reposición presentada el 03/12/2026 (D.3.REC.1). D.1.PAR.1 la muestra Notificada; D.2.LIS.1 y D.3.REC.1, En recurso. |
 * | 504 | Marcela Torres | CC 52.733.618 | Docente orientador | En seguimiento | 9,0 meses. Apoyo: Luis Herrera. (El prototipo le repite el documento de Carmen Medina.) |
 * | 505 | Pedro Gómez | CC 80.221.447 | Docente | Excluida del ciclo | En período de prueba, 5,0 meses, no elegible. Excluido el 20/02/2026. |
 * | 506 | Sandra Pineda | CC 63.410.228 | Docente | En seguimiento | Agregada a mano con el motivo de D.1.PAR.3 (9,9 meses). Con solicitud sobre el evaluador: recusación del 05/11/2026 contra Martha López (D.3.SOL.1). |
 * | 507 | Andrés Lozano | CC 79.881.302 | Coordinador | En seguimiento | Candidato a apoyo en D.1.PAR.5. |
 * | 508 | Luis Herrera | CC 91.245.670 | Coordinador | Valorada | Apoyo de Marcela Torres. |
 * | 509–538 | 30 docentes generados | | Docente o Coordinador | 8 en seguimiento, 4 valoradas, 6 notificadas, 11 en firme, 1 excluida | |
 *
 * Totales del ciclo 2026 de IE Central: 38 participantes, 24 valoradas (o más adelante), 18 notificadas (o más
 * adelante), 11 en firme y 2 excluidas: las cifras de D.1.CIC.1. Por estado: 12 en seguimiento, 6 valoradas,
 * 6 notificadas, 1 en recurso, 11 en firme y 2 excluidas (D.1.CIC.5 dibuja 6, 6, 7, 1, 11 y 2, que no suman 38).
 * Funcionarios de IE Central que el sistema no propuso (para Agregar participante): Diana Rojas, Felipe Castaño y
 * Camila Ortega.
 *
 * ## Otros ciclos
 *
 * - IE Central 2025 (ciclo 2, cerrado): las mismas personas salvo Sandra Pineda y Pedro Gómez, 36 en firme.
 *   IE Central 2024 (ciclo 3, cerrado): 35, una excluida. Sirven para «Evaluaciones anteriores» de Mi evaluación.
 * - IE Los Pinos 2026 (ciclo 4): 29; entre ellas Rosa Beltrán, En recurso (apelación del 20/11/2026, D.3.REC.1).
 * - IE San José 2025 (ciclo 8, cerrado): 31, con 3 sin terminar y 28 en firme (D.1.REC.4).
 * - IE Norte, IE La Esperanza y los demás años: docentes generados, con las cifras de D.1.REC.2 donde las hay.
 * - Ciclo de rectores 2026 (ciclo 50): 15 rectores elegibles (de 17 oficiales). Martha López (IE Central) y Ricardo
 *   Vega (IE Los Pinos) con Jorge Salazar; Ana Torres (IE San José) y Hugo Prieto (IE Norte, excluido) con Pilar
 *   Quintero (D.1.REC.1). Jorge Salazar es el «Evaluador de rectores» de «Ver como».
 *
 * ## Ficha (fase 3)
 *
 * Compromisos, evidencias, seguimientos, plan del ciclo anterior y anulación viven en `ficha.ts` (tipos y datos), que
 * los completa con `completarEvaluaciones`. Se cargan con el handler de Evaluaciones.
 * Valoraciones, valoración preliminar, notificaciones, autorización electrónica, protocolo firmado y plan de desarrollo
 * (fase 3b) viven en `valoracion.ts`, cargado por el handler `evaluacion-desempeno-valoracion.ts`.
 * Recursos, solicitudes sobre el evaluador, la solicitud de la evaluación y las versiones de la valoración (fases 4 y
 * 5) viven en `recursos.ts`, cargado por los handlers `evaluacion-desempeno-mi-evaluacion.ts` y
 * `evaluacion-desempeno-recursos.ts`.
 *
 * ## Cómo extenderlo (fases 3 a 5)
 *
 * Agregue campos OPCIONALES a `EvaluacionMock` (p. ej. `compromisos?`, `evidencias?`, `seguimientos?`,
 * `valoraciones?`, `notificacion?`, `plan?`, `recursos?`, `solicitudes?`) y llénelos en un archivo propio que importe
 * `evaluacionesDb` y los busque por id (`EVALUACION.JUAN_RAMIREZ`…), o con `completarEvaluaciones(fn)` al cargar. Así
 * este archivo no crece con cada fase y `reiniciarEvaluaciones()` sigue restaurando todo (copia profunda del estado
 * inicial, tomada después de que cada fase complete sus datos; vuelva a llamar `fijarEstadoInicialEvaluaciones()`
 * si completa datos después de importar este módulo).
 */
import type { AlcanceApoyo, EstadoEvaluacion, PeriodoServicio, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { calcularParticipante } from "@/features/evaluacion-desempeno/lib/participantes"
import {
  CICLO_IE_CENTRAL_2026,
  CICLO_RECTORES_2026,
  ciclosDb,
  ESTABLECIMIENTOS,
  establecimiento,
  type CicloMock,
} from "@/mocks/db/evaluacion-desempeno/ciclos"
import type {
  AnulacionMock,
  CompromisoMock,
  EvidenciaMock,
  PlanAnteriorMock,
  SeguimientoMock,
} from "@/mocks/db/evaluacion-desempeno/ficha"
import type {
  AutorizacionElectronicaMock,
  NotificacionMock,
  PlanMock,
  PreliminarMock,
  ValoracionMock,
} from "@/mocks/db/evaluacion-desempeno/valoracion"
import type { RecursoMock, SolicitudEvaluacionMock, SolicitudMock, VersionValoracionMock } from "@/mocks/db/evaluacion-desempeno/recursos"

export interface FuncionarioMock {
  id: number
  establecimientoId: number
  nombre: string
  tipoDocumento: string
  /** Sin puntos: la pantalla lo formatea («CC 79.445.120»). */
  documento: string
  cargo: string
  /** Tipo de evaluado que le corresponde por su cargo. */
  tipo: TipoEvaluado
  /** Estatuto docente = Decreto 1278 de 2002: el sistema lo propone como participante al abrir el ciclo. */
  estatuto1278: boolean
}

export interface PersonaRef {
  id: number
  nombre: string
  cargo: string
}

export interface ApoyoMock extends PersonaRef {
  alcance: AlcanceApoyo
  desde: string
}

export interface EventoEvaluacion {
  fecha: string
  tipo: "INCLUSION" | "EXCLUSION" | "REINCORPORACION"
  /** Código de `ED_MOTIVO_EXCLUSION` en la exclusión; texto libre en la inclusión y la reincorporación. */
  motivo: string
  /** Nombres de los archivos de soporte (el back guarda ids del file-service). */
  soportes: string[]
  por: string
}

export interface EvaluacionMock {
  id: number
  cicloId: number
  establecimientoId: number
  funcionario: Omit<FuncionarioMock, "establecimientoId" | "tipo" | "estatuto1278">
  tipoEvaluado: TipoEvaluado
  /** Código de `ED_CONDICION_VINCULACION`. */
  condicionVinculacion: string
  periodos: PeriodoServicio[]
  mesesAcumulados: number
  elegible: boolean
  estado: EstadoEvaluacion
  /** El rector por cargo (Regla 10) o, en el ciclo de rectores, el evaluador de rectores (null sin asignar). */
  evaluador: PersonaRef | null
  apoyos: ApoyoMock[]
  /** Marca «Con solicitud sobre el evaluador» (impedimento o recusación sin decidir). */
  conSolicitud: boolean
  /** Propuesta por el sistema al abrir el ciclo, o agregada a mano (D.1.PAR.3). */
  origen: "PROPUESTA" | "MANUAL"
  /** Exclusión vigente (estado Excluida del ciclo). */
  exclusion: { fecha: string; motivo: string; soportes: string[] } | null
  historial: EventoEvaluacion[]
  fechas: { creada: string; valorada: string | null; notificada: string | null; enFirme: string | null }
  // --- Ficha (fase 3, `ficha.ts`): se llenan al cargar ese archivo y, en las evaluaciones nuevas, al primer uso. ---
  compromisos?: CompromisoMock[]
  evidencias?: EvidenciaMock[]
  seguimientos?: SeguimientoMock[]
  /** Plan de desarrollo del ciclo anterior de quien venía de un No satisfactorio (D.2.FIC.1a). */
  planAnterior?: PlanAnteriorMock | null
  /** Anulación (D.2.LIS.4 y 6): la evaluación se conserva y deja de mostrarse como resultado. */
  anulacion?: AnulacionMock | null
  // --- Parte 3b (`valoracion.ts`): valoraciones, preliminar, notificación y plan de desarrollo. ---
  valoraciones?: ValoracionMock[]
  /** Valoración preliminar del apoyo (no aplica a rectores). */
  preliminar?: PreliminarMock | null
  /** Notificaciones registradas, la última es la vigente. */
  notificaciones?: NotificacionMock[]
  /** La da el evaluado en Mi evaluación (D.6.MIE.1, fase 4). */
  autorizacionElectronica?: AutorizacionElectronicaMock
  /** Nombre del PDF del protocolo firmado (D.2.FIC.7). */
  protocoloFirmado?: string | null
  plan?: PlanMock
  // --- Fase 4 (`recursos.ts`): recursos y solicitudes sobre el evaluador; la fase 5 los resuelve y los decide. ---
  /** Recursos presentados (reposición y apelación), también los resueltos. Presentar uno pasa la evaluación a En recurso. */
  recursos?: RecursoMock[]
  /** Impedimentos y recusaciones; una presentada pone `conSolicitud` en true. */
  solicitudes?: SolicitudMock[]
  /** El evaluado pidió la evaluación tras vencer la etapa de valoración sin hacerse (D.6.MIE.5). */
  solicitudEvaluacion?: SolicitudEvaluacionMock | null
  /** Fase 5: versiones de la valoración (D.3.REC.5); la última es la Vigente y es la que queda en `valoraciones`. */
  versionesValoracion?: VersionValoracionMock[]
}

/** Ids de las evaluaciones con nombre del prototipo, para que las fases siguientes las encuentren. */
export const EVALUACION = {
  JUAN_RAMIREZ: 501,
  CARMEN_MEDINA: 502,
  LUISA_DUARTE: 503,
  MARCELA_TORRES: 504,
  PEDRO_GOMEZ: 505,
  SANDRA_PINEDA: 506,
  ANDRES_LOZANO: 507,
  LUIS_HERRERA: 508,
} as const

// --- Funcionarios -------------------------------------------------------------------------------------------

const NOMBRES = [
  "Andrea", "Bernardo", "Catalina", "Daniel", "Esperanza", "Fabio", "Gabriela", "Héctor", "Isabel", "Jaime",
  "Karen", "Leonardo", "Mónica", "Nicolás", "Olga", "Pablo", "Rocío", "Samuel", "Tatiana", "Víctor",
  "Yolanda", "Alberto", "Blanca", "Carlos", "Eduardo", "Francy", "Gustavo", "Helena", "Iván", "Lucía",
]
const APELLIDOS = [
  "Acosta", "Bernal", "Díaz", "Escobar", "Fajardo", "Garzón", "Hernández", "Jiménez", "León", "Mejía",
  "Niño", "Ospina", "Peña", "Quintana", "Restrepo", "Tovar", "Uribe", "Valencia", "Zapata", "Castillo",
  "Mora", "Pinzón", "Arango", "Cifuentes", "Galindo", "Ibáñez", "Lozada", "Montoya", "Rueda", "Sarmiento",
]

const CARGO: Record<TipoEvaluado, string> = {
  DOCENTE: "Docente de aula",
  DOCENTE_ORIENTADOR: "Docente orientador",
  COORDINADOR: "Coordinador",
  RECTOR: "Rector",
}

const usados = new Set<string>()
let semilla = 0
function nombreGenerado() {
  for (;;) {
    const n = `${NOMBRES[(semilla * 7) % NOMBRES.length]} ${APELLIDOS[(semilla * 11 + Math.floor(semilla / 30)) % APELLIDOS.length]}`
    semilla++
    if (!usados.has(n)) {
      usados.add(n)
      return n
    }
  }
}

function persona(
  id: number,
  establecimientoId: number,
  nombre: string,
  documento: string,
  tipo: TipoEvaluado,
  estatuto1278 = true,
): FuncionarioMock {
  usados.add(nombre)
  return { id, establecimientoId, nombre, tipoDocumento: "CC", documento, cargo: CARGO[tipo], tipo, estatuto1278 }
}

/** Planta generada de un establecimiento: uno de cada 9 es coordinador y uno es docente orientador. */
function planta(establecimientoId: number, desdeId: number, cantidad: number): FuncionarioMock[] {
  return Array.from({ length: cantidad }, (_, i) => {
    const tipo: TipoEvaluado = i % 9 === 4 ? "COORDINADOR" : i === 7 ? "DOCENTE_ORIENTADOR" : "DOCENTE"
    const documento = String(10_000_000 + ((establecimientoId * 7919 + i * 104_729) % 89_999_999))
    return persona(desdeId + i, establecimientoId, nombreGenerado(), documento, tipo)
  })
}

const IE_CENTRAL = 12

/** Personas con nombre de IE Central (las de las pantallas). */
const CON_NOMBRE = {
  juan: persona(201, IE_CENTRAL, "Juan Ramírez", "79445120", "DOCENTE"),
  carmen: persona(202, IE_CENTRAL, "Carmen Medina", "52118904", "COORDINADOR"),
  luisa: persona(203, IE_CENTRAL, "Luisa Duarte", "41330762", "DOCENTE"),
  marcela: persona(204, IE_CENTRAL, "Marcela Torres", "52733618", "DOCENTE_ORIENTADOR"),
  pedro: persona(205, IE_CENTRAL, "Pedro Gómez", "80221447", "DOCENTE"),
  // Sin Estatuto docente en la ficha: el sistema no la propuso y se agregó a mano (D.1.PAR.3).
  sandra: persona(206, IE_CENTRAL, "Sandra Pineda", "63410228", "DOCENTE", false),
  andres: persona(207, IE_CENTRAL, "Andrés Lozano", "79881302", "COORDINADOR"),
  luis: persona(208, IE_CENTRAL, "Luis Herrera", "91245670", "COORDINADOR"),
}
const ROSA_BELTRAN = persona(401, 13, "Rosa Beltrán", "52990417", "DOCENTE")
// Nombres reservados para que la planta generada no los repita.
for (const n of ["Martha López", "Diana Rojas", "Felipe Castaño", "Camila Ortega"]) usados.add(n)

const PLANTA = {
  12: planta(12, 209, 30),
  13: planta(13, 402, 29),
  14: planta(14, 451, 31),
  15: planta(15, 501, 19),
  16: planta(16, 541, 22),
} satisfies Record<number, FuncionarioMock[]>

/**
 * Funcionarios de los establecimientos. Además de los que participan, IE Central tiene tres que el sistema no propuso
 * (sin Estatuto docente en la ficha), para «Agregar participante».
 */
export const funcionariosDb: FuncionarioMock[] = [
  ...Object.values(CON_NOMBRE),
  ...PLANTA[12],
  persona(301, IE_CENTRAL, "Diana Rojas", "1098765432", "DOCENTE", false),
  persona(302, IE_CENTRAL, "Felipe Castaño", "1020304050", "DOCENTE", false),
  persona(303, IE_CENTRAL, "Camila Ortega", "52987321", "COORDINADOR", false),
  ROSA_BELTRAN,
  ...PLANTA[13],
  ...PLANTA[14],
  ...PLANTA[15],
  ...PLANTA[16],
]

// --- Evaluaciones -------------------------------------------------------------------------------------------

/** Fechas de cada estado según el año del ciclo: lo que ya pasó por Valorada, Notificada o En firme. */
function fechasPara(estado: EstadoEvaluacion, anio: number, k: number): EvaluacionMock["fechas"] {
  const orden: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
  const paso = orden.indexOf(estado)
  const dia = (base: number) => String(base + (k % 5)).padStart(2, "0")
  return {
    creada: `${anio}-02-03`,
    valorada: paso >= 1 ? `${anio}-11-${dia(16)}` : null,
    notificada: paso >= 2 ? `${anio}-11-${dia(24)}` : null,
    enFirme: paso >= 4 ? (anio === 2026 ? `2026-12-0${1 + (k % 3)}` : `${anio}-12-${dia(10)}`) : null,
  }
}

const ANIO_COMPLETO = (anio: number, tipo: TipoEvaluado): PeriodoServicio[] => [{ inicio: `${anio}-02-01`, fin: `${anio}-11-30`, tipo }]

interface Opciones {
  periodos?: PeriodoServicio[]
  condicion?: string
  apoyos?: ApoyoMock[]
  conSolicitud?: boolean
  origen?: "PROPUESTA" | "MANUAL"
  historial?: EventoEvaluacion[]
  exclusion?: EvaluacionMock["exclusion"]
}

function evaluador(c: CicloMock, f: FuncionarioMock): PersonaRef | null {
  if (c.tipo === "RECTORES") return null
  const r = establecimiento(f.establecimientoId)!.rector
  return { id: r.usuarioId, nombre: r.nombre, cargo: "rector" }
}

function crear(id: number, c: CicloMock, f: FuncionarioMock, estado: EstadoEvaluacion, o: Opciones = {}): EvaluacionMock {
  const condicion = o.condicion ?? "PROPIEDAD_CARRERA"
  const periodos = o.periodos ?? ANIO_COMPLETO(c.anio, f.tipo)
  const calculo = calcularParticipante(periodos, condicion)
  const excluida = estado === "EXCLUIDA"
  const exclusion = o.exclusion ?? (excluida ? { fecha: `${c.anio}-02-20`, motivo: "MENOS_TRES_MESES", soportes: ["certificacion-tiempo-servicio.pdf"] } : null)
  const { establecimientoId: _e, tipo: _t, estatuto1278: _s, ...funcionario } = f
  return {
    id,
    cicloId: c.id,
    establecimientoId: f.establecimientoId,
    funcionario,
    tipoEvaluado: calculo.tipoEvaluado ?? f.tipo,
    condicionVinculacion: condicion,
    periodos,
    mesesAcumulados: calculo.mesesAcumulados,
    elegible: calculo.elegible,
    estado,
    evaluador: evaluador(c, f),
    apoyos: o.apoyos ?? [],
    conSolicitud: o.conSolicitud ?? false,
    origen: o.origen ?? "PROPUESTA",
    exclusion,
    historial: [
      ...(o.historial ?? []),
      ...(exclusion && !o.historial?.some((h) => h.tipo === "EXCLUSION")
        ? [
            {
              fecha: exclusion.fecha,
              tipo: "EXCLUSION" as const,
              motivo: exclusion.motivo,
              soportes: exclusion.soportes,
              por: evaluador(c, f)?.nombre ?? "Elena Aguirre",
            },
          ]
        : []),
    ],
    fechas: fechasPara(estado, c.anio, id),
  }
}

type Reparto = Partial<Record<EstadoEvaluacion, number>>
const ORDEN_REPARTO: EstadoEvaluacion[] = ["EN_FIRME", "NOTIFICADA", "EN_RECURSO", "VALORADA", "EN_SEGUIMIENTO", "EXCLUIDA"]

let siguienteId = 501
const nuevoId = () => siguienteId++

/** Reparte los estados entre la planta, en orden. Los excluidos son los que no cumplen tres meses (2,5 meses). */
function repartir(c: CicloMock, gente: FuncionarioMock[], reparto: Reparto): EvaluacionMock[] {
  const estados = ORDEN_REPARTO.flatMap((e) => Array.from({ length: reparto[e] ?? 0 }, () => e))
  if (estados.length !== gente.length) throw new Error(`Reparto del ciclo ${c.id}: ${estados.length} estados para ${gente.length} personas`)
  return gente.map((f, i) =>
    estados[i] === "EXCLUIDA"
      ? crear(nuevoId(), c, f, "EXCLUIDA", { periodos: [{ inicio: `${c.anio}-09-14`, fin: `${c.anio}-11-27`, tipo: f.tipo }] })
      : crear(nuevoId(), c, f, estados[i]),
  )
}

const cicloPorId = (id: number) => ciclosDb.find((c) => c.id === id)!

function evaluacionesIniciales(): EvaluacionMock[] {
  const c1 = cicloPorId(CICLO_IE_CENTRAL_2026)
  const { juan, carmen, luisa, marcela, pedro, sandra, andres, luis } = CON_NOMBRE
  const apoyo = (p: FuncionarioMock): ApoyoMock => ({ id: p.id, nombre: p.nombre, cargo: p.cargo, alcance: "EVALUACION", desde: "2026-02-16" })
  const iec2026: EvaluacionMock[] = [
    crear(nuevoId(), c1, juan, "EN_SEGUIMIENTO", { apoyos: [apoyo(carmen)] }),
    crear(nuevoId(), c1, carmen, "VALORADA"),
    crear(nuevoId(), c1, luisa, "EN_RECURSO", { periodos: [{ inicio: "2026-04-16", fin: "2026-11-29", tipo: "DOCENTE" }] }),
    crear(nuevoId(), c1, marcela, "EN_SEGUIMIENTO", {
      periodos: [{ inicio: "2026-03-02", fin: "2026-11-30", tipo: "DOCENTE_ORIENTADOR" }],
      apoyos: [apoyo(luis)],
    }),
    crear(nuevoId(), c1, pedro, "EXCLUIDA", {
      condicion: "PERIODO_PRUEBA",
      periodos: [{ inicio: "2026-07-01", fin: "2026-11-29", tipo: "DOCENTE" }],
      exclusion: { fecha: "2026-07-20", motivo: "PERIODO_PRUEBA", soportes: ["acta-posesion-periodo-prueba.pdf"] },
    }),
    crear(nuevoId(), c1, sandra, "EN_SEGUIMIENTO", {
      origen: "MANUAL",
      conSolicitud: true,
      periodos: [{ inicio: "2026-02-03", fin: "2026-11-30", tipo: "DOCENTE" }],
      historial: [
        {
          fecha: "2026-02-20",
          tipo: "INCLUSION",
          motivo: "La ficha no registra el Estatuto docente; ejerce como docente de aula desde febrero.",
          soportes: [],
          por: "Martha López",
        },
      ],
    }),
    crear(nuevoId(), c1, andres, "EN_SEGUIMIENTO"),
    crear(nuevoId(), c1, luis, "VALORADA"),
    ...repartir(c1, PLANTA[12], { EN_SEGUIMIENTO: 8, VALORADA: 4, NOTIFICADA: 6, EN_FIRME: 11, EXCLUIDA: 1 }),
  ]

  const conocidos = [juan, carmen, luisa, marcela, andres, luis]
  const lista: EvaluacionMock[] = [...iec2026]
  // IE Central 2025 y 2024: las mismas personas (sin Sandra Pineda ni Pedro Gómez, que llegaron en 2026).
  lista.push(...repartir(cicloPorId(2), [...conocidos, ...PLANTA[12]], { EN_FIRME: 36 }))
  lista.push(...repartir(cicloPorId(3), [...conocidos, ...PLANTA[12].slice(0, 29)], { EN_FIRME: 34, EXCLUIDA: 1 }))
  // IE Los Pinos: Rosa Beltrán con su apelación en 2026 (D.3.REC.1).
  const c4 = cicloPorId(4)
  lista.push(crear(nuevoId(), c4, ROSA_BELTRAN, "EN_RECURSO"))
  lista.push(...repartir(c4, PLANTA[13].slice(0, 28), { EN_FIRME: 9, NOTIFICADA: 5, VALORADA: 5, EN_SEGUIMIENTO: 8, EXCLUIDA: 1 }))
  lista.push(...repartir(cicloPorId(5), [ROSA_BELTRAN, ...PLANTA[13].slice(0, 26)], { EN_FIRME: 26, EXCLUIDA: 1 }))
  lista.push(...repartir(cicloPorId(6), [ROSA_BELTRAN, ...PLANTA[13].slice(0, 25)], { EN_FIRME: 26 }))
  // IE San José: el ciclo 2025 cerrado con 3 sin terminar y 28 en firme (D.1.REC.4).
  lista.push(...repartir(cicloPorId(7), PLANTA[14].slice(0, 30), { EN_SEGUIMIENTO: 10, VALORADA: 6, NOTIFICADA: 4, EN_FIRME: 9, EXCLUIDA: 1 }))
  lista.push(...repartir(cicloPorId(8), PLANTA[14], { EN_FIRME: 28, NOTIFICADA: 2, VALORADA: 1 }))
  lista.push(...repartir(cicloPorId(9), PLANTA[14].slice(0, 29), { EN_FIRME: 29 }))
  // IE Norte e IE La Esperanza.
  lista.push(...repartir(cicloPorId(10), PLANTA[15], { EN_SEGUIMIENTO: 7, VALORADA: 4, NOTIFICADA: 3, EN_FIRME: 5 }))
  lista.push(...repartir(cicloPorId(11), PLANTA[15].slice(0, 18), { EN_FIRME: 17, EXCLUIDA: 1 }))
  lista.push(...repartir(cicloPorId(12), PLANTA[15].slice(0, 17), { EN_FIRME: 17 }))
  lista.push(...repartir(cicloPorId(13), PLANTA[16], { EN_SEGUIMIENTO: 9, VALORADA: 5, NOTIFICADA: 3, EN_FIRME: 4, EXCLUIDA: 1 }))
  lista.push(...repartir(cicloPorId(14), PLANTA[16], { EN_FIRME: 22 }))
  lista.push(...repartir(cicloPorId(15), PLANTA[16].slice(0, 21), { EN_FIRME: 20, EXCLUIDA: 1 }))
  lista.push(...evaluacionesRectores(cicloPorId(CICLO_RECTORES_2026), nuevoId))
  return lista
}

/** Evaluador de rectores de cada establecimiento en el ciclo 2026 (D.1.REC.1): Jorge Salazar o Pilar Quintero. */
const EVALUADOR_RECTORES: Record<number, PersonaRef> = Object.fromEntries(
  ESTABLECIMIENTOS.map((e) => [
    e.id,
    [12, 13, 16, 18, 20, 22, 24, 26].includes(e.id)
      ? { id: 88, nombre: "Jorge Salazar", cargo: "Supervisor territorial" }
      : { id: 89, nombre: "Pilar Quintero", cargo: "Supervisor territorial" },
  ]),
)
const ESTADO_RECTOR: Record<number, EstadoEvaluacion> = { 13: "VALORADA", 15: "EXCLUIDA", 19: "VALORADA" }

/** Funcionario del rector de un establecimiento (para su evaluación en el ciclo de rectores). */
export const funcionarioRector = (establecimientoId: number): FuncionarioMock => {
  const e = establecimiento(establecimientoId)!
  return {
    id: e.rector.funcionarioId,
    establecimientoId,
    nombre: e.rector.nombre,
    tipoDocumento: "CC",
    documento: e.rector.documento,
    cargo: "Rector",
    tipo: "RECTOR",
    estatuto1278: true,
  }
}

/**
 * Evaluaciones de un ciclo de rectores: los rectores elegibles de los establecimientos oficiales. Al abrirlo llegan
 * sin evaluador (`conEvaluador` false); los del ciclo 2026 del prototipo ya lo tienen.
 */
export function evaluacionesRectores(c: CicloMock, id: () => number, conEvaluador = c.id === CICLO_RECTORES_2026): EvaluacionMock[] {
  return ESTABLECIMIENTOS.filter((e) => e.oficial && e.rector.elegible).map((e) => {
    const estado = conEvaluador ? (ESTADO_RECTOR[e.id] ?? "EN_SEGUIMIENTO") : "EN_SEGUIMIENTO"
    const ev = crear(id(), c, funcionarioRector(e.id), estado, {
      exclusion: estado === "EXCLUIDA" ? { fecha: `${c.anio}-03-02`, motivo: "MENOS_TRES_MESES", soportes: ["licencia-no-remunerada.pdf"] } : undefined,
      periodos: estado === "EXCLUIDA" ? [{ inicio: `${c.anio}-01-15`, fin: `${c.anio}-03-31`, tipo: "RECTOR" }] : undefined,
    })
    ev.evaluador = conEvaluador ? EVALUADOR_RECTORES[e.id] : null
    return ev
  })
}

export const evaluacionesDb: EvaluacionMock[] = evaluacionesIniciales()

let inicial = structuredClone(evaluacionesDb)
let siguienteInicial = siguienteId

/** Para las fases que completan datos de las evaluaciones después de cargar este módulo (ver el comentario de arriba). */
export function fijarEstadoInicialEvaluaciones() {
  inicial = structuredClone(evaluacionesDb)
  siguienteInicial = siguienteId
}

/** Aplica una función a cada evaluación (para que otra fase complete sus datos) y fija el estado inicial. */
export function completarEvaluaciones(fn: (e: EvaluacionMock) => void) {
  evaluacionesDb.forEach(fn)
  fijarEstadoInicialEvaluaciones()
}

export function reiniciarEvaluaciones() {
  evaluacionesDb.splice(0, evaluacionesDb.length, ...structuredClone(inicial))
  siguienteId = siguienteInicial
}

export const nuevoIdEvaluacion = () => nuevoId()

export const evaluacionesDeCiclo = (cicloId: number) => evaluacionesDb.filter((e) => e.cicloId === cicloId)
export const buscarEvaluacion = (id: number) => evaluacionesDb.find((e) => e.id === id)
