import {
  LIMITES_REPORTE,
  type CabeceraReporteValores,
  type ColumnaReporte,
  type Equivalencia,
  type ReporteDetalle,
  type ReporteResumen,
} from "@/features/configuracion-reportes/api/types-reportes-externos"

/** Valores de la cabecera tal como están guardados; cambian al guardar y entonces el formulario se rearma. */
export const cabeceraGuardada = (d: ReporteDetalle): CabeceraReporteValores => ({
  nombre: d.nombre,
  sistemaDestino: d.sistemaDestino,
  unidad: String(d.unidadId),
  formato: String(d.formatoId),
  periodicidad: d.periodicidad,
  vigenteDesde: d.vigenteDesde ?? "",
})

/**
 * Resumen para los diálogos de estado a partir del detalle. El detalle solo trae `puede_modificar`: las demás acciones se
 * habilitan por estado y el back responde con su error (ya generado, ya hay un Borrador) en el mismo diálogo.
 */
export const resumenDeDetalle = (d: ReporteDetalle): ReporteResumen => ({
  id: d.id,
  codigo: d.codigo,
  nombre: d.nombre,
  sistemaDestino: d.sistemaDestino,
  unidadId: d.unidadId,
  unidad: d.unidad,
  version: d.version,
  estado: d.estado,
  vigenteDesde: d.vigenteDesde,
  versionActiva: d.versionActiva,
  siguienteVersion: d.siguienteVersion,
  puedeModificar: d.puedeModificar,
  puedeActivar: d.puedeModificar,
  puedeEliminar: d.puedeModificar,
  puedeNuevaVersion: d.estado === "ACTIVO",
  puedeInactivar: d.estado === "ACTIVO",
})

/** «6 de 6» para un dato de lista; «—» si el dato no es de una lista. */
export const textoEquivalencias = (c: ColumnaReporte) => (c.esLista ? `${c.equivalenciasConCodigo} de ${c.equivalenciasTotal}` : "—")

/** Primer orden libre de 1 a 40 para proponer en una columna nueva; null si ya están todos. */
export function siguienteOrden(columnas: readonly ColumnaReporte[]): number | null {
  const usados = new Set(columnas.map((c) => c.orden))
  for (let orden = LIMITES_REPORTE.ordenMin; orden <= LIMITES_REPORTE.ordenMax; orden++) {
    if (!usados.has(orden)) return orden
  }
  return null
}

const VALOR_ORDEN: Record<string, (c: ColumnaReporte) => string | number> = {
  orden: (c) => c.orden,
  encabezado: (c) => c.encabezado.toLocaleLowerCase("es"),
  datoNombre: (c) => c.datoNombre.toLocaleLowerCase("es"),
  formato: (c) => c.formato.toLocaleLowerCase("es"),
  obligatorio: (c) => Number(c.obligatorio),
  equivalencias: (c) => (c.esLista ? c.equivalenciasConCodigo - c.equivalenciasTotal : 1),
}

/** Orden local de las columnas del reporte (llegan todas, hasta 40): por la columna elegida y, si no hay, por su orden. */
export function ordenarColumnas(columnas: readonly ColumnaReporte[], sorting: readonly { id: string; desc: boolean }[]): ColumnaReporte[] {
  const clave = VALOR_ORDEN[sorting[0]?.id ?? "orden"] ?? VALOR_ORDEN.orden
  const signo = sorting[0]?.desc ? -1 : 1
  return [...columnas].sort((a, b) => {
    const x = clave(a)
    const y = clave(b)
    const comparado = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es")
    return comparado * signo || a.orden - b.orden
  })
}

/** Código que muestra cada valor al abrir el modal: el efectivo (el de la columna o, si no hay, el oficial). */
export const codigosIniciales = (equivalencias: readonly Equivalencia[]): Record<number, string> =>
  Object.fromEntries(equivalencias.map((e) => [e.valorId, e.codigoEfectivo]))

/** Lo que cambió respecto de lo mostrado; un código vaciado viaja vacío y el back quita la excepción. */
export function cambiosEquivalencias(equivalencias: readonly Equivalencia[], codigos: Record<number, string>) {
  return equivalencias
    .filter((e) => (codigos[e.valorId] ?? "").trim() !== e.codigoEfectivo)
    .map((e) => ({ valor: e.valorId, codigo: (codigos[e.valorId] ?? "").trim() }))
}

export const contarSinEquivalencia = (equivalencias: readonly Equivalencia[], codigos: Record<number, string>) =>
  equivalencias.filter((e) => !(codigos[e.valorId] ?? "").trim()).length

export const codigoExternoValido = (codigo: string) => codigo.trim().length <= LIMITES_REPORTE.codigoExternoMax

export const tituloActivar = (r: ReporteResumen) => `Activar ${r.nombre} · versión ${r.version}`

export function textoActivar(r: ReporteResumen) {
  const anterior = r.versionActiva ? `: la ${r.versionActiva} pasará a Inactivo` : ""
  return `Activar la versión ${r.version}${anterior}. Una versión activa no se modifica: para cambiarla se crea una versión nueva. Los archivos ya generados conservan la versión con la que se generaron.`
}

/** Filas de la vista previa del Activar: la versión que se activa y la que pasa a Inactivo. */
export function vistaPreviaActivar(r: ReporteResumen) {
  const filas = [{ version: r.version, ahora: "Borrador", despues: "Activo" }]
  if (r.versionActiva) filas.push({ version: r.versionActiva, ahora: "Activo", despues: "Inactivo" })
  return filas
}
