import type { User } from "@/types/api"

export const authUsers: (User & {
  password: string
  /** Documento de identidad: con esto también se ingresa y se recupera la contraseña. */
  document: string
})[] = [
  {
    id: "1",
    email: "admin@example.com",
    password: "password",
    name: "Admin Demo",
    role: "ADMIN",
    // Carga también el claim de super admin real del backend: así el mock
    // deja probar los flujos que dependen de `AuthUser.isSuperAdmin`.
    roles: ["ADMIN", "CEVAL-SUPER_ADMINISTRADOR"],
    document: "1020304050",
  },
  {
    // Cuenta espejo de la que existe en el backend real: mismas credenciales
    // acá para poder recorrer la app entera en modo mock sin cambiar de
    // usuario. Superadmin, así que ve todos los menús y pasa los chequeos de
    // `AuthUser.isSuperAdmin`.
    id: "3",
    email: "laura.martinez.1786561207@example.com",
    password: "password",
    name: "Laura Martínez",
    role: "ADMIN",
    roles: ["ADMIN", "CEVAL-SUPER_ADMINISTRADOR"],
    document: "1786561207",
  },
  {
    id: "2",
    email: "user@example.com",
    password: "password",
    name: "Usuario Demo",
    role: "USER",
    roles: ["USER"],
    document: "1098765432",
  },
  {
    id: "4",
    email: "docente@example.com",
    password: "password",
    name: "Docente Demo",
    role: "USER",
    roles: ["USER", "CEVAL-DOCENTE"],
    document: "1011223344",
  },
  {
    id: "5",
    email: "director-docente@example.com",
    password: "password",
    name: "Director Docente Demo",
    role: "USER",
    roles: ["USER", "CEVAL-DOCENTE", "CEVAL-DIRECTOR_GRUPO"],
    document: "1022334455",
  },
  {
    id: "6",
    email: "director-puro@example.com",
    password: "password",
    name: "Director Puro Demo",
    role: "USER",
    roles: ["USER", "CEVAL-DIRECTOR_GRUPO"],
    document: "1033445566",
  },
  {
    // Aprueba o rechaza correcciones de asistencia (Regla 75).
    id: "7",
    email: "coordinador@example.com",
    password: "password",
    name: "Coordinador Demo",
    role: "USER",
    roles: ["USER", "CEVAL-COORDINADOR"],
    document: "1044556677",
  },
  {
    // Vista de estudiante del chat: vota en las elecciones a las que lo invitan.
    id: "8",
    email: "estudiante@example.com",
    password: "password",
    name: "Estudiante Demo",
    role: "USER",
    roles: ["USER", "CEVAL-ESTUDIANTE"],
    document: "1055667788",
  },
  {
    // Administrador del establecimiento: edita los Parámetros del ausentismo crónico (A.4.PAR.2).
    id: "9",
    email: "administrador@example.com",
    password: "password",
    name: "Administrador Demo",
    role: "USER",
    roles: ["USER", "CEVAL-RECTOR"],
    document: "1066778899",
  },
  {
    // Acudiente: portal del acudiente, Prematrícula (W.5).
    id: "10",
    email: "acudiente@example.com",
    password: "password",
    name: "Carolina Pérez",
    role: "USER",
    roles: ["USER", "CEVAL-ACUDIENTE"],
    document: "1077889900",
  },
  {
    // Acudiente con la mensajería suspendida en la Sede Norte (M.2.MOD.4a).
    id: "12",
    email: "pedro.gil@example.com",
    password: "password",
    name: "Pedro Gil",
    role: "USER",
    roles: ["USER", "CEVAL-ACUDIENTE"],
    document: "1077889911",
  },
  {
    // Administrador territorial: carga del SIMAT y barreras sin datos sensibles (C.1.IMP.1b, 9a).
    id: "11",
    email: "territorial@example.com",
    password: "password",
    name: "M. Pardo",
    role: "ADMIN",
    roles: ["ADMIN", "CEVAL-ADM_TER"],
    document: "1088990011",
  },
  {
    // Dos perfiles (Funcionario y Acudiente): elegir perfil (U.5.PER.1) y «Cambiar de perfil» (P.11d).
    id: "12",
    email: "docente-acudiente@example.com",
    password: "password",
    name: "Marta Rincón",
    role: "USER",
    roles: ["USER", "CEVAL-DOCENTE", "CEVAL-ACUDIENTE"],
    document: "1099001143",
   },
   {
    // Rector con el menú de Establecimiento: responde orientaciones y gestiona vínculos (E.1.ORI.2).
    id: "13",
    email: "rector@example.com",
    password: "password",
    name: "Rector Demo",
    role: "ADMIN",
    roles: ["ADMIN", "CEVAL-RECTOR"],
    document: "1099001122",
  },
  {
    // Supervisor territorial con establecimientos a cargo: crea y modifica establecimientos (E.1.LIS.2a, E.1.EST.3).
    id: "13",
    email: "supervisor@example.com",
    password: "password",
    name: "Sandra Vargas",
    role: "USER",
    roles: ["USER", "CEVAL-SUP_TER"],
    document: "1100112233",
  },
  {
    // Supervisor territorial sin establecimientos a cargo: listado vacío (E.1.LIS.1a).
    id: "14",
    email: "supervisor-vacio@example.com",
    password: "password",
    name: "Carlos Ramírez",
    role: "USER",
    roles: ["USER", "CEVAL-SUP_TER"],
    document: "1111223344",
  },
]

