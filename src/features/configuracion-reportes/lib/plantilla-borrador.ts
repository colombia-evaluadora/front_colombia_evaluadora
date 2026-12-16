import type { CampoDocumento, Firmante, PestanaDocumento } from "@/features/configuracion-reportes/api/types"
import type {
  BorradorPlantilla,
  CampoFuente,
  FuenteDatos,
  NivelPlantilla,
  OpcionesPlantillas,
  PlantillaDetalle,
} from "@/features/configuracion-reportes/api/types-plantillas"
import { ordenarFirmantes } from "@/features/configuracion-reportes/lib/firmas"
import { etiquetasObligatorias, unirEtiquetas } from "@/features/configuracion-reportes/lib/texto-campos"

export const PESTANAS_PLANTILLA = ["GENERAL", "TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES", "NIVELES"] as const
export type PestanaPlantilla = (typeof PESTANAS_PLANTILLA)[number]

export const ETIQUETA_PESTANA_PLANTILLA: Record<PestanaPlantilla, string> = {
  GENERAL: "General",
  TEXTO: "Texto",
  FIRMAS: "Firmas por defecto",
  PRESENTACION: "Presentación",
  OPCIONES: "Opciones por defecto",
  NIVELES: "Niveles",
}

/** Valores con que nace un documento creado (informe 3.2; los mismos de V830.15). */
const PAPEL_POR_DEFECTO = "a4"
const ORIENTACION_POR_DEFECTO = "VERTICAL"
const MARGEN_POR_DEFECTO = 20
const FIRMANTES_POR_DEFECTO = ["RECTOR", "SECRETARIO"]
const FUENTE_POR_DEFECTO = "MATRICULA"
const ESTADO_POR_DEFECTO: Record<string, string> = { MATRICULA: "1", FUNCIONARIO: "ACTIVO" }

export const fuenteDe = (opciones: OpcionesPlantillas | undefined, valor: string): FuenteDatos | undefined =>
  opciones?.fuentes.find((f) => f.valor === valor)

const estadosPorDefecto = (fuente: FuenteDatos | undefined) =>
  (fuente?.estados ?? []).map((e) => e.value).filter((v) => v === ESTADO_POR_DEFECTO[fuente?.valor ?? ""])

const obligatoriosPorDefecto = (fuente: FuenteDatos | undefined) => (fuente?.campos ?? []).filter((c) => c.principal).map((c) => c.etiqueta)

const toCampos = (campos: readonly CampoFuente[]): CampoDocumento[] => campos.map((c) => ({ etiqueta: c.etiqueta, obligatorio: c.principal }))

/** Lo que depende de la fuente: al elegirla se reinician los estados, los roles y los campos obligatorios. */
export const alCambiarFuente = (opciones: OpcionesPlantillas, valor: string) => {
  const fuente = fuenteDe(opciones, valor)
  return {
    general: { fuente: valor, estados: estadosPorDefecto(fuente), roles: (fuente?.roles ?? []).map((r) => r.id) },
    obligatorios: obligatoriosPorDefecto(fuente),
  }
}

const NIVELES_CREADO: { codigo: PestanaDocumento; nombre: string; admite: boolean }[] = [
  { codigo: "TEXTO", nombre: "Texto", admite: true },
  { codigo: "FIRMAS", nombre: "Firmas", admite: true },
  { codigo: "PRESENTACION", nombre: "Presentación", admite: true },
  { codigo: "NUMERACION", nombre: "Numeración", admite: false },
  { codigo: "OPCIONES", nombre: "Opciones", admite: false },
]

