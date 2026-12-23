/**
 * Política de comunicación con menores (PLAN-comunicaciones §6 y pregunta
 * abierta 3/4). **Es una decisión pendiente del usuario**: nada de esto está
 * aprobado, por eso NO se hardcodea en los componentes. La política la entrega
 * el backend por institución (`GET /comunicaciones/politica`, hoy solo MSW) y
 * el front solo la consulta con `reglaDirecto` / `puedeMencionarMasivo`.
 *
 * `POLITICA_CHAT_SUGERIDA` es la "matriz por defecto sugerida" del plan; el
 * mock la sirve tal cual y se puede cambiar en `src/mocks/db/comunicaciones.ts`
 * (`politicaChat`) para probar otras combinaciones. El backend real debe
 * aplicar la misma regla (403 en DMs prohibidos; `@todos` sin permiso se
 * guarda como texto y no notifica): el front solo oculta la acción.
 */

import { esUsuarioTerritorial } from "@/features/comunicaciones/territorial/lib/rol-territorial"

export type PerfilChat = "DIRECTIVO" | "DOCENTE" | "ACUDIENTE" | "ESTUDIANTE" | "TERRITORIAL"

/**
 * - `PERMITIDO`: DM normal.
 * - `CON_COPIA`: DM visible para coordinación (moderación).
 * - `PROHIBIDO`: la acción no aparece y el backend responde 403.
 */
export type ReglaDirecto = "PERMITIDO" | "CON_COPIA" | "PROHIBIDO"

export interface PoliticaChat {
  /** `directos[origen][destino]`: quién puede abrir un DM con quién. */
  directos: Record<PerfilChat, Record<PerfilChat, ReglaDirecto>>
  /** Perfiles que pueden usar `@canal` / `@todos` y notificar a todo el canal. */
  mencionesMasivas: PerfilChat[]
  /**
   * Grupos (comms-service `comms.politica.grupos`): quién crea (todos los funcionarios) y quién
   * agrega participantes (`ADMIN` solo quien gestiona el grupo, `TODOS` cualquier miembro).
   */
  grupos?: PoliticaGrupos
  /** `true` mientras la institución no haya confirmado la política. */
  pendienteDeAprobacion: boolean
  /**
   * SSO #1006 (W.17.EST.1): `false` para un estudiante menor sin permiso de la institución
   * ("Permitir que estudiantes menores inicien conversaciones"). Solo responde donde lo incluyeron:
   * no ve "Nuevo mensaje". Sin campo (backend anterior) = puede.
   */
  puedeIniciarConversaciones?: boolean
  /**
   * Suspender y levantar suspensiones de mensajería (`fn_moderacion_puede_suspender`): el Administrador
   * del establecimiento o el Supervisor de sede (este, solo a personas de sus sedes y jornadas; el
   * servidor responde 403 fuera de ellas). No incluye la configuración de la mensajería.
   */
  puedeSuspender?: boolean
  /**
   * Bandeja de reportes y conversación reportada (MODERACION_REVISAR): solo el Supervisor de sede, en
   * su alcance de sedes y jornadas. El Administrador del establecimiento no ve reportes (SSO #1027).
   */
  puedeRevisarReportes?: boolean
}

export interface PoliticaGrupos {
  crear: PerfilChat[]
  agregar: "ADMIN" | "TODOS"
  /** Foros: si sale el último administrador, lo hereda el miembro más antiguo. Un grupo no hereda (Natalia). */
  sucesionAlMasAntiguo: boolean
  /**
   * Decisión de Natalia: `false` (default) = un grupo lo gestiona solo quien lo creó y no se nombran
   * administradores adicionales (comms-service rechaza el cambio de rol). Configurable por si se
   * confirma lo contrario (`comms.politica.grupos.administradores-adicionales`).
   */
  administradoresAdicionales?: boolean
}

/**
 * Nombrar administradores ("Hacer administrador"): en un grupo solo si la política lo permite
 * explícitamente; en los foros sí (tienen administradores).
 */
export function puedeNombrarAdministradores(politica: Pick<PoliticaChat, "grupos">, tipo: string): boolean {
  return tipo !== "GRUPO" || politica.grupos?.administradoresAdicionales === true
}

