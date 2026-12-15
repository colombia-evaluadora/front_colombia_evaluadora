import type { ContextoAcademico } from "@/features/portal/academico/api/types"

/** «Ana Ruiz Gómez · IE Central · Sexto · 6°A · Mañana · 2027»; el estudiante no lleva su propio nombre. */
export function subtituloEstudiante(
  contexto: Pick<ContextoAcademico, "estudiante" | "establecimiento" | "grado" | "grupo" | "jornada" | "anio">,
  esAcudiente: boolean,
) {
  return [
    esAcudiente ? contexto.estudiante : null,
    contexto.establecimiento,
    contexto.grado,
    contexto.grupo,
    contexto.jornada,
    contexto.anio,
  ]
    .filter((p) => p != null && p !== "")
    .join(" · ")
}
