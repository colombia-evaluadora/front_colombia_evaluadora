import { delay, http, HttpResponse } from "msw"

import { conversaciones, conVistaPrevia, USUARIO_ACTUAL } from "@/mocks/db/comunicaciones"
import {
  EMAIL_ACUDIENTE_SUSPENDIDO,
  ID_CONVERSACION_RECLAMO,
  IDS_CONVERSACIONES_PORTAL,
  misProcesosPortal,
} from "@/mocks/db/portal/comunicaciones"
import { usuarioDe } from "@/mocks/handlers/comunicaciones-elecciones"

const URL = (path: string) => `/api/eval-col/comunicaciones/${path}`

const esAcudiente = (request: Request) => usuarioDe(request)?.roles.includes("CEVAL-ACUDIENTE") ?? false
const esSuspendido = (request: Request) => usuarioDe(request)?.email === EMAIL_ACUDIENTE_SUSPENDIDO

export const portalComunicacionesHandlers = [
  // Marca el voto en Mis procesos y deja que el handler de elecciones registre la urna.
  http.post(URL("conversaciones/:id/eleccion/votar"), ({ params, request }) => {
    if (!esAcudiente(request)) return undefined
    const proceso = misProcesosPortal.find((p) => p.canal === Number(params.id))
    if (proceso) proceso.yaVoto = true
    return undefined
  }),

  http.get("*/api/eval-col/comunicaciones/procesos/mios", ({ request }) => {
    if (!esAcudiente(request)) return undefined
    return HttpResponse.json({ rows: misProcesosPortal })
  }),

  // El acudiente solo ve lo suyo: sin el asistente ni los canales del colegio; el reclamo, solo quien está suspendido.
  http.get(URL("conversaciones"), async ({ request }) => {
    if (!esAcudiente(request)) return undefined
    await delay(200)
    const rows = conversaciones
      .filter((c) => IDS_CONVERSACIONES_PORTAL.has(c.id) && (c.id !== ID_CONVERSACION_RECLAMO || esSuspendido(request)))
      .map((c) => conVistaPrevia({ ...c, esCreador: false }, USUARIO_ACTUAL.id))
    return HttpResponse.json({ rows })
  }),

  http.get(URL("moderacion/mi-suspension"), ({ request }) => {
    if (!esSuspendido(request)) return undefined
    const conversacion = new globalThis.URL(request.url).searchParams.get("conversacion")
    return HttpResponse.json({
      rows: [
        {
          vigente: true,
          todasLasSedes: false,
          sedes: ["Sede Norte"],
          bloqueadoEnConversacion: conversacion ? Number(conversacion) !== ID_CONVERSACION_RECLAMO : null,
        },
      ],
    })
  }),
]
