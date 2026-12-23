import type { Perfil } from "@/features/navigation/lib/perfil"

/** Perfil con el que la sesión usa el portal: el único de la cuenta o, con varios, el elegido al entrar. */
export function perfilDePortal(perfiles: readonly Perfil[], elegido: Perfil | null): Perfil | null {
  return perfiles.length === 1 ? perfiles[0] : elegido
}

/** Acudiente y estudiante con cuenta tienen `/portal/mis-estudiantes`; el funcionario no. */
export const perfilVeEstudiantes = (perfil: Perfil | null) =>
  perfil === "ACUDIENTE" || perfil === "ESTUDIANTE"
