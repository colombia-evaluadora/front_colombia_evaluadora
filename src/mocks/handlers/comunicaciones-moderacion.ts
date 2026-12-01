import { http, HttpResponse, delay } from "msw"

import type {
  ConfiguracionMensajeria,
  ReporteConversacion,
  SuspensionMensajeria,
} from "@/features/comunicaciones/chat/api/use-moderacion"
import { conversaciones, mensajes, permisoMenores, personas } from "@/mocks/db/comunicaciones"
import { usuarioDe } from "@/mocks/handlers/comunicaciones-elecciones"

// Mock de la moderación de comms-service: mismas reglas de rol y de motivo. El alcance por sede del
// coordinador no se simula (el mock no modela sedes de participantes).
const URL = (path: string) => `*/api/eval-col/comunicaciones/${path}`

const primera = conversaciones[0]
export const reportesMock: ReporteConversacion[] = [
  {
    id: 1,
    conversacionId: primera.id,
    conversacion: primera.nombre,
    reportanteId: personas[0].id,
    reportante: personas[0].nombre,
    motivo: "Lenguaje inadecuado en el hilo.",
    estado: "PENDIENTE",
    fecha: "2026-11-02T15:00:00.000Z",
    ultimoMensajeAutor: personas[1]?.nombre ?? personas[0].nombre,
    ultimoMensajeEn: "2026-11-02T14:55:00.000Z",
    noLeido: true,
    oculto: false,
  },
]
export const suspensionesMock: SuspensionMensajeria[] = []
let configuracion: ConfiguracionMensajeria = {
  horaInicio: "06:00",
  horaFin: "18:00",
  incluyeSabado: false,
  permitirMenoresIniciar: false,
}
let siguiente = 100

const roles = (request: Request) => usuarioDe(request)?.roles ?? []
const esRector = (request: Request) => roles(request).includes("CEVAL-RECTOR")
// Reportes: solo el Supervisor de sede (coordinador); el rector ya no los ve (SSO #1027).
const revisa = (request: Request) => roles(request).includes("CEVAL-COORDINADOR")
// 4.7: el rector (Administrador) suspende directo, con sedes; el Supervisor de sede solo desde la
// conversación reportada. Las sedes del mock son fijas: el alcance por sede lo calcula el backend.
const SEDES_MOCK = [
  { id: 1, nombre: "Principal" },
  { id: 2, nombre: "Norte" },
]
const nombreDe = (id: number) => personas.find((p) => p.id === id)?.nombre ?? `Persona ${id}`
const prohibido = () => HttpResponse.json({ message: "No tienes permiso para esta acción." }, { status: 403 })
const ok = () => HttpResponse.json({ rows: [{ ok: true }] })
const motivoInvalido = (motivo?: string) => !motivo?.trim() || motivo.trim().length > 500
const sinMotivo = () => HttpResponse.json({ message: "Indica el motivo." }, { status: 400 })

