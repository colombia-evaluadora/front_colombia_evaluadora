import type {
  AvisoRow,
  ModeloRow,
  OpcionesPlantillasRow,
  PlantillaDetalleRow,
} from "@/features/configuracion-reportes/api/rows-plantillas"
import { ETIQUETA_CARGO_FIRMANTE, ETIQUETA_ORIGEN_FIRMANTE, ETIQUETA_PESTANA, PESTANAS_DOCUMENTO, type PestanaDocumento } from "@/features/configuracion-reportes/api/types"
import type { EstadoPlantilla, OrigenPlantilla } from "@/features/configuracion-reportes/api/types-plantillas"
import { definicionesDocumentosDb, definicionGeneral } from "@/mocks/db/configuracion-reportes/detalle-documentos"
import { documentosBaseDb } from "@/mocks/db/configuracion-reportes/documentos"

export const ESTABLECIMIENTOS_MOCK = 50

export interface FirmanteBaseMock {
  orden: number
  cargo: string | null
  origen: string
  cargo_mostrado: string
}

export interface PlantillaMock {
  pk: number
  codigo: string
  nombre: string
  modulo: string
  origen: OrigenPlantilla
  estado: EstadoPlantilla
  fecha: string | null
  general: {
    salidas: ("PDF" | "EXCEL")[]
    admite_excel: boolean
    tamanio_papel: string
    orientacion: string
    margen_mm: number
    encabezado: boolean
    pie: boolean
    firmas: boolean
    codigo_qr: boolean
    admite_qr: boolean
    fuente: string | null
    dirigida_a: boolean
    estados: string[]
    roles: number[]
  }
  activada: boolean
  generada: boolean
  texto: string | null
  campos: { etiqueta: string; obligatorio: boolean }[]
  firmasFijas: boolean
  firmantes: FirmanteBaseMock[]
  marcaAgua: number | null
  opciones: { codigo: string; etiqueta: string; enfoque: string | null; valor: boolean }[]
  admite: Record<PestanaDocumento, boolean>
  ajustable: Record<PestanaDocumento, boolean>
  /** Establecimientos que ajustaron cada nivel. */
  ajustes: Partial<Record<PestanaDocumento, number>>
}

const COMUNES = ["Establecimiento", "Código DANE", "Municipio", "Rector(a)", "Secretario(a)", "Fecha de expedición", "Dirigida a"]
export const CAMPOS_FUENTE: Record<string, string[]> = {
  MATRICULA: [
    "Estudiante",
    "Documento del estudiante",
    "Fecha de nacimiento",
    "Grado",
    "Nivel de enseñanza",
    "Grupo",
    "Jornada",
    "Sede",
    "Año",
    "Fecha de matrícula",
    "Estado de la matrícula",
    "Acudiente",
    "EPS",
    ...COMUNES,
  ],
  FUNCIONARIO: ["Funcionario", "Documento del funcionario", "Roles", "Sede", "Jornada", ...COMUNES],
}

export const ROLES_FUENTE: Record<string, { id: number; nombre: string }[]> = {
  MATRICULA: [
    { id: 7, nombre: "Administrador del establecimiento" },
    { id: 8, nombre: "Gestor administrativo" },
    { id: 9, nombre: "Supervisor de sede" },
  ],
  FUNCIONARIO: [
    { id: 7, nombre: "Administrador del establecimiento" },
    { id: 8, nombre: "Gestor administrativo" },
  ],
}

export const ESTADOS_FUENTE: Record<string, { valor: string; nombre: string }[]> = {
  MATRICULA: [
    { valor: "1", nombre: "Cursando" },
    { valor: "2", nombre: "Aprobado" },
    { valor: "4", nombre: "Retirado" },
  ],
  FUNCIONARIO: [
    { valor: "ACTIVO", nombre: "Activo" },
    { valor: "INACTIVO", nombre: "Inactivo" },
  ],
}

export const MODULO_FUENTE: Record<string, string> = { MATRICULA: "Cobertura Educativa", FUNCIONARIO: "Establecimiento" }

