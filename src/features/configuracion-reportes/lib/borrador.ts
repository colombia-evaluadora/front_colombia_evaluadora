import type { SeccionesModificadas } from "@/features/configuracion-reportes/api/rows"
import type { BorradorDocumento, DocumentoDetalle } from "@/features/configuracion-reportes/api/types"
import { ordenarFirmantes } from "@/features/configuracion-reportes/lib/firmas"

const comoTexto = (n: number | null) => (n != null ? String(n) : "")

export const borradorInicial = (d: DocumentoDetalle): BorradorDocumento => ({
  texto: d.texto.texto,
  firmas: ordenarFirmantes(d.firmas.firmantes),
  encargados: d.firmas.encargados,
  presentacion: {
    marcaAgua: d.presentacion.marcaAgua,
    marcaAguaNombre: d.presentacion.marcaAguaNombre ?? "",
    margenMm: comoTexto(d.presentacion.margenMm),
    fkModelo: d.presentacion.fkModelo,
  },
  numeracion: {
    tipo: d.numeracion.tipo,
    libroEnCurso: comoTexto(d.numeracion.libroEnCurso),
    siguienteFolio: comoTexto(d.numeracion.siguienteFolio),
    libroNuevoCada: d.numeracion.libroNuevoCada ?? "",
    siguienteNumero: comoTexto(d.numeracion.siguienteNumero),
    prefijo: d.numeracion.prefijo ?? "",
    reinicio: d.numeracion.reinicio ?? "",
  },
  opciones: d.opciones.opciones.map((o) => ({ codigo: o.codigo, valor: o.valor })),
})

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Qué secciones del formulario único difieren de lo guardado. */
export const seccionesModificadas = (inicial: BorradorDocumento, actual: BorradorDocumento): SeccionesModificadas => ({
  texto: inicial.texto !== actual.texto,
  firmas: !igual(inicial.firmas, actual.firmas),
  encargados: !igual(inicial.encargados, actual.encargados),
  presentacion: !igual(inicial.presentacion, actual.presentacion),
  numeracion: !igual(inicial.numeracion, actual.numeracion),
  opciones: !igual(inicial.opciones, actual.opciones),
})

/** Por qué no se puede restablecer: ya usa la base, o quien consulta no escribe (Superadministrador). */
export const motivoSinRestablecer = (d: { restablecible: boolean }) =>
  d.restablecible ? "Solo quien configura los documentos del establecimiento puede restablecerlos." : "El documento ya usa la plantilla base."

export const hayCambios = (cambios: SeccionesModificadas) => Object.values(cambios).some(Boolean)
