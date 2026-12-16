import type { SeccionesModificadas } from "@/features/configuracion-reportes/api/rows"
import type { BorradorDocumento, DocumentoDetalle } from "@/features/configuracion-reportes/api/types"
import { ordenarFirmantes } from "@/features/configuracion-reportes/lib/firmas"

export const borradorInicial = (d: DocumentoDetalle): BorradorDocumento => ({
  texto: d.texto.texto,
  firmas: ordenarFirmantes(d.firmas.firmantes),
  encargados: d.firmas.encargados,
})

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Qué secciones del formulario único difieren de lo guardado; la fase 3 suma aquí Presentación, Numeración y Opciones. */
export const seccionesModificadas = (inicial: BorradorDocumento, actual: BorradorDocumento): SeccionesModificadas => ({
  texto: inicial.texto !== actual.texto,
  firmas: !igual(inicial.firmas, actual.firmas),
  encargados: !igual(inicial.encargados, actual.encargados),
})

export const hayCambios = (cambios: SeccionesModificadas) => cambios.texto || cambios.firmas || cambios.encargados
