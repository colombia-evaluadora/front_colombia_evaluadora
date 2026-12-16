import { delay, http } from "msw"

import type { DocumentoDetalleRow, FuncionarioOpcionRow } from "@/features/configuracion-reportes/api/rows"
import { ETIQUETA_CARGO_FIRMANTE } from "@/features/configuracion-reportes/api/types"
import { findUserByToken } from "@/mocks/db/auth"
import { ajustesDb, documentosBaseDb } from "@/mocks/db/configuracion-reportes/documentos"
import {
  ajustesDetalleDb,
  definicionesDocumentosDb,
  definicionGeneral,
  FUNCIONARIO_POR_CARGO,
  funcionariosDocumentosDb,
  type AjusteDetalleMock,
  type DefinicionDocumentoMock,
  type EncargadoMock,
  type FirmanteMock,
} from "@/mocks/db/configuracion-reportes/detalle-documentos"
import { error, jsonbDelCuerpo, rows, sinTildes } from "@/mocks/handlers/configuracion-reportes-helpers"
import {
  aplicarPestanas,
  configuracionReportesPestanasHandlers,
  filaNumeracion,
  filaOpciones,
  filaPresentacion,
  validarPestanasGuardar,
  type PestanasBody,
} from "@/mocks/handlers/configuracion-reportes-pestanas"

/**
 * Configuración de reportes › Documentos: detalle, guardar y funcionarios (sso V830.5 a V830.7). Con las mismas
 * validaciones y mensajes del back para probar los errores sobre el campo. Va antes del genérico de `reportes.ts`.
 */
const BASE = "*/api/eval-col/configuracion-reportes/documentos/:id"
const ESTABLECIMIENTO_PROPIO = 1
const CARGOS_CON_FUNCIONARIO = ["COORDINADOR", "OTRO_FUNCIONARIO"]

function quienConsulta(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  return {
    superadministrador: findUserByToken(token)?.roles.includes("CEVAL-SUPER_ADMINISTRADOR") ?? false,
  }
}

const nombreDe = (fk: number | null) => funcionariosDocumentosDb.find((f) => f.id === fk)?.nombre ?? null
const definicionDe = (pk: number): DefinicionDocumentoMock => definicionesDocumentosDb[pk] ?? definicionGeneral

function filaFirmante(f: FirmanteMock) {
  const fk = FUNCIONARIO_POR_CARGO[f.cargo] ?? f.fk_funcionario
  return {
    orden: f.orden,
    cargo: f.cargo,
    cargo_nombre: ETIQUETA_CARGO_FIRMANTE[f.cargo as keyof typeof ETIQUETA_CARGO_FIRMANTE],
    origen: null,
    protegido: f.cargo in FUNCIONARIO_POR_CARGO,
    fk_funcionario: fk,
    funcionario: nombreDe(fk),
    cargo_mostrado: f.cargo_mostrado,
    sin_funcionario: fk == null && f.cargo !== "RESPONSABLE_GRUPO",
  }
}

function filaEncargado(e: EncargadoMock, hoy: string) {
  return {
    cargo: e.cargo,
    cargo_nombre: ETIQUETA_CARGO_FIRMANTE[e.cargo as keyof typeof ETIQUETA_CARGO_FIRMANTE],
    fk_funcionario: e.fk_funcionario,
    funcionario: nombreDe(e.fk_funcionario) ?? "",
    cargo_mostrado: e.cargo_mostrado,
    desde: e.desde,
    hasta: e.hasta,
    vigente: e.desde <= hoy && hoy <= e.hasta,
  }
}