const lista = (pares: [string, string][]) => pares.map(([valor, nombre]) => ({ valor, nombre }))
export const PAPELES = lista([
  ["carta", "Carta"],
  ["oficio", "Oficio"],
  ["a4", "A4"],
  ["a5", "A5"],
  ["tarjeta", "Tarjeta"],
])
export const ORIENTACIONES = lista([
  ["VERTICAL", "Vertical"],
  ["HORIZONTAL", "Horizontal"],
])

const AJUSTES: Record<number, PlantillaMock["ajustes"]> = {
  1: { TEXTO: 12, FIRMAS: 4 },
  2: { TEXTO: 3 },
  4: { PRESENTACION: 5 },
  5: { OPCIONES: 27, FIRMAS: 6 },
}

const sinNiveles = (): Record<PestanaDocumento, boolean> => ({ TEXTO: false, FIRMAS: false, PRESENTACION: false, NUMERACION: false, OPCIONES: false })

const delSistema = (pk: number): PlantillaMock => {
  const base = documentosBaseDb.find((d) => d.pk === pk)!
  const def = definicionesDocumentosDb[pk] ?? definicionGeneral
  const admite = { ...sinNiveles(), ...Object.fromEntries(def.pestanas.map((p) => [p, true])) } as Record<PestanaDocumento, boolean>
  return {
    ...base,
    origen: "SISTEMA",
    estado: "ACTIVO",
    fecha: null,
    general: {
      salidas: ["PDF"],
      admite_excel: false,
      tamanio_papel: pk === 4 ? "tarjeta" : "a4",
      orientacion: "VERTICAL",
      margen_mm: 20,
      encabezado: true,
      pie: true,
      firmas: admite.FIRMAS,
      codigo_qr: pk === 1,
      admite_qr: pk === 1,
      fuente: null,
      dirigida_a: false,
      estados: [],
      roles: [],
    },
    activada: true,
    generada: true,
    texto: def.texto?.base ?? null,
    campos: (def.texto?.campos ?? []).map((c) => ({ ...c })),
    firmasFijas: Boolean(def.firmas?.fijas),
    firmantes: (def.firmas?.firmantes ?? []).map((f) => ({
      orden: f.orden,
      cargo: f.cargo,
      origen: f.cargo === "RESPONSABLE_GRUPO" ? "GRUPO_ESTUDIANTE" : "ESTABLECIMIENTO",
      cargo_mostrado: f.cargo_mostrado,
    })),
    marcaAgua: null,
    opciones: (def.opciones ?? []).map((o) => ({ codigo: o.codigo, etiqueta: o.etiqueta, enfoque: o.enfoque, valor: o.defecto })),
    admite,
    ajustable: { ...admite, ...(def.firmas?.fijas ? { FIRMAS: false } : {}) },
    ajustes: AJUSTES[pk] ?? {},
  }
}

/** Documento creado con los valores por defecto del back (V830.15). */
export function plantillaCreada(pk: number, nombre: string, fuente: string): PlantillaMock {
  const admite = { ...sinNiveles(), TEXTO: true, FIRMAS: true, PRESENTACION: true }
  return {
    pk,
    codigo: `CREADO_${pk}`,
    nombre,
    modulo: MODULO_FUENTE[fuente],
    origen: "CREADO",
    estado: "BORRADOR",
    fecha: new Date().toISOString().slice(0, 19),
    general: {
      salidas: ["PDF"],
      admite_excel: false,
      tamanio_papel: "a4",
      orientacion: "VERTICAL",
      margen_mm: 20,
      encabezado: true,
      pie: true,
      firmas: true,
      codigo_qr: true,
      admite_qr: true,
      fuente,
      dirigida_a: true,
      estados: [fuente === "MATRICULA" ? "1" : "ACTIVO"],
      roles: ROLES_FUENTE[fuente].map((r) => r.id),
    },
    activada: false,
    generada: false,
    texto: null,
    campos: CAMPOS_FUENTE[fuente].map((etiqueta, i) => ({ etiqueta, obligatorio: i === 0 })),
    firmasFijas: false,
    firmantes: [
      { orden: 1, cargo: "RECTOR", origen: "ESTABLECIMIENTO", cargo_mostrado: "Rector(a)" },
      { orden: 2, cargo: "SECRETARIO", origen: "ESTABLECIMIENTO", cargo_mostrado: "Secretario(a)" },
    ],
    marcaAgua: null,
    opciones: [],
    admite,
    ajustable: { ...admite },
    ajustes: {},
  }
}

