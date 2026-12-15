import type {
  EstadoSolicitud,
  SolicitudAprobacion,
  SolicitudEstudiante,
  SolicitudPendienteRow,
} from "@/features/planeador/api/types/aprobacion"

type Cabecera = Omit<SolicitudAprobacion, "solicitudes" | "total" | "porDecidir" | "puedeResolver" | "estado">

const CABECERA_BASE = {
  fkActividad: 1,
  fkGrupo: 1,
  grupo: "6°A",
  grado: "Sexto",
  fkAsignatura: 1,
  asignatura: "Aritmética",
  fkPeriodoEvaluacion: 1,
  periodo: "Período 1",
  periodoCalificable: false,
  solicitante: "Marcela López",
  nivel: "Básica secundaria",
  enfoque: "EVALUATIVO",
  tipoNombre: "",
} as const

const nota = (porcentaje: number, valor: number) => ({ nota: valor, porcentaje, valoracion: null })

function estudiante(pk: number, nombre: string, extra: Partial<SolicitudEstudiante>): SolicitudEstudiante {
  return {
    pkSolicitud: pk,
    pkActividadEstudiante: pk - 9000,
    fkMatricula: pk - 9000,
    estudiante: nombre,
    estado: "PENDIENTE",
    motivo: null,
    motivoResolucion: null,
    aprobador: null,
    fechaResolucion: null,
    anterior: null,
    propuesto: null,
    ...extra,
  }
}

const recuperacion = (original: number, recuperada: number, final: number) => ({
  anterior: { notaOriginal: nota(original * 10, original), notaFinal: nota(original * 10, original) },
  propuesto: {
    notaOriginal: nota(original * 10, original),
    notaRecuperacion: nota(recuperada * 10, recuperada),
    notaFinal: nota(final * 10, final),
  },
})

interface LoteMock {
  cabecera: Cabecera
  fecha: string
  solicitudes: SolicitudEstudiante[]
}

const lotes: LoteMock[] = [
  {
    cabecera: {
      ...CABECERA_BASE,
      pkSolicitud: 9001,
      lote: 9001,
      tipo: "CORRECCION_RESULTADO",
      tipoNombre: "Corrección de resultado",
      actividad: "Taller de fracciones",
      fechaSolicitud: "2027-04-08T10:00:00Z",
      modoCalculo: null,
    },
    fecha: "2027-04-08T10:00:00Z",
    solicitudes: [
      estudiante(9001, "Luis Pérez Rincón", {
        motivo: "Error de digitación: el estudiante entregó la versión completa del taller.",
        anterior: { ...nota(55, 6), resultado: null },
        propuesto: { ...nota(70, 7.3), resultado: null },
      }),
    ],
  },
  {
    cabecera: {
      ...CABECERA_BASE,
      pkSolicitud: 9101,
      lote: 9100,
      tipo: "RECUPERACION_HABILITACION",
      tipoNombre: "Recuperación - Habilitación/Nivelación de nota final",
      actividad: "Habilitación de Aritmética",
      fechaSolicitud: "2027-11-28T09:00:00Z",
      modoCalculo: { calculo: "PONDERADO", aplicacion: "COMPUTAR", notaMaxima: 5, ponderacion: 50 },
    },
    fecha: "2027-11-28T09:00:00Z",
    solicitudes: [
      estudiante(9101, "Luis Pérez Rincón", { estado: "APROBADA", aprobador: "Carlos Mora", ...recuperacion(5.4, 7, 6) }),
      estudiante(9102, "Tomás Díaz Arango", recuperacion(4.8, 7, 5.9)),
      estudiante(9103, "Ana Ruiz Gómez", recuperacion(5, 6.8, 5.9)),
    ],
  },
  {
    cabecera: {
      ...CABECERA_BASE,
      pkSolicitud: 9201,
      lote: 9200,
      tipo: "CORRECCION_RESULTADO",
      tipoNombre: "Corrección de resultado",
      actividad: "El ciclo del agua",
      fechaSolicitud: "2027-05-24T10:00:00Z",
      modoCalculo: null,
    },
    fecha: "2027-05-24T10:00:00Z",
    solicitudes: [
      estudiante(9201, "Luis Mora Díaz", {
        tablaObjeto: "TCUESTIONARIO_RESULTADO",
        primeraIncorporacion: false,
        cuestionario: { intento: 1, esAlternativa: false, versionAlternativa: false, numeroVersion: 1 },
        motivo: "Corrección",
        anterior: nota(86, 8.6),
        propuesto: nota(64, 6.4),
      }),
      estudiante(9202, "Sara Gil Moreno", {
        tablaObjeto: "TCUESTIONARIO_RESULTADO",
        primeraIncorporacion: true,
        cuestionario: { intento: 2, esAlternativa: false, versionAlternativa: false, numeroVersion: 1 },
        motivo: "Primera incorporación del resultado del cuestionario",
        anterior: { nota: null, porcentaje: null, valoracion: null },
        propuesto: nota(85, 8.5),
      }),
    ],
  },
]