/** El usuario con el que se ingresa es el correo. */
export function findUserByCredentials(email: string, password: string) {
  return authUsers.find((u) => u.email === email && u.password === password)
}

// Token con forma de JWT (header.payload.signature, sin firma real) para que
// el front lo decodifique con el mismo mapper que usa contra el backend
// real: ver lib/auth-mapper.ts `toAuthUserFromToken` (claims `sub`/`roles`).
function base64url(json: unknown): string {
  // Un JWT real codifica el payload en UTF-8 antes del base64. `btoa` solo
  // acepta latin-1, así que un nombre con tilde ("Laura Martínez") saldría
  // mal —o rompería— sin este paso. El front hace el camino inverso al
  // decodificar (ver `decodeAccessToken` en lib/auth-mapper.ts).
  const utf8 = new TextEncoder().encode(JSON.stringify(json))
  const binary = String.fromCharCode(...utf8)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

/**
 * Vida del access token del mock. El real vence de verdad (el gateway
 * responde `401 invalid_token` con "JWT expired ... ago"), así que el mock
 * también emite `exp`: sin él, el front nunca ejercitaba el camino de token
 * vencido y el bug solo aparecía contra el backend real.
 */
const ACCESS_TOKEN_TTL_SECONDS = 60 * 60

export function createMockAccessToken(user: User, extra: Record<string, unknown> = {}): string {
  const header = base64url({ alg: "none", typ: "JWT" })
  const issuedAt = Math.floor(Date.now() / 1000)
  const payload = base64url({
    sub: user.email,
    // El backend real trae el nombre en el token; sin este claim la barra
    // lateral muestra el prefijo del correo en vez del nombre de la persona.
    name: user.name,
    roles: user.roles,
    // `users.id_user` como en el backend real. El mock del chat tiene un solo
    // usuario con identidad (`USUARIO_ACTUAL.id = 1` en mocks/db/comunicaciones):
    // toda sesión mock es ese usuario al calcular `esPropio`/`meMenciona`/`mia`.
    uid: 1,
    iat: issuedAt,
    exp: issuedAt + ACCESS_TOKEN_TTL_SECONDS,
    // `did` (token del equipo, /auth/device/refresh) y otros claims opcionales.
    ...extra,
  })
  return `${header}.${payload}.mock-signature`
}

/** Inversa de `base64url`: base64url -> bytes -> texto UTF-8. */
function decodeBase64Url(segment: string): string {
  const binary = atob(segment.replace(/-/g, "+").replace(/_/g, "/"))
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
}

export function findUserByToken(token: string) {
  try {
    const payload = JSON.parse(decodeBase64Url(token.split(".")[1])) as { sub?: string }
    return payload.sub ? findUserByEmail(payload.sub) : undefined
  } catch {
    return undefined
  }
}

export function findUserByEmail(email: string) {
  return authUsers.find((u) => u.email === email)
}

/**
 * "carlos.mendoza@x.com" -> "car•••••@x.com". Enmascarar es tarea del
 * backend: la dirección completa nunca debe salir en la respuesta de
 * "recuperar usuario", donde alcanza con reconocerla.
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@")
  if (!domain) return email
  return `${local.slice(0, 3)}${"•".repeat(Math.max(3, local.length - 3))}@${domain}`
}

// token -> email + vencimiento, simula el link que el backend real envía por
// correo. En el mock el token es estático y no se consume al usarlo: así el
// link /restore-password?token=... sigue funcionando entre recargas y se
// puede guardar en favoritos mientras se desarrolla la pantalla. Lo único
// que lo invalida es el tiempo.
export const MOCK_PASSWORD_RESET_TOKEN = "mock-reset-token"

/**
 * Vida del enlace de reseteo. En producción son 30 minutos; acá está en 10
 * segundos a propósito, para poder ver el contador llegar a cero y las
 * pantallas de "expiró" sin esperar.
 */
export const PASSWORD_RESET_TTL_SECONDS = 30 * 60

interface PasswordResetEntry {
  email: string
  /** Epoch ms en que se emitió (es decir, cuándo se "envió" el correo). */
  issuedAt: number
  /** Epoch ms en que el token deja de servir. */
  expiresAt: number
}

// Precargado con el usuario demo para que el token sirva aunque no se haya
// pasado antes por /forgot-password.
const passwordResetTokens = new Map<string, PasswordResetEntry>([
  [
    MOCK_PASSWORD_RESET_TOKEN,
    {
      email: authUsers[0].email,
      issuedAt: Date.now(),
      expiresAt: Date.now() + PASSWORD_RESET_TTL_SECONDS * 1000,
    },
  ],
])

export function createPasswordResetToken(email: string): {
  token: string
  expiresIn: number
} {
  const issuedAt = Date.now()
  passwordResetTokens.set(MOCK_PASSWORD_RESET_TOKEN, {
    email,
    issuedAt,
    expiresAt: issuedAt + PASSWORD_RESET_TTL_SECONDS * 1000,
  })
  return {
    token: MOCK_PASSWORD_RESET_TOKEN,
    expiresIn: PASSWORD_RESET_TTL_SECONDS,
  }
}

export type PasswordResetTokenStatus = "valid" | "expired" | "invalid"

/**
 * Estado de un token de reseteo. El token es la única fuente: de él salen el
 * email al que se envió, cuándo se envió (`issuedAt`) y cuántos segundos le
 * quedan (`expiresIn`, 0 si venció o no existe). Eso es lo que alimenta la
 * pantalla de "revisa tu correo" sin necesidad de más query params.
 */
export function getPasswordResetTokenStatus(token: string): {
  status: PasswordResetTokenStatus
  expiresIn: number
  ttlSeconds: number
  maskedEmail?: string
  issuedAt?: number
} {
  const entry = passwordResetTokens.get(token)
  if (!entry) {
    return {
      status: "invalid",
      expiresIn: 0,
      ttlSeconds: PASSWORD_RESET_TTL_SECONDS,
    }
  }

  const remaining = Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000))
  return {
    status: remaining > 0 ? "valid" : "expired",
    expiresIn: remaining,
    ttlSeconds: PASSWORD_RESET_TTL_SECONDS,
    // Enmascarado desde acá: la dirección completa no sale en la respuesta.
    maskedEmail: maskEmail(entry.email),
    issuedAt: entry.issuedAt,
  }
}