export const comunicacionesModeracionHandlers = [
  http.post(URL("conversaciones/:id/reportar"), async ({ params, request }) => {
    await delay(100)
    const conv = conversaciones.find((c) => c.id === Number(params.id))
    if (!conv) return HttpResponse.json({ message: "La conversacion no existe." }, { status: 404 })
    const { MOTIVO } = (await request.json()) as { MOTIVO?: string }
    if (motivoInvalido(MOTIVO)) return sinMotivo()
    reportesMock.push({
      id: siguiente++,
      conversacionId: conv.id,
      conversacion: conv.nombre,
      reportanteId: 0,
      reportante: "Usuario actual",
      motivo: (MOTIVO ?? "").trim(),
      estado: "PENDIENTE",
      fecha: new Date().toISOString(),
    })
    return ok()
  }),
  http.get(URL("moderacion/reportes"), ({ request }) =>
    revisa(request) ? HttpResponse.json({ rows: reportesMock }) : prohibido(),
  ),
  http.get(URL("moderacion/reportes/:id/mensajes"), ({ params, request }) => {
    if (!revisa(request)) return prohibido()
    const r = reportesMock.find((x) => x.id === Number(params.id))
    if (!r) return HttpResponse.json({ message: "El reporte no existe." }, { status: 404 })
    // Abrirla la marca vista para el supervisor (M.2.BAN.2a).
    r.noLeido = false
    return HttpResponse.json({ rows: mensajes.filter((m) => m.conversacionId === r.conversacionId) })
  }),
  // "Eliminar de mi bandeja" de la conversación reportada: solo para el supervisor; no resuelve el reporte.
  http.patch(URL("moderacion/reportes/:id/ocultar"), ({ params, request }) => {
    if (!revisa(request)) return prohibido()
    const r = reportesMock.find((x) => x.id === Number(params.id))
    if (!r) return HttpResponse.json({ message: "El reporte no existe." }, { status: 404 })
    r.oculto = true
    return ok()
  }),
  http.patch(URL("moderacion/reportes/:id/revisar"), ({ params, request }) => {
    if (!revisa(request)) return prohibido()
    const r = reportesMock.find((x) => x.id === Number(params.id))
    if (r) r.estado = "REVISADO"
    return ok()
  }),
  http.get(URL("moderacion/suspensiones"), ({ request }) =>
    esRector(request) ? HttpResponse.json({ rows: suspensionesMock }) : prohibido(),
  ),
  http.post(URL("moderacion/suspensiones"), async ({ request }) => {
    if (!esRector(request)) return prohibido()
    const b = (await request.json()) as { FK_USUARIO: number; MOTIVO?: string; SEDES?: number[] }
    if (motivoInvalido(b.MOTIVO)) return sinMotivo()
    if (!b.SEDES?.length) return HttpResponse.json({ message: "Elija al menos una sede." }, { status: 400 })
    const sedes = SEDES_MOCK.filter((x) => b.SEDES?.includes(x.id))
    if (suspensionesMock.some((x) => x.usuarioId === b.FK_USUARIO && sedes.every((y) => x.sedes?.some((z) => z.id === y.id)))) {
      return HttpResponse.json({ message: "Esa persona ya tiene la mensajería suspendida en esas sedes." }, { status: 409 })
    }
    suspensionesMock.push({
      id: siguiente++,
      usuarioId: b.FK_USUARIO,
      usuario: nombreDe(b.FK_USUARIO),
      motivo: (b.MOTIVO ?? "").trim(),
      fecha: new Date().toISOString(),
      venceEn: null,
      sedes,
      todasLasSedes: false,
      suspendidoPor: "Usuario actual",
      origen: "DIRECTA",
      reporteId: null,
      puedeLevantar: true,
    })
    return ok()
  }),
  http.patch(URL("moderacion/suspensiones/:id/levantar"), async ({ params, request }) => {
    const i = suspensionesMock.findIndex((x) => x.id === Number(params.id))
    const susp = suspensionesMock[i]
    if (!susp || !(esRector(request) || (revisa(request) && susp.origen === "REPORTE"))) {
      return HttpResponse.json({ message: "La suspension no existe o ya se levanto." }, { status: 404 })
    }
    const b = (await request.json().catch(() => ({}))) as { MOTIVO?: string }
    if (motivoInvalido(b.MOTIVO)) return sinMotivo()
    suspensionesMock.splice(i, 1)
    return ok()
  }),
  http.get(URL("moderacion/reportes/:id/participantes"), ({ params, request }) => {
    if (!revisa(request)) return prohibido()
    const r = reportesMock.find((x) => x.id === Number(params.id))
    if (!r) return HttpResponse.json({ message: "El reporte no existe." }, { status: 404 })
    const ids = [...new Set(mensajes.filter((m) => m.conversacionId === r.conversacionId).map((m) => m.autor.id))]
    return HttpResponse.json({
      rows: ids.map((id) => ({
        id,
        nombre: nombreDe(id),
        suspendido: suspensionesMock.some((x) => x.usuarioId === id && x.reporteId === r.id),
      })),
    })
  }),
  http.post(URL("moderacion/reportes/:id/suspender"), async ({ params, request }) => {
    if (!revisa(request)) return prohibido()
    const reporteId = Number(params.id)
    const b = (await request.json()) as { USUARIOS?: number[]; MOTIVO?: string }
    if (!b.USUARIOS?.length) return HttpResponse.json({ message: "Marque al menos un participante." }, { status: 400 })
    if (motivoInvalido(b.MOTIVO)) return sinMotivo()
    for (const u of b.USUARIOS) {
      if (suspensionesMock.some((x) => x.usuarioId === u && x.reporteId === reporteId)) continue
      suspensionesMock.push({
        id: siguiente++,
        usuarioId: u,
        usuario: nombreDe(u),
        motivo: (b.MOTIVO ?? "").trim(),
        fecha: new Date().toISOString(),
        venceEn: null,
        sedes: [SEDES_MOCK[0]],
        todasLasSedes: false,
        suspendidoPor: "Usuario actual",
        origen: "REPORTE",
        reporteId,
        puedeLevantar: true,
      })
    }
    return ok()
  }),
  http.post(URL("moderacion/reportes/:id/levantar"), async ({ params, request }) => {
    if (!revisa(request) && !esRector(request)) return prohibido()
    const reporteId = Number(params.id)
    const b = (await request.json()) as { USUARIOS?: number[]; MOTIVO?: string }
    if (!b.USUARIOS?.length) return HttpResponse.json({ message: "Marque al menos un participante." }, { status: 400 })
    if (motivoInvalido(b.MOTIVO)) return sinMotivo()
    for (let i = suspensionesMock.length - 1; i >= 0; i--) {
      const x = suspensionesMock[i]
      if (x.reporteId === reporteId && b.USUARIOS.includes(x.usuarioId)) suspensionesMock.splice(i, 1)
    }
    return ok()
  }),
  http.get(URL("moderacion/personas/:id/sedes"), ({ request }) =>
    esRector(request) ? HttpResponse.json({ rows: SEDES_MOCK }) : prohibido(),
  ),
  // El usuario del mock nunca está suspendido (no se modela quién es "yo" en la mensajería).
  http.get(URL("moderacion/mi-suspension"), () =>
    HttpResponse.json({ rows: [{ vigente: false, todasLasSedes: false, sedes: [], bloqueadoEnConversacion: null }] }),
  ),
  http.get(URL("moderacion/configuracion"), ({ request }) =>
    esRector(request) ? HttpResponse.json({ rows: [configuracion] }) : prohibido(),
  ),
  http.put(URL("moderacion/configuracion"), async ({ request }) => {
    if (!esRector(request)) return prohibido()
    const b = (await request.json()) as {
      HORA_INICIO: string
      HORA_FIN: string
      INCLUYE_SABADO: string
      PERMITIR_MENORES_INICIAR?: "S" | "N" | null
    }
    // SSO #1006: horario vacío (ambas horas "") = sin horario; una sola hora no.
    const sinHorario = !b.HORA_INICIO && !b.HORA_FIN
    if (!sinHorario && (!b.HORA_INICIO || !b.HORA_FIN)) {
      return HttpResponse.json({ message: "Indique la hora de inicio y la de fin, o deje ambas vacías." }, { status: 400 })
    }
    if (!sinHorario && b.HORA_INICIO >= b.HORA_FIN) {
      return HttpResponse.json({ message: "La hora de inicio debe ser anterior a la de fin." }, { status: 400 })
    }
    // null conserva el valor actual.
    if (b.PERMITIR_MENORES_INICIAR != null) permisoMenores.permitirMenoresIniciar = b.PERMITIR_MENORES_INICIAR === "S"
    configuracion = {
      horaInicio: sinHorario ? null : b.HORA_INICIO,
      horaFin: sinHorario ? null : b.HORA_FIN,
      incluyeSabado: b.INCLUYE_SABADO === "S",
      permitirMenoresIniciar: permisoMenores.permitirMenoresIniciar,
    }
    return HttpResponse.json({ rows: [configuracion] })
  }),
]
