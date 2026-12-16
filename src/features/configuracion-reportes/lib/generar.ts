import type { DocumentoCreado } from "@/features/configuracion-reportes/api/types-plantillas"

export const DIRIGIDA_MIN = 3
export const DIRIGIDA_MAX = 150
export const DIRIGIDA_POR_DEFECTO = "A quien interese"

export const dirigidaValida = (texto: string) => {
  const largo = texto.trim().length
  return largo >= DIRIGIDA_MIN && largo <= DIRIGIDA_MAX
}

export const mensajeGenerado = (documento: string, persona: string) => `Se generó «${documento}» de ${persona}.`

/**
 * Los documentos que ofrece una fila: aquellos cuyo estado está entre los elegidos. El back los manda como la fila los
 * trae (Matrícula: el nombre del estado; Funcionario: ACTIVO o INACTIVO). Sin estado no se ofrece ninguno.
 */
export const generablesEn = (documentos: readonly DocumentoCreado[] | undefined, estado: string | null | undefined) =>
  estado ? (documentos ?? []).filter((d) => d.estados.includes(estado)) : []