/** Documento nuevo (R.2.CRE.2) con los valores por defecto, con la misma forma del detalle para editarlo con el mismo formulario. */
export function plantillaNueva(opciones: OpcionesPlantillas): PlantillaDetalle {
  const fuente = fuenteDe(opciones, FUENTE_POR_DEFECTO) ?? opciones.fuentes[0]
  const firmantes = FIRMANTES_POR_DEFECTO.flatMap((valor, i): Firmante[] => {
    const cargo = opciones.cargos.find((c) => c.value === valor)
    return cargo ? [firmanteBase({ cargo: valor, nombre: cargo.label, origen: "ESTABLECIMIENTO", orden: i + 1 })] : []
  })
  return {
    id: null,
    nombre: "",
    modulo: "",
    origen: "CREADO",
    estado: "BORRADOR",
    ultimaModificacion: null,
    aplicaA: 0,
    conservan: 0,
    general: {
      salidas: ["PDF"],
      admiteExcel: false,
      tamanioPapel: PAPEL_POR_DEFECTO,
      orientacion: ORIENTACION_POR_DEFECTO,
      margenMm: MARGEN_POR_DEFECTO,
      encabezado: true,
      encabezadoEditable: false,
      pie: true,
      firmas: true,
      firmasFijas: false,
      codigoQr: true,
      admiteQr: true,
      fuente: fuente?.valor ?? "",
      fuenteEditable: true,
      dirigidaA: true,
      estados: estadosPorDefecto(fuente),
      roles: fuente?.roles ?? [],
    },
    texto: { admite: true, texto: "", provisional: false, campos: toCampos(fuente?.campos ?? []) },
    firmas: { maximo: 3, firmantes },
    presentacion: { admite: true, marcaAgua: null, marcaAguaNombre: null, modeloPredeterminado: null },
    opciones: { admite: false, opciones: [] },
    niveles: NIVELES_CREADO.map((n) => ({ ...n, encendido: n.admite, ayuda: n.admite ? null : `Este documento no tiene ${n.nombre}.`, ajustadoEn: 0 })),
  }
}

/** Firmante de la base: un cargo, o un origen sin cargo (Matrícula, Quien genera, Participantes del acta). */
export const firmanteBase = ({ cargo, nombre, origen, orden, cargoMostrado }: { cargo: string | null; nombre: string; origen: string; orden: number; cargoMostrado?: string }): Firmante => ({
  orden,
  cargo: cargo as Firmante["cargo"],
  cargoNombre: cargo ? nombre : null,
  origen,
  protegido: false,
  fkFuncionario: null,
  funcionario: null,
  cargoMostrado: cargoMostrado ?? nombre,
  sinFuncionario: false,
})

/** Con cargo, el origen sale del cargo (V830.15): el Responsable de grupo es el del grupo del estudiante; los demás, de Establecimiento. */
export const origenDeCargo = (cargo: string) => (cargo === "RESPONSABLE_GRUPO" ? "GRUPO_ESTUDIANTE" : "ESTABLECIMIENTO")

/** Estos orígenes exigen un cargo: no se ofrecen solos. */
const ORIGENES_CON_CARGO = ["ESTABLECIMIENTO", "GRUPO_ESTUDIANTE"]
export const origenesSinCargo = (opciones: OpcionesPlantillas) => opciones.origenesFirmante.filter((o) => !ORIGENES_CON_CARGO.includes(o.value))

const nivelesEncendidos = (niveles: readonly NivelPlantilla[]) =>
  Object.fromEntries(niveles.map((n) => [n.codigo, n.encendido])) as Record<PestanaDocumento, boolean>

export const borradorPlantilla = (d: PlantillaDetalle): BorradorPlantilla => ({
  general: {
    nombre: d.nombre,
    fuente: d.general.fuente,
    estados: d.general.estados,
    roles: d.general.roles.map((r) => r.id),
    dirigidaA: d.general.dirigidaA,
    codigoQr: d.general.codigoQr,
    estado: d.estado,
    salidas: d.general.salidas,
    tamanioPapel: d.general.tamanioPapel,
    orientacion: d.general.orientacion,
    margenMm: d.general.margenMm != null ? String(d.general.margenMm) : "",
    encabezado: d.general.encabezado,
    pie: d.general.pie,
    firmas: d.general.firmas,
  },
  texto: d.texto.texto,
  obligatorios: etiquetasObligatorias(d.texto.campos),
  firmas: ordenarFirmantes(d.firmas.firmantes),
  marcaAgua: { id: d.presentacion.marcaAgua, nombre: d.presentacion.marcaAguaNombre ?? "" },
  opciones: d.opciones.opciones.map((o) => ({ codigo: o.codigo, valor: o.valor })),
  niveles: nivelesEncendidos(d.niveles),
})

