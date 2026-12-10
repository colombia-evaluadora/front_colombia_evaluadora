import type { FilaValidacion } from "@/features/coverage/matricula/api/importaciones"

export interface FiltrosValidacion {
  texto: string
  /** `ResultadoFila` elegido; "" = Todos. */
  resultado: string
}

const normalizarBusqueda = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()

/** Filas de la validación previa por resultado y por documento o estudiante (sin tildes ni mayúsculas). */
export function filtrarValidacion(filas: FilaValidacion[], { texto, resultado }: FiltrosValidacion) {
  const q = normalizarBusqueda(texto.trim())
  return filas.filter(
    (f) =>
      (!resultado || f.resultado === resultado) &&
      (!q || normalizarBusqueda(f.documento).includes(q) || normalizarBusqueda(f.estudiante).includes(q)),
  )
}
