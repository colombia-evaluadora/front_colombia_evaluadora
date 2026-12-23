import { delay, http, HttpResponse, type DefaultBodyType, type StrictRequest } from "msw"

import { PESTANAS_DOCUMENTO, type PestanaDocumento } from "@/features/configuracion-reportes/api/types"
import { findUserByToken } from "@/mocks/db/auth"
import {
  avisosDb,
  CAMPOS_FUENTE,
  filaAviso,
  filaDetalle,
  filaModelo,
  filaOpcionesPlantillas,
  imagenesPlantillaDb,
  modelosDb,
  MODULO_FUENTE,
  plantillaCreada,
  plantillasDb,
  totalAjustes,
  type PlantillaMock,
} from "@/mocks/db/configuracion-reportes/plantillas-base"
import { error, jsonbDelCuerpo, rows, sinTildes } from "@/mocks/handlers/configuracion-reportes-helpers"

/**
 * Configuración de reportes › Plantillas base (sso V830.13 a V830.17): documentos, avisos por correo, modelos gráficos, imágenes
 * y documentos creados, con las validaciones y los mensajes del back. Solo el Superadministrador, salvo generar un documento.
 */
const API = "*/api/eval-col/configuracion-reportes"
const BASE = `${API}/plantillas-base`
const AVISOS = `${API}/avisos-correo`
const MODELOS = `${API}/modelos-graficos`
const MAX_IMAGEN_BYTES = 2 * 1024 * 1024
const RESERVADOS = /(nivel|calificacion|puntaje|puntuacion|nota|valoracion|resultado|competencia|compromiso|evidencia|protocolo)/

const sinPermiso = (request: StrictRequest<DefaultBodyType>) => {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  const usuario = findUserByToken(token)
  return usuario && !usuario.roles.includes("CEVAL-SUPER_ADMINISTRADOR") ? error("No tiene permiso sobre Plantillas base.", 403) : null
}

const camposDe = (texto: string) => [...texto.matchAll(/\[([^[\]]{1,60})\]/g)].map((m) => m[1])
const booleano = (valor: string | null) => (valor == null ? null : valor === "true")
const ahora = () => new Date().toISOString().slice(0, 19)
const paginar = <T>(lista: T[], url: URL) => {
  const page = Number(url.searchParams.get("PAGE") ?? 0)
  const size = Number(url.searchParams.get("SIZE") ?? 50)
  return lista.slice(page * size, page * size + size)
}

type General = Record<string, unknown>

interface GuardarBody {
  GENERAL?: General | null
  TEXTO?: string | null
  OBLIGATORIOS?: string[] | null
  FIRMAS?: { CARGO?: string; ORIGEN?: string; CARGO_MOSTRADO?: string; ORDEN?: number }[] | null
  PRESENTACION?: { MARCA_AGUA?: number | null } | null
  OPCIONES?: { CODIGO: string; VALOR: boolean }[] | null
  NIVELES?: Partial<Record<PestanaDocumento, boolean>> | null
  CONFIRMAR?: boolean | null
}

const leerCuerpo = async (request: StrictRequest<DefaultBodyType>): Promise<GuardarBody> => {
  const crudo = (await request.json()) as Record<keyof GuardarBody, unknown>
  return {
    GENERAL: jsonbDelCuerpo(crudo.GENERAL),
    TEXTO: crudo.TEXTO as string | null | undefined,
    OBLIGATORIOS: jsonbDelCuerpo(crudo.OBLIGATORIOS),
    FIRMAS: jsonbDelCuerpo(crudo.FIRMAS),
    PRESENTACION: jsonbDelCuerpo(crudo.PRESENTACION),
    OPCIONES: jsonbDelCuerpo(crudo.OPCIONES),
    NIVELES: jsonbDelCuerpo(crudo.NIVELES),
    CONFIRMAR: crudo.CONFIRMAR as boolean | null | undefined,
  }
}