function detalleRow(establecimiento: number, pk: number, superadministrador: boolean): DocumentoDetalleRow {
  const base = documentosBaseDb.find((d) => d.pk === pk)!
  const def = definicionDe(pk)
  const ajuste: AjusteDetalleMock = ajustesDetalleDb[establecimiento]?.[pk] ?? {}
  const fecha = ajustesDb[establecimiento]?.[pk] ?? null
  const hoy = new Date().toISOString().slice(0, 10)

  return {
    pk,
    codigo: base.codigo,
    nombre: base.nombre,
    modulo: base.modulo,
    estado: fecha ? "AJUSTADO" : "BASE",
    ultima_modificacion: fecha,
    solo_lectura: superadministrador,
    restablecible: Boolean(fecha),
    puede_restablecer: !superadministrador && Boolean(fecha),
    fk_testablecimiento: establecimiento,
    establecimiento: establecimiento === ESTABLECIMIENTO_PROPIO ? "IE Central" : "IE Norte",
    pestanas: def.pestanas,
    texto: def.texto
      ? {
          admite: true,
          ajustable: true,
          ajustado: ajuste.texto != null,
          texto: ajuste.texto ?? def.texto.base,
          texto_base: def.texto.base,
          texto_provisional: Boolean(def.texto.provisional),
          campos: def.texto.campos,
        }
      : { admite: false },
    firmas: def.firmas
      ? {
          admite: true,
          ajustable: !def.firmas.fijas,
          solo_lectura: def.firmas.fijas,
          ajustado: ajuste.firmantes != null,
          maximo: 3,
          firmantes: (ajuste.firmantes ?? def.firmas.firmantes).map(filaFirmante),
          encargados: def.firmas.fijas ? [] : (ajuste.encargados ?? []).map((e) => filaEncargado(e, hoy)),
        }
      : { admite: false },
    presentacion: filaPresentacion(def, ajuste),
    numeracion: filaNumeracion(def, ajuste),
    opciones: filaOpciones(def, ajuste),
  } as DocumentoDetalleRow
}

interface FirmaBody {
  CARGO?: string
  ORIGEN?: string
  FK_FUNCIONARIO?: number | string | null
  CARGO_MOSTRADO?: string
  ORDEN?: number | string
}

interface EncargadoBody {
  CARGO?: string
  FK_FUNCIONARIO?: number | string | null
  CARGO_MOSTRADO?: string
  DESDE?: string
  HASTA?: string
}

interface GuardarBody extends PestanasBody {
  ESTABLECIMIENTO?: number
  TEXTO?: string | null
  FIRMAS?: FirmaBody[] | null
  ENCARGADOS?: EncargadoBody[] | null
}

const mostradoInvalido = (t: string | undefined) => !t || t.trim().length < 3 || t.length > 60
const MENSAJE_MOSTRADO = "El cargo que se muestra debe tener entre 3 y 60 caracteres."

