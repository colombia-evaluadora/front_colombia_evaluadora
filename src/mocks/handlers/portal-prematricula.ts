import { addDays, format } from "date-fns"
import { delay, http, HttpResponse } from "msw"

import { ESTUDIANTE_PROPIO, ESTUDIANTES_SEGUIMIENTO } from "@/mocks/db/portal/seguimiento"
import { usuarioDe } from "@/mocks/handlers/comunicaciones-elecciones"

// Portal del acudiente › Prematrícula (W.5), sso V508-V510 y V636. El mock responde con la forma del back real
// (envoltura { rows } y el JSON camelCase de `datos`). Dos estudiantes: Ana (la reserva de Reservar cupos, sin
// confirmar) y Luis (No renovación del cupo, sin reserva). Recargar resetea todo.

const hoy = () => format(new Date(), "yyyy-MM-dd")
const plazo = () => format(addDays(new Date(), 20), "yyyy-MM-dd")

const DECISIONES = [
  { pk_lista_valor: 9101, valor: "CONTINUA", nombre: "Continúa", accion: null },
  { pk_lista_valor: 9102, valor: "SOLICITA_TRASLADO", nombre: "Solicita traslado", accion: null },
  { pk_lista_valor: 9103, valor: "SE_RETIRA", nombre: "Se retira", accion: null },
]
const MOTIVOS_TRASLADO = [
  { pk_lista_valor: 9201, valor: "CAMBIO_DOMICILIO", nombre: "Cambio de domicilio", accion: null },
  { pk_lista_valor: 9202, valor: "CERCANIA", nombre: "Cercanía al lugar de trabajo", accion: null },
  { pk_lista_valor: 9203, valor: "OFERTA", nombre: "Oferta académica", accion: null },
]
const MOTIVOS_RETIRO = [
  { pk_lista_valor: 9301, valor: "CAMBIO_CIUDAD", nombre: "Cambio de ciudad", accion: null },
  { pk_lista_valor: 9302, valor: "SALUD", nombre: "Situación de salud", accion: null },
  { pk_lista_valor: 9303, valor: "ECONOMICA", nombre: "Situación económica", accion: null },
  {
    pk_lista_valor: 9304,
    valor: "TRASLADO_OTRO_EE",
    nombre: "Traslado a otro establecimiento",
    accion: null,
  },
  {
    pk_lista_valor: 9305,
    valor: "DECISION_DISCIPLINARIA",
    nombre: "Decisión disciplinaria",
    accion: null,
  },
]
const DESTINOS = [
  { pk_establecimiento: 31, nombre: "IE Norte", oficial: true },
  { pk_establecimiento: 32, nombre: "IE San José", oficial: true },
]
const UBICACIONES: Record<
  number,
  { fkTsede: number; sede: string; fkTlvJornada: number; jornada: string }[]
> = {
  31: [
    { fkTsede: 311, sede: "Sede principal", fkTlvJornada: 1, jornada: "Mañana" },
    { fkTsede: 312, sede: "Sede 2", fkTlvJornada: 1, jornada: "Mañana" },
  ],
  32: [{ fkTsede: 321, sede: "Sede principal", fkTlvJornada: 2, jornada: "Tarde" }],
}
/** Documentos de estudiantes con matrícula vigente en cada destino (Regla 31). */
const HERMANOS: Record<number, string[]> = { 31: ["1098000222"], 32: ["1098000333"] }

const ESTUDIANTES = [
  {
    fk_tmatricula: 7001,
    estudiante_nombre: "Ana Sofía Pérez Gómez",
    grado_grupo: "6°A",
    establecimiento_nombre: "IE Central",
    anio: 2026,
    es_propia: false,
  },
  {
    fk_tmatricula: 7002,
    estudiante_nombre: "Luis Felipe Díaz Ruiz",
    grado_grupo: "6°A",
    establecimiento_nombre: "IE Central",
    anio: 2026,
    es_propia: false,
  },
]

type Reserva = Record<string, unknown> & {
  estado: string
  traslado: Record<string, unknown> | null
}