class Rechazo extends Error {
  readonly status: number
  constructor(mensaje: string, status = 400) {
    super(mensaje)
    this.status = status
  }
}

function aplicarGeneral(p: PlantillaMock, g: General, confirmar: boolean) {
  if ("NOMBRE" in g && p.origen === "CREADO") {
    const nombre = String(g.NOMBRE ?? "").trim()
    if (nombre.length < 3 || nombre.length > 80) throw new Rechazo("El nombre debe tener entre 3 y 80 caracteres.")
    if (plantillasDb.some((x) => x.pk !== p.pk && x.nombre.toLowerCase() === nombre.toLowerCase())) throw new Rechazo(`Ya existe un documento llamado "${nombre}".`, 409)
    p.nombre = nombre
  }
  if ("FUENTE" in g && g.FUENTE !== p.general.fuente) {
    if (p.activada) throw new Rechazo("La fuente de datos no se cambia después de activar el documento.")
    const fuente = String(g.FUENTE)
    p.general.fuente = fuente
    p.modulo = MODULO_FUENTE[fuente]
    p.campos = CAMPOS_FUENTE[fuente].map((etiqueta, i) => ({ etiqueta, obligatorio: i === 0 }))
  }
  if ("ESTADOS" in g) {
    if ((g.ESTADOS as string[]).length === 0) throw new Rechazo("Elija al menos un estado en que se genera el documento.")
    p.general.estados = g.ESTADOS as string[]
  }
  if ("ROLES" in g) {
    if ((g.ROLES as number[]).length === 0) throw new Rechazo("Elija al menos un rol que genera el documento.")
    p.general.roles = g.ROLES as number[]
  }
  const salidas = (g.SALIDAS as PlantillaMock["general"]["salidas"] | undefined) ?? p.general.salidas
  if (salidas.length === 0) throw new Rechazo("Elija al menos una salida.")
  if (salidas.includes("EXCEL") && !p.general.admite_excel) throw new Rechazo("Excel solo se admite en listados y reportes de datos.")
  const margen = Number(g.MARGEN_MM ?? p.general.margen_mm)
  if (margen < 5 || margen > 40) throw new Rechazo("El margen debe estar entre 5 y 40 mm.")
  const firmas = (g.FIRMAS as boolean | undefined) ?? p.general.firmas
  if (!firmas && p.firmasFijas) throw new Rechazo(`Las firmas de "${p.nombre}" son fijas: el documento siempre las lleva.`)
  if (p.general.firmas && !firmas) descartar(p, "FIRMAS", confirmar)
  Object.assign(p.general, {
    salidas,
    margen_mm: margen,
    firmas,
    tamanio_papel: g.TAMANIO_PAPEL ?? p.general.tamanio_papel,
    orientacion: g.ORIENTACION ?? p.general.orientacion,
    encabezado: g.ENCABEZADO ?? p.general.encabezado,
    pie: g.PIE ?? p.general.pie,
    codigo_qr: g.CODIGO_QR ?? p.general.codigo_qr,
    dirigida_a: g.DIRIGIDA_A ?? p.general.dirigida_a,
  })
}

const NOMBRE_NIVEL: Record<PestanaDocumento, string> = { TEXTO: "Texto", FIRMAS: "Firmas", PRESENTACION: "Presentación", NUMERACION: "Numeración", OPCIONES: "Opciones" }

function descartar(p: PlantillaMock, nivel: PestanaDocumento, confirmar: boolean) {
  const n = p.ajustes[nivel] ?? 0
  if (n > 0 && !confirmar) {
    const quien = n === 1 ? "1 establecimiento ajustó" : `${n} establecimientos ajustaron`
    throw new Rechazo(`${quien} ${NOMBRE_NIVEL[nivel]} de este documento. Al apagarla, sus ajustes se descartan y usarán la base.`, 409)
  }
  delete p.ajustes[nivel]
}