/** Las mismas reglas de V830.4 sobre el cuerpo del PUT; devuelve el rechazo o null. */
function validarGuardar(nombre: string, def: DefinicionDocumentoMock, body: GuardarBody, previas: AjusteDetalleMock) {
  const sinPestana = (p: string) => ({
    message: `El documento "${nombre}" no tiene la pestaña ${p}.`,
    status: 400,
  })
  if (body.TEXTO != null) {
    if (!def.texto) return sinPestana("Texto")
    if (body.TEXTO.trim().length < 20 || body.TEXTO.length > 2000) return { message: "El texto debe tener entre 20 y 2000 caracteres.", status: 400 }
    const falta = def.texto.campos.find((c) => c.obligatorio && !body.TEXTO!.includes(`[${c.etiqueta}]`))
    if (falta) return { message: `El texto debe incluir el campo [${falta.etiqueta}].`, status: 400 }
  }
  if (body.FIRMAS == null && body.ENCARGADOS == null) return null
  if (!def.firmas) return sinPestana("Firmas")

  if (body.FIRMAS != null) {
    if (def.firmas.fijas)
      return {
        message: `Las firmas de "${nombre}" las fija la plantilla base: no se pueden cambiar.`,
        status: 400,
      }
    if (body.FIRMAS.length > 3) return { message: "Un documento admite hasta 3 firmantes.", status: 400 }
    const cargos = body.FIRMAS.map((f) => f.CARGO).filter(Boolean)
    if (new Set(cargos).size !== cargos.length) return { message: "Cada cargo solo puede aparecer una vez en el documento.", status: 400 }
    const ordenes = body.FIRMAS.map((f) => String(f.ORDEN))
    if (new Set(ordenes).size !== ordenes.length) return { message: "Dos firmantes no pueden tener el mismo orden.", status: 400 }
    for (const f of body.FIRMAS) {
      if (!f.CARGO || !(f.CARGO in ETIQUETA_CARGO_FIRMANTE)) return { message: "Elija el cargo del firmante.", status: 400 }
      if (mostradoInvalido(f.CARGO_MOSTRADO)) return { message: MENSAJE_MOSTRADO, status: 400 }
      if (![1, 2, 3].includes(Number(f.ORDEN))) return { message: "El orden del firmante debe estar entre 1 y 3.", status: 400 }
      if (CARGOS_CON_FUNCIONARIO.includes(f.CARGO) && !f.FK_FUNCIONARIO) return { message: "Elija el funcionario que firma.", status: 400 }
    }
  }
  const cargosFinales: string[] = body.FIRMAS ? body.FIRMAS.map((f) => f.CARGO ?? "") : (previas.firmantes ?? def.firmas.firmantes).map((f) => f.cargo)
  if (body.ENCARGADOS != null) {
    if (def.firmas.fijas)
      return {
        message: `"${nombre}" no admite firmante encargado: sus firmas las fija la plantilla base.`,
        status: 400,
      }
    for (const e of body.ENCARGADOS) {
      if (!e.CARGO || !cargosFinales.includes(e.CARGO)) return { message: "El cargo que reemplaza no es firmante del documento.", status: 400 }
      if (!nombreDe(Number(e.FK_FUNCIONARIO)))
        return {
          message: "El funcionario elegido no está activo en el establecimiento.",
          status: 400,
        }
      if (mostradoInvalido(e.CARGO_MOSTRADO)) return { message: MENSAJE_MOSTRADO, status: 400 }
      if (!e.DESDE || !e.HASTA)
        return {
          message: "Indique desde y hasta cuándo es vigente el firmante encargado.",
          status: 400,
        }
      if (e.HASTA < e.DESDE)
        return {
          message: 'La fecha "Vigente hasta" debe ser igual o posterior a "Vigente desde".',
          status: 400,
        }
    }
  } else {
    const quitado = (previas.encargados ?? []).find((e) => !cargosFinales.includes(e.cargo))
    if (quitado) {
      const cargo = ETIQUETA_CARGO_FIRMANTE[quitado.cargo as keyof typeof ETIQUETA_CARGO_FIRMANTE]
      return {
        message: `No se puede quitar el cargo ${cargo}: tiene un firmante encargado registrado.`,
        status: 409,
      }
    }
  }
  return null
}