const reservas = new Map<number, Reserva>([
  [
    7001,
    {
      id: 8001,
      establecimiento: { id: 30, nombre: "IE Central" },
      decision: "CONTINUA",
      fkTlvMotivoRetiro: null,
      motivoRetiro: null,
      grado: "Séptimo",
      sede: "IE Central",
      jornada: "Mañana",
      estado: "RESERVADA",
      estadoNombre: "Reservada",
      confirmadaAcudiente: false,
      confirmadaAt: null,
      motivoLiberacion: null,
      motivoLiberacionNombre: null,
      fechaLiberacion: null,
      traslado: null,
    },
  ],
])

function prematricula(matriculaId: number) {
  const e = ESTUDIANTES.find((x) => x.fk_tmatricula === matriculaId)
  if (!e) return null
  const noRenovacion = matriculaId === 7002
  return {
    fkTmatricula: matriculaId,
    estudiante: e.estudiante_nombre,
    fkTestablecimiento: 30,
    gradoActual: "Sexto",
    grupoActual: e.grado_grupo,
    jornadaActual: noRenovacion ? "Tarde" : "Mañana",
    codigoGradoSiguiente: "7",
    gradoSiguiente: "Séptimo",
    noRenovacion,
    plazo: plazo(),
    plazoVencido: false,
    enLinea: true,
    reserva: reservas.get(matriculaId) ?? null,
  }
}

const noEncontrada = () =>
  HttpResponse.json({ message: "No se encontró la matrícula." }, { status: 404 })
const error = (message: string) => HttpResponse.json({ message }, { status: 400 })

async function cuerpo(request: Request): Promise<Record<string, unknown>> {
  return request.headers.get("content-type")?.includes("json")
    ? ((await request.json()) as Record<string, unknown>)
    : Object.fromEntries((await request.formData()).entries())
}