function aplicarTexto(p: PlantillaMock, body: GuardarBody) {
  const conocidos = new Set(p.campos.map((c) => c.etiqueta))
  const ajeno = [...(body.OBLIGATORIOS ?? []), ...camposDe(body.TEXTO ?? "")].find((c) => !conocidos.has(c))
  if (ajeno) throw new Rechazo(`El campo [${ajeno}] no está disponible en este documento.`)
  if (body.OBLIGATORIOS) p.campos = p.campos.map((c) => ({ ...c, obligatorio: body.OBLIGATORIOS!.includes(c.etiqueta) }))
  if (body.TEXTO != null) {
    if (body.TEXTO.trim().length < 20 || body.TEXTO.length > 2000) throw new Rechazo("El texto debe tener entre 20 y 2000 caracteres.")
    p.texto = body.TEXTO
  }
  if (p.origen === "SISTEMA") exigirObligatorios(p)
}

function exigirObligatorios(p: PlantillaMock) {
  const falta = p.campos.find((c) => c.obligatorio && !(p.texto ?? "").includes(`[${c.etiqueta}]`))
  if (falta) throw new Rechazo(`El texto debe incluir el campo [${falta.etiqueta}].`)
}

function aplicarEstado(p: PlantillaMock, estado: unknown) {
  if (estado != null) p.estado = estado as PlantillaMock["estado"]
  if (p.estado !== "ACTIVO") return
  if (p.origen === "CREADO") {
    const principal = CAMPOS_FUENTE[p.general.fuente ?? "MATRICULA"][0]
    const listo = (p.texto ?? "").includes(`[${principal}]`) && p.campos.some((c) => c.obligatorio && c.etiqueta === principal)
    if (!listo) throw new Rechazo(`Para activar el documento, el texto debe incluir el campo ${principal}.`)
  }
  if (p.admite.TEXTO) exigirObligatorios(p)
  p.activada = true
}

/** Guarda sobre una copia: si algo se rechaza, no queda nada a medias, como la transacción del back. */
function guardar(original: PlantillaMock, body: GuardarBody): PlantillaMock {
  const p = structuredClone(original)
  const confirmar = Boolean(body.CONFIRMAR)
  if (body.GENERAL) aplicarGeneral(p, body.GENERAL, confirmar)
  if (body.TEXTO != null || body.OBLIGATORIOS) aplicarTexto(p, body)
  if (body.FIRMAS) {
    if (body.FIRMAS.length > 3) throw new Rechazo("Un documento admite hasta 3 firmantes.")
    p.firmantes = body.FIRMAS.map((f) => ({
      orden: Number(f.ORDEN),
      cargo: f.CARGO ?? null,
      origen: f.CARGO ? (f.CARGO === "RESPONSABLE_GRUPO" ? "GRUPO_ESTUDIANTE" : "ESTABLECIMIENTO") : (f.ORIGEN ?? ""),
      cargo_mostrado: f.CARGO_MOSTRADO ?? "",
    }))
  }
  if (body.PRESENTACION) {
    const marca = body.PRESENTACION.MARCA_AGUA ?? null
    if (marca != null && !(marca in imagenesPlantillaDb)) throw new Rechazo("El archivo de la marca de agua no se encontró; vuelva a cargarlo.")
    p.marcaAgua = marca
  }
  for (const o of body.OPCIONES ?? []) p.opciones = p.opciones.map((x) => (x.codigo === o.CODIGO ? { ...x, valor: o.VALOR } : x))
  for (const nivel of PESTANAS_DOCUMENTO) {
    const valor = body.NIVELES?.[nivel]
    if (valor == null || valor === p.ajustable[nivel]) continue
    if (valor && !p.admite[nivel]) throw new Rechazo(`Este documento no tiene ${NOMBRE_NIVEL[nivel]}.`)
    if (!valor) descartar(p, nivel, confirmar)
    p.ajustable[nivel] = valor
  }
  aplicarEstado(p, body.GENERAL?.ESTADO)
  p.fecha = ahora()
  return p
}

