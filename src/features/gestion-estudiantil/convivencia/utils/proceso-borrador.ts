import type { OpcionSancion } from "@/features/gestion-estudiantil/convivencia/api/procesos-etapas-types"
import {
  sancionesBody,
  type SancionFila,
  type ValoresDecision,
  type ValoresDescargos,
  type ValoresResolucion,
} from "@/features/gestion-estudiantil/convivencia/utils/proceso-etapas"

/**
 * Lo escrito en el modal, para el PDF que se firma antes de registrar (`FILTERS.BORRADOR`, V721). Las claves son las del
 * cuerpo de cada acto; el formulario puede estar incompleto y el archivo firmado no viaja.
 */
export type Borrador = Record<string, unknown>

const id = (valor: string) => (valor ? Number(valor) : null)

const sanciones = (filas: SancionFila[], catalogo: OpcionSancion[]) =>
  sancionesBody(
    filas.filter((f) => f.sancion),
    catalogo,
  )

export function borradorDescargos(v: ValoresDescargos): Borrador {
  if (v.presento === false) return { PRESENTO: false, CONSTANCIA: v.constancia }
  return {
    PRESENTO: v.presento,
    FECHA_DILIGENCIA: v.fecha,
    ACUDIENTE_PRESENTE: v.acudiente,
    VERSION: v.version,
    OTROS_ASISTENTES: v.otros,
    PRUEBAS: v.pruebas.map((p) => ({ descripcion: p.descripcion })),
  }
}

/** `resultado` es el id de la lista; `v.resultado` llega ya como código (`SANCIONAR`/`ARCHIVAR`). */
export function borradorDecision(v: ValoresDecision, resultado: string, catalogo: OpcionSancion[]): Borrador {
  const sanciona = v.resultado === "SANCIONAR"
  return {
    FECHA: v.fecha,
    FK_INSTANCIA: id(v.instancia),
    FK_RESULTADO: id(resultado),
    CARGOS_PROBADOS: sanciona ? v.cargos : null,
    MOTIVACION: v.motivacion,
    SANCIONES: sanciona ? sanciones(v.sanciones, catalogo) : null,
  }
}

export function borradorResolucion(v: ValoresResolucion, resultado: string, catalogo: OpcionSancion[]): Borrador {
  return {
    FECHA: v.fecha,
    FK_RESULTADO: id(resultado),
    MOTIVACION: v.motivacion,
    SANCIONES: v.resultado === "MODIFICA" ? sanciones(v.sanciones, catalogo) : null,
  }
}