export const hayCambiosPlantilla = (inicial: BorradorPlantilla, actual: BorradorPlantilla) => JSON.stringify(inicial) !== JSON.stringify(actual)

/** Los campos que ofrece el texto: los del documento y, si se cambió la fuente, los de la fuente elegida. */
export function camposDelTexto(detalle: PlantillaDetalle, fuente: FuenteDatos | undefined): CampoDocumento[] {
  return fuente && fuente.valor !== detalle.general.fuente ? toCampos(fuente.campos) : detalle.texto.campos
}

/** Pestañas que el documento tiene; Firmas depende del interruptor de General. */
export const pestanasDePlantilla = (d: PlantillaDetalle, borrador: BorradorPlantilla): PestanaPlantilla[] =>
  PESTANAS_PLANTILLA.filter((p) => {
    if (p === "TEXTO") return d.texto.admite
    if (p === "FIRMAS") return borrador.general.firmas
    if (p === "PRESENTACION") return d.presentacion.admite
    if (p === "OPCIONES") return d.opciones.admite
    return true
  })

/** Niveles que se apagan (o Firmas al quitarla en General) y que algún establecimiento ajustó: piden confirmación. */
export function nivelesPorDescartar(d: PlantillaDetalle, borrador: BorradorPlantilla): NivelPlantilla[] {
  return d.niveles.filter((n) => {
    if (n.ajustadoEn === 0) return false
    const seApaga = n.encendido && !borrador.niveles[n.codigo]
    return seApaga || (n.codigo === "FIRMAS" && d.general.firmas && !borrador.general.firmas)
  })
}

export interface GrupoCampos {
  titulo: string | null
  campos: string[]
}

/**
 * Insertar campo agrupa los de la fuente y los Comunes (R.2.CRE.4). El back no manda el grupo, pero cierra las dos listas
 * con los mismos Comunes: son el final que comparten. Con un documento del sistema (sin fuente) va una sola lista.
 */
export function agruparCampos(campos: readonly string[], opciones: OpcionesPlantillas | undefined, valorFuente: string): GrupoCampos[] {
  const fuente = fuenteDe(opciones, valorFuente)
  const otra = opciones?.fuentes.find((f) => f.valor !== valorFuente)
  if (!fuente || !otra) return [{ titulo: null, campos: [...campos] }]
  const a = fuente.campos.map((c) => c.etiqueta)
  const b = otra.campos.map((c) => c.etiqueta)
  let iguales = 0
  while (iguales < Math.min(a.length, b.length) && a[a.length - 1 - iguales] === b[b.length - 1 - iguales]) iguales++
  const comunes = new Set(a.slice(a.length - iguales))
  return [
    { titulo: fuente.nombre, campos: campos.filter((c) => !comunes.has(c)) },
    { titulo: "Comunes", campos: campos.filter((c) => comunes.has(c)) },
  ].filter((g) => g.campos.length > 0)
}

/** «Rector(a) y Secretario(a): Establecimiento; Acudiente: Matrícula»: de dónde sale el nombre de cada firmante. */
export function resumenOrigenes(firmantes: readonly Firmante[], opciones: OpcionesPlantillas | undefined): string {
  const porOrigen = new Map<string, string[]>()
  for (const f of firmantes) {
    const origen = f.origen ?? ""
    porOrigen.set(origen, [...(porOrigen.get(origen) ?? []), f.cargoNombre ?? f.cargoMostrado])
  }
  return [...porOrigen].map(([origen, nombres]) => `${unirEtiquetas(nombres)}: ${opciones?.origenesFirmante.find((o) => o.value === origen)?.label ?? origen}`).join("; ")
}
