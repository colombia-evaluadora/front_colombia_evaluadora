import { http, HttpResponse, delay } from "msw"

import {
  authUsers,
  activateUserAccount,
  consumeActivationToken,
  consumePasswordResetToken,
  createMockAccessToken,
  createPasswordResetToken,
  expirePasswordResetToken,
  findUserByCredentials,
  findUserByEmail,
  getActivationTokenStatus,
  getPasswordResetTokenStatus,
  setUserPassword,
} from "@/mocks/db/auth"
import { rejectWithoutCaptcha } from "@/mocks/handlers/_captcha"
import { PERFIL_LABEL, perfilesDeRoles } from "@/features/navigation/lib/perfil"

// Sin "recordar" el token muere al cerrar la pestaña. Con "recordar" dura
// 30 días: tiempo suficiente para no obligar a re-loguear seguido y
// acotado para que un token robado no sea eterno.
const SHORT_SESSION_SECONDS = 60 * 60
const LONG_SESSION_SECONDS = 30 * 24 * 60 * 60

/**
 * Cookie de refresh, igual que el backend real (`JsonLoginFilter`
 * en auth-center): nombre `sso_refresh`, `Path=/` para que viaje tanto a
 * `/auth/refresh` como a `/api/auth/refresh`, y `SameSite=Strict`.
 *
 * Es la credencial de larga vida de la sesión, y a propósito NO se guarda en
 * `localStorage`: el refresh vive en la cookie —fuera del alcance de
 * JavaScript en el backend real, gracias a `HttpOnly`— y el access token vive
 * solo en memoria. Así un XSS no puede llevarse la sesión.
 *
 * Salvedad honesta del mock: MSW responde desde el propio navegador, así que
 * la cookie que escribe NO puede ser realmente `HttpOnly` (JS no puede crear
 * una cookie que JS no pueda leer). El atributo va igual para que el contrato
 * se lea idéntico al real, pero la protección de verdad la da el backend.
 */
const REFRESH_COOKIE_NAME = "sso_refresh"

function buildRefreshCookie(value: string, maxAgeSeconds: number): string {
  return [
    `${REFRESH_COOKIE_NAME}=${value}`,
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    "HttpOnly",
    "SameSite=Strict",
  ].join("; ")
}

function clearRefreshCookie(): string {
  return `${REFRESH_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict`
}

/**
 * El valor de la cookie es `mock-refresh-<email>` y, tras elegir perfil, `mock-refresh-<email>|<perfil>`:
 * hace de sesión del servidor (auth-center guarda el perfil en Redis y no toca la cookie).
 */
function sesionDeCookie(value: string | undefined) {
  if (!value?.startsWith("mock-refresh-")) return undefined
  const [email, perfil] = value.slice("mock-refresh-".length).split("|")
  const user = findUserByEmail(email)
  return user && { user, perfil }
}

/** Intentos fallidos seguidos por correo y hasta cuándo queda bloqueada la cuenta (en memoria). */
const INTENTOS_BLOQUEO = 5
const bloqueos = new Map<string, { fallidos: number; hasta: number }>()