/**
 * Devuelve el email asociado si el token todavía sirve. El segundo valor
 * distingue "no existe" de "venció" para que la UI muestre el mensaje
 * correcto.
 */
export function consumePasswordResetToken(token: string): {
  email?: string
  status: PasswordResetTokenStatus
} {
  const { status } = getPasswordResetTokenStatus(token)
  if (status !== "valid") return { status }
  return { email: passwordResetTokens.get(token)!.email, status }
}

/** Solo para probar el camino de vencimiento sin esperar 30 minutos. */
export function expirePasswordResetToken(token: string) {
  const entry = passwordResetTokens.get(token)
  if (entry) entry.expiresAt = Date.now()
}

export function setUserPassword(email: string, password: string) {
  const user = findUserByEmail(email)
  if (user) user.password = password
}

// Mismo patrón que el bloque de arriba (token estático, mapa por token, no
// se consume al usarlo) para el flujo de activación — la única diferencia
// real con "recuperar contraseña" es qué endpoint dispara el token
// (`createAccount`/`resendActivation`, ninguno mockeado hoy) y a qué status
// consulta la pantalla (`/activationTokenStatus`, no `/resetTokenStatus`).
export const MOCK_ACTIVATION_TOKEN = "mock-activation-token"
export const ACCOUNT_ACTIVATION_TTL_SECONDS = 30 * 60

const activationTokens = new Map<string, PasswordResetEntry>([
  [
    MOCK_ACTIVATION_TOKEN,
    {
      email: authUsers[0].email,
      issuedAt: Date.now(),
      expiresAt: Date.now() + ACCOUNT_ACTIVATION_TTL_SECONDS * 1000,
    },
  ],
])

export function getActivationTokenStatus(token: string): {
  status: PasswordResetTokenStatus
  expiresIn: number
  ttlSeconds: number
  maskedEmail?: string
  issuedAt?: number
} {
  const entry = activationTokens.get(token)
  if (!entry) {
    return {
      status: "invalid",
      expiresIn: 0,
      ttlSeconds: ACCOUNT_ACTIVATION_TTL_SECONDS,
    }
  }

  const remaining = Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000))
  return {
    status: remaining > 0 ? "valid" : "expired",
    expiresIn: remaining,
    ttlSeconds: ACCOUNT_ACTIVATION_TTL_SECONDS,
    maskedEmail: maskEmail(entry.email),
    issuedAt: entry.issuedAt,
  }
}

export function consumeActivationToken(token: string): {
  email?: string
  status: PasswordResetTokenStatus
} {
  const { status } = getActivationTokenStatus(token)
  if (status !== "valid") return { status }
  return { email: activationTokens.get(token)!.email, status }
}

/** Activar la cuenta también le pone la contraseña por primera vez. */
export function activateUserAccount(email: string, password: string) {
  const user = findUserByEmail(email)
  if (user) user.password = password
}