function porDecidir(lote: LoteMock): SolicitudEstudiante[] {
  return lote.solicitudes.filter((s) => s.estado === "PENDIENTE")
}

/** `GET /aprobaciones/:ID` -- `null` = no existe (404). */
export function detalleSolicitudPlaneador(pk: number): SolicitudAprobacion | null {
  const lote = lotes.find((l) => l.solicitudes.some((s) => s.pkSolicitud === pk))
  if (!lote) return null
  const abierta = lote.solicitudes.find((s) => s.pkSolicitud === pk)!
  const pendientes = porDecidir(lote)
  return {
    ...lote.cabecera,
    pkSolicitud: pk,
    estado: abierta.estado,
    total: lote.solicitudes.length,
    porDecidir: pendientes.length,
    puedeResolver: abierta.estado === "PENDIENTE",
    solicitudes: lote.solicitudes,
  }
}

/** Filas de `GET /aprobaciones/pendientes` de estos lotes. */
export function pendientesPlaneador(): Partial<SolicitudPendienteRow>[] {
  return lotes.flatMap((l) =>
    porDecidir(l).map((s) => ({
      pk_tsolicitud_aprobacion: s.pkSolicitud,
      tipo: l.cabecera.tipo,
      tipo_nombre: l.cabecera.tipoNombre,
      estado: "PENDIENTE",
      tabla_objeto: s.tablaObjeto ?? "TACTIVIDAD_ESTUDIANTE",
      fk_tgrupo: l.cabecera.fkGrupo,
      grupo: l.cabecera.grupo,
      fk_tasignatura: l.cabecera.fkAsignatura,
      asignatura: l.cabecera.asignatura,
      periodo_evaluacion: l.cabecera.periodo,
      fk_tactividad: l.cabecera.fkActividad,
      actividad: l.cabecera.actividad,
      estudiante: s.estudiante,
      solicitante: l.cabecera.solicitante,
      fecha_solicitud: l.fecha,
      lote: l.cabecera.lote,
      lote_total: l.solicitudes.length,
      lote_por_decidir: porDecidir(l).length,
      puede_resolver: true,
    })),
  )
}

export function esSolicitudPlaneador(pk: number): boolean {
  return lotes.some((l) => l.solicitudes.some((s) => s.pkSolicitud === pk))
}

/** `false` si ya se había decidido. */
export function resolverSolicitudPlaneador(pk: number, aprobar: boolean, motivo?: string): boolean {
  const solicitud = lotes.flatMap((l) => l.solicitudes).find((s) => s.pkSolicitud === pk)
  if (!solicitud || solicitud.estado !== "PENDIENTE") return false
  const estado: EstadoSolicitud = aprobar ? "APROBADA" : "RECHAZADA"
  solicitud.estado = estado
  solicitud.aprobador = "Carlos Mora"
  solicitud.fechaResolucion = new Date().toISOString()
  solicitud.motivoResolucion = aprobar ? null : (motivo ?? null)
  return true
}