export const authHandlers = [
  // Verificación en dos pasos (U.5.DOS) en Mi cuenta. El login del mock nunca
  // pide el segundo paso; esto solo deja usar la sección Seguridad.
  http.get("/api/auth/segundo-factor", () =>
    HttpResponse.json({ activo: true, disponible: true, obligatorio: true, codigosRestantes: 8 }),
  ),
  http.post("/api/auth/segundo-factor/activar", () =>
    HttpResponse.json({
      secreto: "JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP",
      uri: "otpauth://totp/Control%20Escolar:demo?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Control%20Escolar",
    }),
  ),
  // Restablecer el segundo factor de otro Superadministrador (S.6.FAC.1): sin mock salía al backend real.
  // Valida el motivo como el back (10 a 500) y responde vacío, como el endpoint real.
  http.post("/api/auth/segundo-factor/restablecer", async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as { correo?: string; motivo?: string }
    const motivo = body.motivo?.trim() ?? ""
    if (motivo.length < 10 || motivo.length > 500) {
      return HttpResponse.json({ message: "El motivo debe tener entre 10 y 500 caracteres." }, { status: 400 })
    }
    return new HttpResponse(null, { status: 204 })
  }),
  http.post("/api/auth/segundo-factor/activar/confirmar", () =>
    HttpResponse.json({
      codigosRespaldo: ["K4P7-Q2XM9", "T8RW-3NVZ6", "M2HC-7YPQ4", "B6FJ-9KXT2", "W3QD-5MRP8",
        "Z9LN-2CVH7", "R7XT-4PJW3", "H5MB-8QZK6", "P2VW-6TNX9", "C8YR-3HMF5"],
    }),
  ),

  http.post("/api/auth/login", async ({ request }) => {
    const rejected = rejectWithoutCaptcha(request)
    if (rejected) return rejected
    await delay(300)
    // Correo o documento, como el backend (sso V215).
    const body = (await request.json()) as { email?: string; documento?: string; password: string }
    const password = body.password
    const documento = body.documento?.replace(/[^0-9A-Za-z]/g, "").toUpperCase()
    const email = body.email ?? authUsers.find((u) => u.document === documento)?.email ?? ""
    const rememberMe = request.headers.get("x-remember-me") === "true"
    // Bloqueo por intentos fallidos (U.5.BLO.1), como auth-center: 5 seguidos bloquean la cuenta 15 minutos.
    const bloqueo = bloqueos.get(email)
    if (bloqueo && bloqueo.hasta > Date.now())
      return HttpResponse.json({ error: "too_many_attempts", message: "Cuenta bloqueada." }, { status: 429 })
    const user = findUserByCredentials(email, password)

    if (!user) {
      // Un bloqueo ya vencido vuelve a contar desde cero.
      const vencido = Boolean(bloqueo && bloqueo.hasta > 0 && bloqueo.hasta <= Date.now())
      const fallidos = (vencido ? 0 : (bloqueo?.fallidos ?? 0)) + 1
      bloqueos.set(email, { fallidos, hasta: fallidos >= INTENTOS_BLOQUEO ? Date.now() + 15 * 60_000 : 0 })
      if (fallidos >= INTENTOS_BLOQUEO)
        return HttpResponse.json({ error: "too_many_attempts", message: "Cuenta bloqueada." }, { status: 429 })
      return HttpResponse.json({ message: "Email o contraseña incorrectos." }, { status: 401 })
    }
    bloqueos.delete(email)

    // Sin "recordar", `Max-Age` corto: la cookie muere pronto y la sesión no
    // sobrevive de un día para otro.
    const maxAge = rememberMe ? LONG_SESSION_SECONDS : SHORT_SESSION_SECONDS

    // Mismo contrato que el backend real: solo token/refreshToken/expiresIn,
    // sin objeto "user" — el front lo deriva del propio JWT. El refresh viaja
    // ADEMÁS en la cookie, que es lo que después restaura la sesión.
    return HttpResponse.json(
      {
        token: createMockAccessToken(user),
        refreshToken: `mock-refresh-${user.email}`,
        expiresIn: maxAge,
      },
      { headers: { "Set-Cookie": buildRefreshCookie(`mock-refresh-${user.email}`, maxAge) } },
    )
  }),

  // El backend real no tiene /auth/me: la sesión se restaura pidiendo un token
  // nuevo acá. La credencial es la COOKIE, no el Bearer — igual que
  // `RefreshController` en auth-center, que es `permitAll()` justamente
  // porque "the cookie itself is the auth". Por eso este endpoint sigue
  // funcionando aunque el access token en memoria se haya perdido al recargar.
  http.post("/api/auth/refresh", ({ cookies }) => {
    const sesion = sesionDeCookie(cookies[REFRESH_COOKIE_NAME])
    if (!sesion) {
      return HttpResponse.json({ error: "no_refresh_cookie" }, { status: 401 })
    }

    return HttpResponse.json({
      token: createMockAccessToken(sesion.user, sesion.perfil ? { prf: sesion.perfil } : {}),
      refreshToken: `mock-refresh-${sesion.user.email}`,
      expiresIn: SHORT_SESSION_SECONDS,
    })
  }),

  // Elegir perfil (`PerfilController` en auth-center): cookie como credencial, token nuevo con `prf`.
  http.post("/api/auth/perfil", async ({ request, cookies }) => {
    const sesion = sesionDeCookie(cookies[REFRESH_COOKIE_NAME])
    if (!sesion) return HttpResponse.json({ error: "no_refresh_cookie" }, { status: 401 })
    const { perfil } = (await request.json()) as { perfil?: string }
    if (!perfil || !(perfil in PERFIL_LABEL)) return HttpResponse.json({ error: "perfil_invalido" }, { status: 400 })
    if (!(perfilesDeRoles(sesion.user.roles) as string[]).includes(perfil)) {
      return HttpResponse.json({ error: "perfil_no_disponible" }, { status: 403 })
    }
    return HttpResponse.json(
      { token: createMockAccessToken(sesion.user, { prf: perfil }), refreshToken: null, expiresIn: SHORT_SESSION_SECONDS },
      { headers: { "Set-Cookie": buildRefreshCookie(`mock-refresh-${sesion.user.email}|${perfil}`, LONG_SESSION_SECONDS) } },
    )
  }),

  http.post("/api/auth/logout", async () => {
    await delay(150)
    // Cerrar sesión = matar la cookie. Si no, el próximo refresh la
    // encontraría y devolvería al usuario adentro.
    return HttpResponse.json(
      { message: "Sesión cerrada." },
      { headers: { "Set-Cookie": clearRefreshCookie() } },
    )
  }),

  // Mismo contrato que el backend real de Colombia Evaluadora
  // (GET /sso-admin/forgotPassword?email=|documento=): siempre la misma
  // respuesta, exista o no la cuenta ("[admin] Acceso y sesiones"). El enlace
  // del mock sale por consola, porque no hay correo que abrir.
  http.get("/api/sso-admin/forgotPassword", async ({ request }) => {
    const rejected = rejectWithoutCaptcha(request)
    if (rejected) return rejected
    await delay(300)
    const params = new URL(request.url).searchParams
    const documento = params.get("documento")?.replace(/[^0-9A-Za-z]/g, "").toUpperCase()
    const email =
      params.get("email") ?? authUsers.find((u) => u.document === documento)?.email ?? ""

    if (findUserByEmail(email)) {
      const { token } = createPasswordResetToken(email)
      console.info(`[mock] Link de reseteo para ${email}: /restore-password?token=${token}`)
    }
    return HttpResponse.json({ expiresIn: 60 * 60 })
  }),

  // Endpoint solo-mock: la pantalla de confirmación lo consulta para saber
  // cuántos segundos le quedan al enlace y para distinguir "venció" de
  // "no existe".
  http.get("/api/sso-admin/resetTokenStatus", ({ request }) => {
    const rejected = rejectWithoutCaptcha(request)
    if (rejected) return rejected
    const token = new URL(request.url).searchParams.get("token") ?? ""
    return HttpResponse.json(getPasswordResetTokenStatus(token))
  }),

  // Atajo de desarrollo para probar la pantalla de "enlace expirado" sin
  // esperar los 30 minutos.
  http.post("/api/sso-admin/expireResetToken", async ({ request }) => {
    const { token } = (await request.json()) as { token: string }
    expirePasswordResetToken(token)
    return new HttpResponse(null, { status: 200 })
  }),

  // Demo: «ana» y «1023456789» cuentan como datos de la persona; «Anterior2026» como una de las últimas 3.
  http.post("/api/sso-admin/passwordRequirements", async ({ request }) => {
    const { password } = (await request.json()) as { password: string }
    await delay(200)
    const completa = password.length >= 10 && /\p{L}/u.test(password) && /\d/.test(password)
    return HttpResponse.json({
      sinDatosPersonales: !/ana|1023456789/i.test(password),
      distintaDeUltimas: completa ? password !== "Anterior2026" : null,
    })
  }),

  http.post("/api/sso-admin/restorePassword", async ({ request }) => {
    const rejected = rejectWithoutCaptcha(request)
    if (rejected) return rejected
    await delay(300)
    const { token, password } = (await request.json()) as {
      token: string
      password: string
    }
    const { email, status } = consumePasswordResetToken(token)

    if (!email) {
      return HttpResponse.json(
        {
          code: status,
          message:
            status === "expired"
              ? "El enlace de recuperación ya expiró. Solicita uno nuevo."
              : "El enlace de recuperación no es válido.",
        },
        { status: 400 },
      )
    }

    setUserPassword(email, password)
    return new HttpResponse(null, { status: 200 })
  }),

  // Estado del enlace de activación — mismo motivo que resetTokenStatus,
  // sobre el mapa de tokens de activación en vez del de reseteo. Para
  // probar la pantalla en dev, navegar a /activate?token=mock-activation-token.
  http.get("/api/sso-admin/activationTokenStatus", ({ request }) => {
    const rejected = rejectWithoutCaptcha(request)
    if (rejected) return rejected
    const token = new URL(request.url).searchParams.get("token") ?? ""
    return HttpResponse.json(getActivationTokenStatus(token))
  }),

  http.post("/api/sso-admin/activateAccount", async ({ request }) => {
    const rejected = rejectWithoutCaptcha(request)
    if (rejected) return rejected
    await delay(300)
    const { token, password } = (await request.json()) as {
      token: string
      password: string
    }
    const { email, status } = consumeActivationToken(token)

    if (!email) {
      return HttpResponse.json(
        {
          code: status,
          message:
            status === "expired"
              ? "El enlace de activación ya expiró. Contacta a tu administrador."
              : "El enlace de activación no es válido.",
        },
        { status: 400 },
      )
    }

    activateUserAccount(email, password)
    return new HttpResponse(null, { status: 200 })
  }),
]