export const configuracionReportesDetalleHandlers = [
  http.get(BASE, async ({ params, request }) => {
    await delay(150)
    const { superadministrador } = quienConsulta(request)
    const pk = Number(params.id)
    if (!documentosBaseDb.some((d) => d.pk === pk)) return error("El documento no existe", 404)
    const elegido = new URL(request.url).searchParams.get("ESTABLECIMIENTO")
    if (superadministrador && !elegido) return error("Elija el establecimiento.")
    return rows([detalleRow(superadministrador ? Number(elegido) : ESTABLECIMIENTO_PROPIO, pk, superadministrador)])
  }),

  http.put(BASE, async ({ params, request }) => {
    await delay(250)
    if (quienConsulta(request).superadministrador) return error("El Superadministrador solo consulta.", 403)
    const pk = Number(params.id)
    const base = documentosBaseDb.find((d) => d.pk === pk)
    if (!base) return error("El documento no existe", 404)
    const crudo = (await request.json()) as Record<keyof GuardarBody, unknown>
    const body: GuardarBody = {
      TEXTO: crudo.TEXTO as string | null | undefined,
      FIRMAS: jsonbDelCuerpo(crudo.FIRMAS),
      ENCARGADOS: jsonbDelCuerpo(crudo.ENCARGADOS),
      PRESENTACION: jsonbDelCuerpo(crudo.PRESENTACION),
      NUMERACION: jsonbDelCuerpo(crudo.NUMERACION),
      OPCIONES: jsonbDelCuerpo(crudo.OPCIONES),
    }
    const sinNada = [body.TEXTO, body.FIRMAS, body.ENCARGADOS, body.PRESENTACION, body.NUMERACION, body.OPCIONES].every((s) => s == null)
    if (sinNada) return error("No hay cambios para guardar.")

    const def = definicionDe(pk)
    const previas = (ajustesDetalleDb[ESTABLECIMIENTO_PROPIO] ??= {})[pk] ?? {}
    const rechazo = validarGuardar(base.nombre, def, body, previas) ?? validarPestanasGuardar(base.nombre, def, body)
    if (rechazo) return error(rechazo.message, rechazo.status)

    const nuevas: AjusteDetalleMock = { ...previas }
    if (body.TEXTO != null) nuevas.texto = body.TEXTO
    if (body.FIRMAS != null) {
      nuevas.firmantes = body.FIRMAS.map((f) => ({
        orden: Number(f.ORDEN),
        cargo: f.CARGO!,
        cargo_mostrado: f.CARGO_MOSTRADO!.trim(),
        fk_funcionario: f.FK_FUNCIONARIO != null ? Number(f.FK_FUNCIONARIO) : null,
      }))
    }
    if (body.ENCARGADOS != null) {
      nuevas.encargados = body.ENCARGADOS.map((e) => ({
        cargo: e.CARGO!,
        fk_funcionario: Number(e.FK_FUNCIONARIO),
        cargo_mostrado: e.CARGO_MOSTRADO!.trim(),
        desde: e.DESDE!,
        hasta: e.HASTA!,
      }))
    }
    aplicarPestanas(nuevas, def, body)
    ajustesDetalleDb[ESTABLECIMIENTO_PROPIO][pk] = nuevas
    ;(ajustesDb[ESTABLECIMIENTO_PROPIO] ??= {})[pk] = new Date().toISOString().slice(0, 19)
    return rows([detalleRow(ESTABLECIMIENTO_PROPIO, pk, false)])
  }),

  http.get(`${BASE}/funcionarios-opciones`, async ({ params, request }) => {
    await delay(120)
    if (quienConsulta(request).superadministrador) return error("El Superadministrador solo consulta.", 403)
    if (!documentosBaseDb.some((d) => d.pk === Number(params.id))) return error("El documento no existe", 404)
    const url = new URL(request.url)
    const cargo = url.searchParams.get("CARGO")
    const q = sinTildes(url.searchParams.get("Q")?.trim() ?? "")
    const limite = Number(url.searchParams.get("LIMIT") ?? 50)

    let lista = funcionariosDocumentosDb
    if (cargo === "RESPONSABLE_GRUPO") lista = []
    else if (cargo && cargo in FUNCIONARIO_POR_CARGO) lista = lista.filter((f) => f.id === FUNCIONARIO_POR_CARGO[cargo])
    else lista = lista.filter((f) => !f.protegido && (!q || sinTildes(f.nombre).includes(q) || f.documento.includes(q)))

    const salida: FuncionarioOpcionRow[] = lista.slice(0, limite).map((f) => ({
      fk_tfuncionario: f.id,
      nombre: f.nombre,
      documento: f.documento,
      protegido: f.protegido,
    }))
    return rows(salida)
  }),

  ...configuracionReportesPestanasHandlers,
]