const responder = (accion: () => Response) => {
  try {
    return accion()
  } catch (e) {
    if (e instanceof Rechazo) return error(e.message, e.status)
    throw e
  }
}

const nivelesDe = (p: PlantillaMock) =>
  PESTANAS_DOCUMENTO.filter((n) => p.admite[n] && p.ajustable[n] && !(n === "FIRMAS" && (p.firmasFijas || !p.general.firmas))).map((n) => NOMBRE_NIVEL[n])

const CLAVE_ORDEN: Record<string, (p: PlantillaMock) => string | number> = {
  DOCUMENTO: (p) => sinTildes(p.nombre),
  MODULO: (p) => sinTildes(p.modulo),
  ORIGEN: (p) => p.origen,
  AJUSTADO_EN: totalAjustes,
}

const documentos = [
  http.get(BASE, async ({ request }) => {
    await delay(120)
    const negado = sinPermiso(request)
    if (negado) return negado
    const url = new URL(request.url)
    const filtro = (clave: string) => url.searchParams.get(clave)
    const q = sinTildes(filtro("Q") ?? "")
    const clave = CLAVE_ORDEN[filtro("ORDEN") ?? ""]
    const sentido = filtro("DESC") === "true" ? -1 : 1
    const lista = plantillasDb
      .filter((p) => !q || sinTildes(p.nombre).includes(q))
      .filter((p) => !filtro("MODULO") || p.modulo === filtro("MODULO"))
      .filter((p) => !filtro("ORIGEN") || p.origen === filtro("ORIGEN"))
      .filter((p) => !filtro("ESTADO") || p.estado === filtro("ESTADO"))
    if (clave) lista.sort((a, b) => (clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : 0) * sentido)
    return rows(
      paginar(lista, url).map((p) => ({
        pk: p.pk,
        codigo: p.codigo,
        nombre: p.nombre,
        modulo: p.modulo,
        origen: p.origen,
        estado: p.estado,
        niveles: nivelesDe(p),
        firmas_fijas: p.firmasFijas,
        ajustado_en: totalAjustes(p),
        ultima_modificacion: p.fecha,
        puede_activar: p.origen === "CREADO" && p.estado !== "ACTIVO",
        puede_eliminar: p.origen === "CREADO" && !p.generada,
        total_count: lista.length,
      })),
    )
  }),

  http.get(`${BASE}/opciones`, async ({ request }) => {
    await delay(80)
    return sinPermiso(request) ?? rows([filaOpcionesPlantillas()])
  }),

  http.get(`${BASE}/:id`, async ({ params, request }) => {
    await delay(120)
    const negado = sinPermiso(request)
    if (negado) return negado
    const p = plantillasDb.find((x) => x.pk === Number(params.id))
    return p ? rows([filaDetalle(p)]) : error("El documento no existe", 404)
  }),

  http.post(BASE, async ({ request }) => {
    await delay(200)
    const negado = sinPermiso(request)
    if (negado) return negado
    const body = await leerCuerpo(request)
    const g: General = body.GENERAL ?? {}
    if (!(String(g.FUENTE) in CAMPOS_FUENTE)) return error("Elija la fuente de datos.")
    return responder(() => {
      const pk = Math.max(...plantillasDb.map((p) => p.pk)) + 1
      const nueva = guardar(plantillaCreada(pk, "", String(g.FUENTE)), { ...body, GENERAL: { NOMBRE: "", ...g } })
      plantillasDb.push(nueva)
      return rows([filaDetalle(nueva)])
    })
  }),

  http.put(`${BASE}/:id`, async ({ params, request }) => {
    await delay(200)
    const negado = sinPermiso(request)
    if (negado) return negado
    const i = plantillasDb.findIndex((x) => x.pk === Number(params.id))
    if (i < 0) return error("El documento no existe", 404)
    const { CONFIRMAR, ...secciones } = await leerCuerpo(request)
    if (Object.values(secciones).every((s) => s == null)) return error("No hay cambios para guardar.")
    return responder(() => {
      plantillasDb[i] = guardar(plantillasDb[i], { ...secciones, CONFIRMAR })
      return rows([filaDetalle(plantillasDb[i])])
    })
  }),

  http.patch(`${BASE}/:id/eliminar`, async ({ params, request }) => {
    await delay(150)
    const negado = sinPermiso(request)
    if (negado) return negado
    const i = plantillasDb.findIndex((x) => x.pk === Number(params.id))
    const p = plantillasDb[i]
    if (!p) return error("El documento no existe", 404)
    if (p.origen !== "CREADO") return error(`"${p.nombre}" es un documento del sistema: no se elimina.`)
    if (p.generada) return error(`"${p.nombre}" ya se generó: no se elimina, se inactiva.`, 409)
    plantillasDb.splice(i, 1)
    return rows([{ pk: p.pk }])
  }),

  http.post("*/api/files/eval-col/configuracion-reportes/plantillas-base/imagen", async ({ request }) => {
    await delay(150)
    const archivo = (await request.formData()).get("ARCHIVO")
    if (!(archivo instanceof File)) return error("Adjunte el archivo en el campo ARCHIVO.")
    if (!archivo.name.toLowerCase().endsWith(".png")) return error("El archivo de la imagen debe ser un PNG.")
    if (archivo.size > MAX_IMAGEN_BYTES) return error("El archivo de la imagen no puede pesar más de 2 MB.")
    const pk = Math.max(...Object.keys(imagenesPlantillaDb).map(Number)) + 1
    imagenesPlantillaDb[pk] = archivo.name
    return rows([{ pk_tarchivo: pk }])
  }),
]

