import { delay, http, HttpResponse } from "msw"

// Mi cuenta › Sesiones activas (Administración del Sistema §13.4–13.5): la de este navegador y dos más del mismo
// usuario (otro equipo y el celular). Sin este mock, la petición salía al proxy y respondía 502.

const hace = (min: number) => new Date(Date.now() - min * 60_000).toISOString()

let sesiones = [
  { id: "ses-actual", equipo: "Windows · Edge", inicio: hace(45), ultimoUso: hace(0), app: "COLOMBIA-EVALUADORA", actual: true },
  { id: "ses-oficina", equipo: "Android · Chrome", inicio: hace(180), ultimoUso: hace(25), app: "COLOMBIA-EVALUADORA", actual: false },
  { id: "ses-celular", equipo: "macOS · Safari", inicio: hace(4320), ultimoUso: hace(4200), app: "COLOMBIA-EVALUADORA", actual: false },
]

export const sesionesCuentaHandlers = [
  // Estática antes que la de `:id` (MSW usa el primer match).
  http.post("*/api/auth/sesiones/cerrar-demas", async () => {
    await delay(400)
    const cerradas = sesiones.filter((s) => !s.actual).length
    sesiones = sesiones.filter((s) => s.actual)
    return HttpResponse.json({ cerradas })
  }),
  http.post("*/api/auth/sesiones/:id/cerrar", async ({ params }) => {
    await delay(300)
    const s = sesiones.find((x) => x.id === params.id)
    if (!s) return HttpResponse.json({ message: "La sesión ya no existe." }, { status: 404 })
    if (s.actual) return HttpResponse.json({ message: "Esta sesión se cierra con Salir." }, { status: 400 })
    sesiones = sesiones.filter((x) => x.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),
  http.get("*/api/auth/sesiones", async () => {
    await delay(250)
    return HttpResponse.json(sesiones)
  }),
]
