import { api } from "@/lib/api-client"

import type { Perfil } from "@/features/navigation/lib/perfil"

/** Deja en la Bitácora (Acceso) el perfil con que entra la persona; si falla, la entrada sigue. */
export const registrarPerfil = (perfil: Perfil) =>
  api.post("/eval-col/acceso/perfil", { PERFIL: perfil }, { background: true }).catch(() => undefined)
