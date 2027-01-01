import type { SeccionesModificadas } from "@/features/configuracion-reportes/api/rows"
import type { BorradorDocumento, DocumentoDetalle, PestanaDocumento } from "@/features/configuracion-reportes/api/types"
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

export const hayCambios = (cambios: SeccionesModificadas) => Object.values(cambios).some(Boolean)

/**
 * Las pestañas que se muestran: las que el documento admite y la plantilla base deja ajustar. Las firmas fijas
 * (Regla 3) siguen a la vista, en solo lectura.
 */
export function pestanasVisibles(d: DocumentoDetalle): PestanaDocumento[] {
  const seccion = { TEXTO: d.texto, FIRMAS: d.firmas, PRESENTACION: d.presentacion, NUMERACION: d.numeracion, OPCIONES: d.opciones }
  return d.pestanas.filter((p) => seccion[p].ajustable || (p === "FIRMAS" && d.firmas.soloLectura))
}
