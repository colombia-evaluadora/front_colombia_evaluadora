import { getErrorMessage } from "@/lib/api-client"

/** Fuera del componente: con `Date.now()` dentro, el React Compiler no lo optimiza. */
export function avisoError(error: unknown): { id: number; message: string } {
  return { id: Date.now(), message: getErrorMessage(error) }
}