const conductaBorrador = plantillaCreada(101, "Certificado de conducta", "MATRICULA")
const constanciaLaboral: PlantillaMock = {
  ...plantillaCreada(102, "Constancia laboral", "FUNCIONARIO"),
  estado: "ACTIVO",
  activada: true,
  generada: true,
  texto: "[Establecimiento] hace constar que [Funcionario], identificado(a) con [Documento del funcionario], labora en la sede [Sede].",
}
const pazYSalvo = plantillaCreada(103, "Paz y salvo", "MATRICULA")
pazYSalvo.estado = "ACTIVO"
pazYSalvo.activada = true
pazYSalvo.texto = "[Establecimiento] certifica que [Estudiante] se encuentra a paz y salvo por todo concepto en el año [Año]."
pazYSalvo.general.dirigida_a = false
pazYSalvo.general.estados = ["1", "4"]

// Activo, Dirigida a: Sí y con [Estudiante]: el modal de Generar en Matrícula se ve sin preparar datos (R.2.CRE.5).
const buenaConducta: PlantillaMock = {
  ...plantillaCreada(104, "Constancia de buena conducta", "MATRICULA"),
  estado: "ACTIVO",
  activada: true,
  fecha: "2027-02-15T10:30:00",
  texto: "El Rector(a) de [Establecimiento] hace constar que [Estudiante], identificado(a) con [Documento del estudiante], del grado [Grado], grupo [Grupo], ha observado buena conducta durante el año [Año].",
}

export const plantillasDb: PlantillaMock[] = [...documentosBaseDb.map((d) => delSistema(d.pk)), conductaBorrador, constanciaLaboral, pazYSalvo, buenaConducta]

/** Archivos subidos en la sesión del mock (`pk_tarchivo` → nombre). */
export const imagenesPlantillaDb: Record<number, string> = { 7001: "clasico.png", 7002: "moderno.png", 7003: "institucional.png", 7004: "horizontal.png" }

export const totalAjustes = (p: PlantillaMock) => Math.max(0, ...Object.values(p.ajustes))

export function filaDetalle(p: PlantillaMock): PlantillaDetalleRow {
  const g = p.general
  const fuente = g.fuente
  const tarjeta = g.tamanio_papel === "tarjeta"
  const niveles = PESTANAS_DOCUMENTO.map((codigo) => {
    const fijas = codigo === "FIRMAS" && p.firmasFijas
    const admite = (codigo === "FIRMAS" ? g.firmas : p.admite[codigo]) && !fijas
    const nombre = ETIQUETA_PESTANA[codigo]
    return {
      codigo,
      nombre,
      admite,
      encendido: admite && p.ajustable[codigo],
      ayuda: fijas ? "Firmas fijas: las define la plantilla base (Regla 3)." : admite ? null : `Este documento no tiene ${nombre}.`,
      ajustado_en: admite ? (p.ajustes[codigo] ?? 0) : 0,
    }
  })
  return {
    pk: p.pk,
    codigo: p.codigo,
    nombre: p.nombre,
    modulo: p.modulo,
    origen: p.origen,
    estado: p.estado,
    ultima_modificacion: p.fecha,
    aplica_a: ESTABLECIMIENTOS_MOCK,
    conservan: totalAjustes(p),
    puede_eliminar: p.origen === "CREADO" && !p.generada,
    general: {
      ...g,
      margen_mm: tarjeta ? null : g.margen_mm,
      encabezado_editable: false,
      firmas_fijas: p.firmasFijas,
      fuente_editable: p.origen === "CREADO" && !p.activada,
      roles: g.roles.map((id) => ({ id, nombre: ROLES_FUENTE[fuente ?? ""]?.find((r) => r.id === id)?.nombre ?? String(id) })),
    },
    texto: p.admite.TEXTO ? { admite: true, texto: p.texto, texto_provisional: false, campos: p.campos } : { admite: false },
    firmas: g.firmas
      ? {
          admite: true,
          fijas: p.firmasFijas,
          maximo: 3,
          firmantes: p.firmantes.map((f) => ({
            ...f,
            cargo_nombre: f.cargo ? ETIQUETA_CARGO_FIRMANTE[f.cargo as keyof typeof ETIQUETA_CARGO_FIRMANTE] : null,
            origen_nombre: ETIQUETA_ORIGEN_FIRMANTE[f.origen],
          })),
        }
      : { admite: false },
    presentacion: p.admite.PRESENTACION
      ? {
          admite: true,
          marca_agua: p.marcaAgua,
          marca_agua_nombre: p.marcaAgua != null ? imagenesPlantillaDb[p.marcaAgua] : null,
          requiere_modelo: modelosDb.some((m) => m.fk_documento === p.pk),
          modelo_predeterminado: modelosDb.find((m) => m.fk_documento === p.pk && m.predeterminado)?.nombre ?? null,
        }
      : { admite: false },
    numeracion: { admite: p.admite.NUMERACION },
    opciones: p.admite.OPCIONES ? { admite: true, opciones: p.opciones } : { admite: false },
    niveles,
  }
}