/** Regla 15 y longitudes (V830.14); null si se puede guardar. */
function validarAviso(campos: string[], asunto: string, texto: string): string | null {
  if (asunto.trim().length < 5 || asunto.length > 120) return "El asunto debe tener entre 5 y 120 caracteres."
  if (texto.trim().length < 20 || texto.length > 1000) return "El texto debe tener entre 20 y 1000 caracteres."
  const ajenos = camposDe(`${asunto} ${texto}`).filter((c) => !campos.includes(c))
  if (ajenos.some((c) => RESERVADOS.test(sinTildes(c)))) return "El texto no puede incluir datos de la evaluación."
  return ajenos.length > 0 ? `El campo [${ajenos[0]}] no está disponible en este aviso.` : null
}

const EJEMPLO: Record<string, string> = {
  Año: "2027",
  Establecimiento: "Establecimiento de ejemplo",
  Destinatario: "Funcionario de ejemplo",
  "Fecha límite": "30/10/2027",
  Fecha: "15/10/2027",
  Hora: "10:00",
  Lugar: "Rectoría",
  "Tipo de recurso": "reposición",
  Cantidad: "12",
  Enlace: "(enlace a la plataforma)",
}
const resolver = (texto: string) => texto.replace(/\[([^[\]]+)\]/g, (todo, campo: string) => EJEMPLO[campo] ?? todo)

interface AvisoBody {
  ASUNTO?: string
  TEXTO?: string
}

