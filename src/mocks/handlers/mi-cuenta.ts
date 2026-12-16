import { delay, http, HttpResponse } from "msw"

// Mi cuenta › Mis datos y Seguridad (S.8.CTA.1, 1e–1g; S.8.PAS.1; W.18.COR.1, W.18.DAT.2a), como el usuario de
// prueba `admin@example.com` (funcionario y Superadministrador). La contraseña de prueba es `password`.

const cuenta = {
  nombre: "Admin Demo",
  documento: "CC 79111222",
  perfiles: ["Funcionario · IE Central (Administrador del establecimiento)", "Superadministrador"],
  correo: "admin@example.com",
  correo_pendiente: null as string | null,
  contacto: { telefono: "3104445566", direccion: "Carrera 27 # 45-12, Bucaramanga", con_direccion: true },
  autorizaciones: [{ establecimiento: "IE Norte", autorizo_el: "2026-11-06T09:12" }],
}

const CONTRASENA = "password"
const enmascarar = (correo: string) => correo.replace(/^(.).*?(@.*)$/, "$1***$2")

// W.18.AUT.1: la acudiente de prueba, con un estudiante autorizado y otro sin autorizar.
const autorizacionesEstudiantes = [
  { matricula: 501, estudiante: "Sara Gil Moreno", grupo: "7°B", establecimiento_id: 1, establecimiento: "IE Central", autorizado: true, fecha: "2027-01-12" as string | null },
  { matricula: 502, estudiante: "Tomás Gil Rojas", grupo: "3°A", establecimiento_id: 4, establecimiento: "IE Norte", autorizado: false, fecha: null as string | null },
]

export const miCuentaHandlers = [
  http.post("*/api/eval-col/acceso/perfil", () => HttpResponse.json({ rows: [{ ok: true }] })),
  http.get("*/api/eval-col/portal/autorizaciones-datos", async () => {
    await delay(200)
    return HttpResponse.json({ rows: autorizacionesEstudiantes })
  }),
  http.post("*/api/eval-col/portal/autorizaciones-datos", async ({ request }) => {
    await delay(350)
    const b = (await request.json()) as { MATRICULA: number; ESTABLECIMIENTO: number }
    const a = autorizacionesEstudiantes.find((x) => x.matricula === b.MATRICULA && x.establecimiento_id === b.ESTABLECIMIENTO)
    if (!a) return HttpResponse.json({ message: "La matrícula no es de un estudiante a su cargo." }, { status: 400 })
    a.autorizado = true
    a.fecha = new Date().toISOString().slice(0, 10)
    return HttpResponse.json({ rows: [{ ok: true }] })
  }),
  http.get("*/api/eval-col/usuarios/mi-cuenta", async () => {
    await delay(200)
    return HttpResponse.json({ rows: [cuenta] })
  }),
  http.put("*/api/eval-col/usuarios/mi-cuenta/contacto", async ({ request }) => {
    await delay(350)
    const b = (await request.json()) as { TELEFONO: string; DIRECCION: string }
    if (b.TELEFONO && !/^\+?\d{7,15}$/.test(b.TELEFONO))
      return HttpResponse.json({ message: "El teléfono debe tener de 7 a 15 dígitos; admite + al inicio." }, { status: 400 })
    if ((b.DIRECCION ?? "").length > 150) return HttpResponse.json({ message: "La dirección admite hasta 150 caracteres." }, { status: 400 })
    cuenta.contacto = { ...cuenta.contacto, telefono: b.TELEFONO, direccion: b.DIRECCION }
    return HttpResponse.json({ rows: [{ ok: true }] })
  }),
  // W.18.COR.1: el correo nuevo queda pendiente hasta que se abra el enlace (W.18.DAT.2a).
  // Enlaces de los correos (U.6.COR). Demo: un token que contiene «vencido» ya no sirve.
  http.post("*/api/sso-admin/emailChange/:accion", async ({ request, params }) => {
    const { token } = (await request.json()) as { token: string }
    const valid = !token.includes("vencido")
    const maskedEmail = valid ? "r•••••@correo.com" : null
    if (params.accion === "status") return HttpResponse.json({ valid, maskedEmail })
    if (!valid) return HttpResponse.json({ message: "Este enlace ya no es válido." }, { status: 400 })
    return HttpResponse.json({ maskedEmail })
  }),
  http.post("*/api/sso-admin/me/email-change", async ({ request }) => {
    await delay(500)
    const b = (await request.json()) as { correoNuevo: string; password: string }
    if (b.password !== CONTRASENA) return HttpResponse.json({ message: "La contraseña no es correcta." }, { status: 400 })
    cuenta.correo_pendiente = b.correoNuevo
    return HttpResponse.json({ maskedEmail: enmascarar(b.correoNuevo) })
  }),
  // S.8.PAS.1
  http.post("*/api/sso-admin/me/password", async ({ request }) => {
    await delay(500)
    const b = (await request.json()) as { actual: string; nueva: string }
    if (b.actual !== CONTRASENA) return HttpResponse.json({ message: "La contraseña actual no es correcta." }, { status: 400 })
    if (b.nueva === CONTRASENA) return HttpResponse.json({ message: "La contraseña nueva debe ser distinta de las 3 últimas." }, { status: 400 })
    return new HttpResponse(null, { status: 204 })
  }),
]