/** Quién ve el buscador para añadir: el administrador; en un grupo con `agregar=TODOS`, cualquiera. */
export function puedeAgregarParticipantes(
  politica: Pick<PoliticaChat, "grupos">,
  c: { tipo: string; esAdmin?: boolean },
): boolean {
  if (c.esAdmin) return true
  return c.tipo === "GRUPO" && politica.grupos?.agregar === "TODOS"
}

const todos = (regla: ReglaDirecto): Record<PerfilChat, ReglaDirecto> => ({
  DIRECTIVO: regla,
  DOCENTE: regla,
  ACUDIENTE: regla,
  ESTUDIANTE: regla,
  TERRITORIAL: regla,
})

/** Matriz sugerida por el plan (§6), sin aprobar. */
export const POLITICA_CHAT_SUGERIDA: PoliticaChat = {
  directos: {
    DIRECTIVO: { ...todos("PERMITIDO"), ESTUDIANTE: "CON_COPIA" },
    DOCENTE: { ...todos("PERMITIDO"), ESTUDIANTE: "PROHIBIDO", TERRITORIAL: "PROHIBIDO" },
    ACUDIENTE: { ...todos("PERMITIDO"), ACUDIENTE: "PROHIBIDO", ESTUDIANTE: "PROHIBIDO", TERRITORIAL: "PROHIBIDO" },
    ESTUDIANTE: todos("PROHIBIDO"),
    TERRITORIAL: { ...todos("PROHIBIDO"), DIRECTIVO: "PERMITIDO" },
  },
  mencionesMasivas: ["DIRECTIVO", "DOCENTE"],
  // Defaults de comms-service (`comms.politica.grupos`).
  grupos: { crear: ["DIRECTIVO", "DOCENTE"], agregar: "ADMIN", sucesionAlMasAntiguo: true, administradoresAdicionales: false },
  pendienteDeAprobacion: true,
}

/** Mientras la política no cargó, todo denegado (como `useMenuPermission`). */
export const POLITICA_CHAT_DENEGADA: PoliticaChat = {
  directos: {
    DIRECTIVO: todos("PROHIBIDO"),
    DOCENTE: todos("PROHIBIDO"),
    ACUDIENTE: todos("PROHIBIDO"),
    ESTUDIANTE: todos("PROHIBIDO"),
    TERRITORIAL: todos("PROHIBIDO"),
  },
  mencionesMasivas: [],
  pendienteDeAprobacion: true,
  puedeIniciarConversaciones: false,
  puedeSuspender: false,
  puedeRevisarReportes: false,
}

const ROLES_DIRECTIVOS = [
  "CEVAL-RECTOR",
  "CEVAL-COORDINADOR",
  "CEVAL-SUPER_ADMINISTRADOR",
  "CEVAL-JEFE_SISTEMA_ESTABLECIMIENTO",
]

/** Perfil de chat a partir de los roles del token (el más privilegiado gana). */
export function perfilDeRoles(roles: readonly string[]): PerfilChat {
  if (roles.some((r) => ROLES_DIRECTIVOS.includes(r))) return "DIRECTIVO"
  if (roles.some((r) => r.includes("DOCENTE") || r.includes("DIRECTOR_GRUPO"))) return "DOCENTE"
  if (roles.some((r) => r.includes("ACUDIENTE"))) return "ACUDIENTE"
  if (roles.includes("CEVAL-ESTUDIANTE")) return "ESTUDIANTE"
  if (esUsuarioTerritorial(roles)) return "TERRITORIAL"
  // Funcionarios administrativos y roles sin mapear se tratan como docentes.
  return "DOCENTE"
}

export function reglaDirecto(politica: PoliticaChat, de: PerfilChat, a: PerfilChat): ReglaDirecto {
  return politica.directos[de]?.[a] ?? "PROHIBIDO"
}

export function puedeMencionarMasivo(politica: PoliticaChat, perfil: PerfilChat) {
  return politica.mencionesMasivas.includes(perfil)
}

/**
 * Confirmación de lectura (HU 7): un estudiante no puede exigírsela a un directivo. Misma regla
 * que `PoliticaChat.puedeSolicitarConfirmacionLectura` de comms-service, que es quien la aplica.
 */
export function puedeSolicitarConfirmacionLectura(
  emisor: PerfilChat,
  receptores: readonly (PerfilChat | undefined)[],
): boolean {
  return !(emisor === "ESTUDIANTE" && receptores.includes("DIRECTIVO"))
}