const avisos = [
  http.get(AVISOS, async ({ request }) => {
    await delay(100)
    const negado = sinPermiso(request)
    if (negado) return negado
    const url = new URL(request.url)
    const q = sinTildes(url.searchParams.get("Q") ?? "")
    const destinatario = url.searchParams.get("DESTINATARIO")
    const lista = avisosDb.filter((a) => (!q || sinTildes(`${a.nombre} ${a.asunto}`).includes(q)) && (!destinatario || a.destinatario === destinatario))
    return rows(lista.map((a) => ({ ...filaAviso(a), total_count: lista.length })))
  }),

  http.get(`${AVISOS}/:id`, async ({ params, request }) => {
    await delay(100)
    const negado = sinPermiso(request)
    if (negado) return negado
    const a = avisosDb.find((x) => x.pk === Number(params.id))
    return a ? rows([filaAviso(a)]) : error("El aviso no existe", 404)
  }),

  http.put(`${AVISOS}/:id`, async ({ params, request }) => {
    await delay(150)
    const a = avisosDb.find((x) => x.pk === Number(params.id))
    if (!a) return error("El aviso no existe", 404)
    const { ASUNTO = "", TEXTO = "" } = (await request.json()) as AvisoBody
    const rechazo = validarAviso(a.campos, ASUNTO, TEXTO)
    if (rechazo) return error(rechazo)
    Object.assign(a, { asunto: ASUNTO.trim(), texto: TEXTO, ultima_modificacion: ahora() })
    return rows([filaAviso(a)])
  }),

  http.post(`${AVISOS}/:id/restablecer`, async ({ params }) => {
    await delay(150)
    const a = avisosDb.find((x) => x.pk === Number(params.id))
    if (!a) return error("El aviso no existe", 404)
    Object.assign(a, a.original, { ultima_modificacion: ahora() })
    return rows([filaAviso(a)])
  }),

  http.post(`${AVISOS}/:id/vista-previa`, async ({ params, request }) => {
    await delay(120)
    const a = avisosDb.find((x) => x.pk === Number(params.id))
    if (!a) return error("El aviso no existe", 404)
    const { ASUNTO = a.asunto, TEXTO = a.texto } = (await request.json()) as AvisoBody
    const rechazo = validarAviso(a.campos, ASUNTO, TEXTO)
    return rechazo ? error(rechazo) : rows([{ asunto: resolver(ASUNTO), texto: resolver(TEXTO) }])
  }),
]

interface ModeloBody {
  DOCUMENTO?: number
  NOMBRE?: string
  ARCHIVO?: number
  PREDETERMINADO?: boolean
  ESTADO?: "ACTIVO" | "INACTIVO"
}

function guardarModelo(pk: number | null, body: ModeloBody) {
  const previo = modelosDb.find((m) => m.pk === pk)
  const fk_documento = previo?.fk_documento ?? Number(body.DOCUMENTO)
  const nombre = (body.NOMBRE ?? previo?.nombre ?? "").trim()
  const estado = body.ESTADO ?? previo?.estado ?? "ACTIVO"
  const predeterminado = body.PREDETERMINADO ?? previo?.predeterminado ?? false
  if (nombre.length < 3 || nombre.length > 60) throw new Rechazo("El nombre del modelo debe tener entre 3 y 60 caracteres.")
  const hermanos = modelosDb.filter((m) => m.fk_documento === fk_documento && m.pk !== pk)
  if (hermanos.some((m) => m.nombre.toLowerCase() === nombre.toLowerCase())) throw new Rechazo(`El documento ya tiene un modelo llamado "${nombre}".`, 409)
  if (!previo && body.ARCHIVO == null) throw new Rechazo("Cargue el diseño del modelo.")
  if (predeterminado && estado === "INACTIVO") {
    throw new Rechazo("El modelo predeterminado debe estar Activo: marque otro como predeterminado antes de inactivarlo.")
  }
  if (previo?.predeterminado && !predeterminado) throw new Rechazo("El documento necesita un modelo predeterminado: marque otro y este deja de serlo.")
  if (predeterminado) for (const m of hermanos) m.predeterminado = false
  const guardado = {
    pk: previo?.pk ?? Math.max(...modelosDb.map((m) => m.pk)) + 1,
    fk_documento,
    nombre,
    estado,
    predeterminado,
    en_uso: previo?.en_uso ?? 0,
    fk_archivo: body.ARCHIVO ?? previo?.fk_archivo ?? null,
  }
  if (previo) Object.assign(previo, guardado)
  else modelosDb.push(guardado)
  return rows([filaModelo(guardado)])
}