type ModeloMock = Omit<ModeloRow, "total_count" | "puede_inactivar" | "puede_eliminar" | "documento" | "archivo_nombre"> & { pk: number; fk_documento: number; en_uso: number }

export const modelosDb: ModeloMock[] = [
  { pk: 1, fk_documento: 8, nombre: "Clásico", predeterminado: true, en_uso: 41, estado: "ACTIVO", fk_archivo: 7001 },
  { pk: 2, fk_documento: 8, nombre: "Moderno", predeterminado: false, en_uso: 9, estado: "ACTIVO", fk_archivo: 7002 },
  { pk: 3, fk_documento: 3, nombre: "Institucional", predeterminado: true, en_uso: 50, estado: "ACTIVO", fk_archivo: 7003 },
  { pk: 4, fk_documento: 4, nombre: "Horizontal", predeterminado: true, en_uso: 38, estado: "ACTIVO", fk_archivo: 7004 },
  { pk: 5, fk_documento: 8, nombre: "Antiguo", predeterminado: false, en_uso: 0, estado: "INACTIVO", fk_archivo: 7001 },
]

export const filaModelo = (m: ModeloMock): ModeloRow => ({
  ...m,
  documento: documentosBaseDb.find((d) => d.pk === m.fk_documento)?.nombre ?? "",
  archivo_nombre: imagenesPlantillaDb[Number(m.fk_archivo)] ?? null,
  puede_inactivar: m.estado === "ACTIVO" && !m.predeterminado,
  puede_eliminar: m.en_uso === 0 && !m.predeterminado,
})

type AvisoMock = Omit<AvisoRow, "total_count" | "modificado" | "canal" | "campos"> & { pk: number; campos: string[]; original: { asunto: string; texto: string } }

const aviso = (pk: number, codigo: string, nombre: string, destinatario: string, propios: string[], asunto: string, cuerpo: string): AvisoMock => {
  const texto = `Estimado(a) [Destinatario]:\n\n${cuerpo}`
  return { pk, codigo, nombre, destinatario, campos: ["Año", "Establecimiento", "Destinatario", ...propios], asunto, texto, ultima_modificacion: null, original: { asunto, texto } }
}

