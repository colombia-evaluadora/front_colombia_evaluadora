import { cn } from "@/lib/utils"
import { CLASES_HTML } from "@/features/comunicaciones/chat/lib/html-seguro"

/** Títulos de sección más visibles que en un comunicado: arman las secciones plegables de la página pública. */
export const CLASES_TEXTO_PUBLICO = cn(
  CLASES_HTML,
  "[&_h2]:mt-4 [&_h2]:mb-1 [&_h2]:text-base [&_h2]:font-semibold [&_h2:first-child]:mt-0",
)