function guardar(matriculaId: number, body: Record<string, unknown>) {
  const decision = DECISIONES.find((d) => d.pk_lista_valor === Number(body.FK_TLV_DECISION))?.valor
  if (!decision) return error("Elija la decisión de la prematrícula")
  if (decision === "CONTINUA" && matriculaId === 7002) {
    return error("El estudiante no tiene renovación del cupo: elija Solicita traslado o Se retira")
  }
  const actual = reservas.get(matriculaId)
  const base: Reserva = {
    id: (actual?.id as number) ?? 8000 + matriculaId,
    establecimiento: { id: 30, nombre: "IE Central" },
    grado: "Séptimo",
    sede: "IE Central",
    jornada: "Mañana",
    estado: "RESERVADA",
    estadoNombre: "Reservada",
    confirmadaAcudiente: true,
    confirmadaAt: new Date().toISOString(),
    motivoLiberacion: null,
    motivoLiberacionNombre: null,
    fechaLiberacion: null,
    fkTlvMotivoRetiro: null,
    motivoRetiro: null,
    decision: "CONTINUA",
    traslado: null,
  }
  if (decision === "SE_RETIRA") {
    const motivo = MOTIVOS_RETIRO.find(
      (m) => m.pk_lista_valor === Number(body.FK_TLV_MOTIVO_RETIRO),
    )
    if (!motivo || ["TRASLADO_OTRO_EE", "DECISION_DISCIPLINARIA"].includes(motivo.valor)) {
      return error("¿Se va a otro colegio? Elija Solicita traslado.")
    }
    reservas.set(matriculaId, {
      ...base,
      decision: "SE_RETIRA",
      fkTlvMotivoRetiro: motivo.pk_lista_valor,
      motivoRetiro: motivo.nombre,
      estado: "LIBERADA",
      estadoNombre: "Liberada",
      motivoLiberacion: "RETIRO_ESTUDIANTE",
      motivoLiberacionNombre: "Retiro del estudiante",
      fechaLiberacion: hoy(),
    })
    return HttpResponse.json({ rows: [{ datos: { id: base.id, estado: "LIBERADA" } }] })
  }
  if (decision === "SOLICITA_TRASLADO") {
    const t = JSON.parse(String(body.TRASLADO ?? "{}")) as Record<string, unknown>
    const destinoId =
      t.FK_TESTABLECIMIENTO_DESTINO == null ? null : Number(t.FK_TESTABLECIMIENTO_DESTINO)
    if (destinoId == null) {
      reservas.set(matriculaId, {
        ...base,
        estado: "LIBERADA",
        estadoNombre: "Liberada",
        motivoLiberacion: "TRASLADO_FUERA_PLATAFORMA",
        motivoLiberacionNombre: "Traslado fuera de la plataforma",
        fechaLiberacion: hoy(),
        traslado: {
          establecimientoDestino: t.NOMBRE_ESTABLECIMIENTO_DESTINO,
          fueraPlataforma: true,
          estado: null,
        },
      })
      return HttpResponse.json({ rows: [{ datos: { id: base.id, estado: "LIBERADA" } }] })
    }
    if (t.TIENE_HERMANO && !HERMANOS[destinoId]?.includes(String(t.DOCUMENTO_HERMANO))) {
      return error(
        "El documento del hermano no corresponde a un estudiante con matrícula vigente en el destino.",
      )
    }
    if (!t.AUTORIZA_DATOS)
      return error(
        "Debe autorizar el tratamiento de datos para enviar el traslado (Ley 1581 de 2012)",
      )
    const ub = UBICACIONES[destinoId]?.find((u) => u.fkTsede === Number(t.FK_TSEDE_PREFERIDA))
    reservas.set(matriculaId, {
      ...base,
      // Con no renovación el estudiante no tiene reserva en el origen: el traslado viaja sin cupo propio.
      estado: matriculaId === 7002 ? "SIN_CONTINUIDAD" : "RESERVADA",
      estadoNombre: matriculaId === 7002 ? "Sin continuidad" : "Reservada",
      traslado: {
        fkTestablecimientoDestino: destinoId,
        establecimientoDestino: DESTINOS.find((d) => d.pk_establecimiento === destinoId)?.nombre,
        fueraPlataforma: false,
        fkTlvMotivoTraslado: t.FK_TLV_MOTIVO_TRASLADO,
        motivoTraslado: MOTIVOS_TRASLADO.find(
          (m) => m.pk_lista_valor === Number(t.FK_TLV_MOTIVO_TRASLADO),
        )?.nombre,
        fkTsedePreferida: ub?.fkTsede ?? null,
        sedePreferida: ub?.sede ?? null,
        fkTlvJornadaPreferida: ub?.fkTlvJornada ?? null,
        jornadaPreferida: ub?.jornada ?? null,
        tieneHermano: t.TIENE_HERMANO === true,
        documentoHermano: t.DOCUMENTO_HERMANO ?? null,
        compartirSoportes: t.COMPARTIR_SOPORTES === true,
        observacion: t.OBSERVACION ?? null,
        estado: "PENDIENTE",
        estadoNombre: "Pendiente",
        solicitadoAt: new Date().toISOString(),
        motivoRechazo: null,
      },
    })
    return HttpResponse.json({ rows: [{ datos: { id: base.id, estado: "RESERVADA" } }] })
  }
  reservas.set(matriculaId, base)
  return HttpResponse.json({ rows: [{ datos: { id: base.id, estado: "RESERVADA" } }] })
}

const PREMATRICULA = "*/api/eval-col/cobertura-academica/prematricula"