/** Los ocho avisos de la Evaluación del Desempeño con los textos de V830.12. */
export const avisosDb: AvisoMock[] = [
  aviso(1, "APERTURA_CICLO", "Apertura del ciclo", "Evaluadores y evaluados", ["Fecha límite"], "Se abrió el ciclo de evaluación [Año]", "Se abrió el ciclo de evaluación del desempeño [Año] en [Establecimiento]. El cronograma termina el [Fecha límite].\n\nConsulte las etapas en la plataforma."),
  aviso(2, "INICIO_VALORACION_FINAL", "Inicio de la valoración final", "Evaluador", ["Fecha límite", "Cantidad"], "Tiene [Cantidad] evaluaciones por valorar", "Está abierta la valoración final de la evaluación del desempeño [Año] en [Establecimiento]. Evaluaciones por valorar: [Cantidad]. La etapa termina el [Fecha límite]."),
  aviso(3, "CITACION_NOTIFICACION", "Citación a la notificación", "Evaluado", ["Fecha", "Hora", "Lugar"], "Citación para notificarle su evaluación", "Lo(a) citamos a la notificación personal de su evaluación de desempeño del año [Año] en [Establecimiento], el [Fecha] a las [Hora], en [Lugar].\n\nEste correo no incluye el resultado."),
  aviso(4, "NOTIFICACION_ELECTRONICA", "Notificación electrónica", "Evaluado", ["Fecha", "Enlace"], "Su evaluación de desempeño [Año] está disponible", "El [Fecha] se registró la notificación electrónica de su evaluación de desempeño del año [Año] en [Establecimiento]. Para consultarla ingrese con el siguiente enlace: [Enlace]\n\nEste correo no incluye el resultado."),
  aviso(5, "RECURSO_PRESENTADO", "Recurso presentado", "Evaluador o Superior jerárquico", ["Fecha límite", "Tipo de recurso"], "Se presentó un recurso de [Tipo de recurso]", "Hay un recurso de [Tipo de recurso] por resolver en la evaluación del desempeño [Año] de [Establecimiento]. El plazo para resolverlo vence el [Fecha límite]."),
  aviso(6, "RECURSO_RESUELTO", "Recurso resuelto", "Evaluado", [], "Hay una decisión sobre su recurso", "Se resolvió el recurso que presentó en la evaluación del desempeño [Año] de [Establecimiento]. Consulte la decisión en la plataforma."),
  aviso(7, "SOLICITUD_EVALUADOR", "Solicitud sobre el evaluador", "Superior jerárquico; luego evaluado y evaluador", [], "Novedad en una solicitud sobre el evaluador", "Hay una solicitud o una decisión sobre el evaluador en la evaluación del desempeño [Año] de [Establecimiento]. Consúltela en la plataforma."),
  aviso(8, "EVALUACION_SOLICITADA", "Evaluación solicitada por el evaluado", "Evaluador y Superior jerárquico", [], "Un evaluado solicitó su evaluación", "Un evaluado de [Establecimiento] solicitó su evaluación del desempeño [Año] porque venció la etapa de valoración sin hacerse."),
]

export const filaAviso = ({ original, ...a }: AvisoMock): AvisoRow => ({
  ...a,
  canal: "Correo y campana",
  modificado: a.asunto !== original.asunto || a.texto !== original.texto,
})

export const filaOpcionesPlantillas = (): OpcionesPlantillasRow => ({
  modulos: [...new Set(plantillasDb.map((p) => p.modulo))].sort((a, b) => a.localeCompare(b, "es")),
  tamanios_papel: PAPELES,
  orientaciones: ORIENTACIONES,
  cargos: Object.entries(ETIQUETA_CARGO_FIRMANTE).map(([valor, nombre]) => ({ valor, nombre })),
  origenes_firmante: Object.entries(ETIQUETA_ORIGEN_FIRMANTE).map(([valor, nombre]) => ({ valor, nombre })),
  fuentes: [
    { valor: "MATRICULA", nombre: "Matrícula" },
    { valor: "FUNCIONARIO", nombre: "Funcionario" },
  ].map((f) => ({
    ...f,
    campos: CAMPOS_FUENTE[f.valor].map((etiqueta, i) => ({ etiqueta, principal: i === 0 })),
    estados: ESTADOS_FUENTE[f.valor],
    roles: ROLES_FUENTE[f.valor],
  })),
  documentos_modelo: documentosBaseDb.filter((d) => [3, 4, 8].includes(d.pk)).map((d) => ({ id: d.pk, nombre: d.nombre })),
})