const modelos = [
  http.get(MODELOS, async ({ request }) => {
    await delay(120)
    const negado = sinPermiso(request)
    if (negado) return negado
    const url = new URL(request.url)
    const q = sinTildes(url.searchParams.get("Q") ?? "")
    const estado = url.searchParams.get("ESTADO")
    const predeterminado = booleano(url.searchParams.get("PREDETERMINADO"))
    const enUso = booleano(url.searchParams.get("EN_USO"))
    const lista = modelosDb
      .map(filaModelo)
      .filter((m) => !q || sinTildes(`${m.documento} ${m.nombre}`).includes(q))
      .filter((m) => !estado || m.estado === estado)
      .filter((m) => predeterminado == null || m.predeterminado === predeterminado)
      .filter((m) => enUso == null || Number(m.en_uso) > 0 === enUso)
    return rows(paginar(lista, url).map((m) => ({ ...m, total_count: lista.length })))
  }),

  http.post(MODELOS, async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as ModeloBody
    return responder(() => guardarModelo(null, body))
  }),

  http.put(`${MODELOS}/:id`, async ({ params, request }) => {
    await delay(150)
    const pk = Number(params.id)
    if (!modelosDb.some((m) => m.pk === pk)) return error("El modelo gráfico no existe", 404)
    const body = (await request.json()) as ModeloBody
    return responder(() => guardarModelo(pk, body))
  }),

  http.patch(`${MODELOS}/:id/eliminar`, async ({ params }) => {
    await delay(150)
    const i = modelosDb.findIndex((m) => m.pk === Number(params.id))
    const m = modelosDb[i]
    if (!m) return error("El modelo gráfico no existe", 404)
    if (m.predeterminado) return error(`"${m.nombre}" es el modelo predeterminado: marque otro antes de eliminarlo.`, 409)
    if (m.en_uso > 0) return error("Eliminar solo si ningún establecimiento lo usa; mientras tanto se inactiva.", 409)
    modelosDb.splice(i, 1)
    return rows([{ pk: m.pk }])
  }),
]

const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"

const NOMBRE_ESTADO_MATRICULA: Record<string, string> = { "1": "Cursando", "4": "Retirado" }

const creados = [
  http.get(`${API}/documentos-creados`, async ({ request }) => {
    await delay(80)
    const fuente = new URL(request.url).searchParams.get("FUENTE")
    const lista = plantillasDb.filter((p) => p.origen === "CREADO" && p.estado === "ACTIVO" && p.general.fuente === fuente)
    return rows(
      lista.map((p) => ({
        pk: p.pk,
        nombre: p.nombre,
        accion: `Generar ${/[a-zñáéíóú]/.test(p.nombre.charAt(1)) ? p.nombre.charAt(0).toLowerCase() : p.nombre.charAt(0)}${p.nombre.slice(1)}`,
        dirigida_a: p.general.dirigida_a,
        // Matrícula: el back manda el nombre del estado, el mismo que trae la fila del listado.
        estados: p.general.estados.map((e) => NOMBRE_ESTADO_MATRICULA[e] ?? e),
      })),
    )
  }),

  // Antes del genérico de `handlers/reportes.ts` (primer match gana).
  http.post("*/api/reportes/documento-creado", async ({ request }) => {
    await delay(300)
    const { filters } = (await request.json()) as { filters: { ID: number } }
    const p = plantillasDb.find((x) => x.pk === Number(filters.ID))
    if (!p || p.estado !== "ACTIVO") {
      // 409, como el reporting-service real (ReportService): el front lo muestra con el modal de P.10.
      return error(`${p?.nombre ?? "El documento"} no está configurado. Pida al Superadministrador que lo registre y lo active en Configuración de Reportes.`, 409)
    }
    p.generada = true
    return new HttpResponse(new Blob([PDF], { type: "application/pdf" }), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="documento.pdf"', "X-Report-Rows": "1" },
    })
  }),
]

export const configuracionReportesPlantillasHandlers = [...documentos, ...avisos, ...modelos, ...creados]