export const portalPrematriculaHandlers = [
  // Catálogos de la prematrícula: antes que el genérico de /select/:categoria.
  http.get("*/api/eval-col/select/DECISION_PREMATRICULA", () =>
    HttpResponse.json({ rows: DECISIONES }),
  ),
  http.get("*/api/eval-col/select/MOTIVO_TRASLADO", () =>
    HttpResponse.json({ rows: MOTIVOS_TRASLADO }),
  ),
  http.get("*/api/eval-col/select/TIPO_MOTIVO_RETIRO", () =>
    HttpResponse.json({ rows: MOTIVOS_RETIRO }),
  ),

  http.post("*/api/eval-col/portal/consultas", async ({ request }) => {
    const { FK_TMATRICULA } = (await request.json()) as { FK_TMATRICULA: number }
    return ESTUDIANTES.some((e) => e.fk_tmatricula === FK_TMATRICULA)
      ? HttpResponse.json({ rows: [{ ok: true }] })
      : HttpResponse.json({ message: "La matrícula no existe." }, { status: 404 })
  }),
  http.get("*/api/eval-col/portal/mis-estudiantes", async ({ request }) => {
    await delay(150)
    if (usuarioDe(request)?.roles.includes("CEVAL-ESTUDIANTE")) {
      return HttpResponse.json({ rows: [ESTUDIANTE_PROPIO] })
    }
    return HttpResponse.json({ rows: [...ESTUDIANTES, ...ESTUDIANTES_SEGUIMIENTO] })
  }),

  // Rutas estáticas antes que /:id.
  http.get(`${PREMATRICULA}/:id/destinos`, async () => {
    await delay(150)
    return HttpResponse.json({ rows: [{ datos: DESTINOS }] })
  }),
  http.get(`${PREMATRICULA}/:id/destino-ubicaciones`, async ({ request }) => {
    await delay(150)
    const destino = Number(new URL(request.url).searchParams.get("DESTINO"))
    return HttpResponse.json({ rows: [{ datos: UBICACIONES[destino] ?? [] }] })
  }),
  http.post(`${PREMATRICULA}/:id/verificar-hermano`, async ({ request }) => {
    await delay(250)
    const { DOCUMENTO, FK_TESTABLECIMIENTO_DESTINO } = (await request.json()) as Record<
      string,
      unknown
    >
    const verificado =
      HERMANOS[Number(FK_TESTABLECIMIENTO_DESTINO)]?.includes(String(DOCUMENTO)) ?? false
    return HttpResponse.json({ rows: [{ verificado }] })
  }),
  http.post(`${PREMATRICULA}/:id/cancelar`, async ({ params }) => {
    await delay(300)
    const id = Number(params.id)
    const r = reservas.get(id)
    if (!r || !["RESERVADA", "SIN_CONTINUIDAD"].includes(r.estado)) {
      return error("El estudiante no tiene una prematrícula vigente que cancelar")
    }
    reservas.set(id, {
      ...r,
      estado: "LIBERADA",
      estadoNombre: "Liberada",
      motivoLiberacion: "FAMILIA_DESISTE",
      motivoLiberacionNombre: "La familia desiste",
      fechaLiberacion: hoy(),
      traslado:
        r.traslado?.estado === "PENDIENTE"
          ? { ...r.traslado, estado: "CANCELADO", estadoNombre: "Cancelado" }
          : r.traslado,
    })
    return HttpResponse.json({ rows: [{ datos: { id: r.id, estado: "LIBERADA" } }] })
  }),
  http.get(`${PREMATRICULA}/:id`, async ({ params }) => {
    await delay(200)
    const p = prematricula(Number(params.id))
    return p ? HttpResponse.json({ rows: [{ datos: p }] }) : noEncontrada()
  }),
  ...[PREMATRICULA, "*/api/files/eval-col/cobertura-academica/prematricula"].map((base) =>
    http.post(`${base}/:id`, async ({ params, request }) => {
      await delay(350)
      const id = Number(params.id)
      if (!prematricula(id)) return noEncontrada()
      return guardar(id, await cuerpo(request))
    }),
  ),

  // Cancelar traslado desde el portal: la reserva de la matrícula que lo pidió.
  http.post(
    "*/api/eval-col/cobertura-academica/reservas-cupo/:id/traslado/cancelar",
    async ({ params }) => {
      await delay(300)
      const entrada = [...reservas.entries()].find(([, r]) => r.id === Number(params.id))
      // Otra reserva (las de la pestaña Reservas de cupo): la atiende `reservas-cupo.ts`.
      if (!entrada) return
      if (entrada[1].traslado?.estado !== "PENDIENTE")
        return error("El traslado ya no está pendiente")
      const [matriculaId, r] = entrada
      reservas.set(matriculaId, {
        ...r,
        traslado: { ...r.traslado, estado: "CANCELADO", estadoNombre: "Cancelado" },
      })
      return HttpResponse.json({ rows: [{ datos: { id: r.id } }] })
    },
  ),
]
