import { http, HttpResponse, delay } from "msw"

import type { ContextoTerritorial } from "@/features/coverage/inscripcion-reservas/api/types/territorial"

const contexto: ContextoTerritorial = {
  rol: "Administrador territorial",
  establecimientos: [
    { id: 1, nombre: "IE Central" },
    { id: 2, nombre: "IE Norte" },
    { id: 3, nombre: "IE San José" },
    { id: 4, nombre: "Colegio Nuevo Horizonte", noOficial: true, oferente: false },
    { id: 6, nombre: "Colegio Los Álamos", noOficial: true, oferente: true },
    { id: 7, nombre: "Gimnasio Altair", noOficial: true, oferente: true },
  ],
  // El mock entra como Administrador territorial para mostrar todo el calendario.
  puedeGestionarCalendario: true,
}

const conDatos = (datos: unknown) => HttpResponse.json({ rows: [{ datos }] })

export const entidadTerritorialHandlers = [
  http.get("*/api/eval-col/cobertura-academica/entidad-territorial/contexto", async () => {
    await delay(100)
    return conDatos(contexto)
  }),
]
