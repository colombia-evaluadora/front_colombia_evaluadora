import { delay, http, HttpResponse } from "msw"

import { findUserByToken } from "@/mocks/db/auth"
import {
  archivosMembreteDb,
  encabezadoPorDefecto,
  encabezadosDb,
  establecimientosEncabezadoDb,
  TIPOS_ENCABEZADO_MOCK,
  type EncabezadoGuardadoMock,
} from "@/mocks/db/configuracion-reportes/encabezado-pie"

/**
 * Encabezado y pie de Documentos (sso V830.5, V830.7 y V830.10): GET, PUT y la subida del membrete, con las mismas
 * validaciones y mensajes del back. El Superadministrador solo consulta: elige el establecimiento y el PUT y la subida dan 403.
 */
const URL_ENCABEZADO = "*/api/eval-col/configuracion-reportes/encabezado-pie"
const URL_MEMBRETE = "*/api/files/eval-col/configuracion-reportes/encabezado-pie/membrete"
const ESTABLECIMIENTO_PROPIO = 1
const MAX_MEMBRETE_BYTES = 2 * 1024 * 1024
const EXTENSIONES_MEMBRETE = [".png", ".jpg", ".jpeg", ".svg"]
const LEMA_MAX = 150
const TEXTO_PIE_MAX = 200

export interface EncabezadoBody {
  ESTABLECIMIENTO?: number | null
  TIPO?: string | null
  ENC_CODIGO_DANE?: boolean | null
  ENC_NIT?: boolean | null
  ENC_RESOLUCION?: boolean | null
  ENC_SEDE?: boolean | null
  ENC_MUNICIPIO?: boolean | null
  LEMA?: string | null
  PIE_DIRECCION?: boolean | null
  PIE_TELEFONO?: boolean | null
  PIE_CORREO?: boolean | null
  PIE_PAGINA_WEB?: boolean | null
  TEXTO_PIE?: string | null
  FK_MEMBRETE?: number | null
}

const rows = <T>(data: T[]) => HttpResponse.json({ rows: data, outParams: {} })
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })

function quienConsulta(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  return { superadministrador: findUserByToken(token)?.roles.includes("CEVAL-SUPER_ADMINISTRADOR") ?? false }
}

/** Fila del GET: lo guardado o, sin fila, los valores por defecto; `solo_lectura` para quien no puede editar. */
export function filaEncabezado(establecimiento: number, soloLectura: boolean) {
  const guardado = encabezadosDb[establecimiento]
  const valores = guardado ?? encabezadoPorDefecto()
  const datos = establecimientosEncabezadoDb[establecimiento]
  return {
    fk_testablecimiento: establecimiento,
    tipo: valores.tipo,
    tipo_nombre: TIPOS_ENCABEZADO_MOCK.find((t) => t.valor === valores.tipo)?.nombre ?? "Estándar",
    enc_codigo_dane: valores.enc_codigo_dane,
    enc_nit: valores.enc_nit,
    enc_resolucion: valores.enc_resolucion,
    enc_sede: valores.enc_sede,
    enc_municipio: valores.enc_municipio,
    lema: valores.lema,
    pie_direccion: valores.pie_direccion,
    pie_telefono: valores.pie_telefono,
    pie_correo: valores.pie_correo,
    pie_pagina_web: valores.pie_pagina_web,
    texto_pie: valores.texto_pie,
    fk_membrete: valores.fk_membrete,
    membrete_nombre: valores.fk_membrete != null ? (archivosMembreteDb[valores.fk_membrete] ?? null) : null,
    ajustado: guardado != null,
    solo_lectura: soloLectura,
    ultima_modificacion: guardado?.ultima_modificacion ?? null,
    establecimiento: {
      nombre: datos.nombre,
      sede: datos.nombre,
      codigo_dane: datos.codigo_dane,
      nit: datos.nit,
      resolucion: datos.resolucion,
      municipio: datos.municipio,
      direccion: datos.direccion,
      telefono: datos.telefono,
      correo: datos.correo,
      pagina_web: datos.pagina_web,
      fk_escudo: datos.fk_escudo,
    },
  }
}

/** Mensaje de la primera regla que no cumple el cuerpo del PUT (V830.4), o null. */
export function validarEncabezadoGuardar(body: EncabezadoBody, guardado: EncabezadoGuardadoMock | undefined): string | null {
  if (!TIPOS_ENCABEZADO_MOCK.some((t) => t.valor === body.TIPO)) {
    return `Elija el tipo de encabezado: el valor "${body.TIPO ?? "(vacío)"}" no es válido.`
  }
  if ((body.LEMA ?? "").trim().length > LEMA_MAX) return `El lema no puede superar ${LEMA_MAX} caracteres.`
  if ((body.TEXTO_PIE ?? "").trim().length > TEXTO_PIE_MAX) return `El texto adicional del pie no puede superar ${TEXTO_PIE_MAX} caracteres.`
  const fk = body.FK_MEMBRETE ?? null
  if (fk !== (guardado?.fk_membrete ?? null) && fk != null && !(fk in archivosMembreteDb)) {
    return "El archivo de el membrete no se encontró; vuelva a cargarlo."
  }
  if (body.TIPO === "MEMBRETE_PROPIO" && fk == null) return "Cargue el membrete del establecimiento."
  return null
}

const conserva = (nuevo: boolean | null | undefined, actual: boolean) => nuevo ?? actual

let siguienteMembrete = 9500

export const configuracionReportesEncabezadoHandlers = [
  http.get(URL_ENCABEZADO, async ({ request }) => {
    await delay(150)
    const { superadministrador } = quienConsulta(request)
    const elegido = Number(new URL(request.url).searchParams.get("ESTABLECIMIENTO")) || null
    if (superadministrador && !elegido) return error("Elija el establecimiento.")
    const establecimiento = (superadministrador ? elegido : ESTABLECIMIENTO_PROPIO) as number
    if (!(establecimiento in establecimientosEncabezadoDb)) return error("El establecimiento no existe", 404)
    return rows([filaEncabezado(establecimiento, superadministrador)])
  }),

  http.put(URL_ENCABEZADO, async ({ request }) => {
    await delay(200)
    if (quienConsulta(request).superadministrador) return error("El Administrador solo consulta.", 403)
    const body = (await request.json()) as EncabezadoBody
    const guardado = encabezadosDb[ESTABLECIMIENTO_PROPIO]
    const mensaje = validarEncabezadoGuardar(body, guardado)
    if (mensaje) return error(mensaje)

    const actual = guardado ?? encabezadoPorDefecto()
    encabezadosDb[ESTABLECIMIENTO_PROPIO] = {
      tipo: body.TIPO!,
      enc_codigo_dane: conserva(body.ENC_CODIGO_DANE, actual.enc_codigo_dane),
      enc_nit: conserva(body.ENC_NIT, actual.enc_nit),
      enc_resolucion: conserva(body.ENC_RESOLUCION, actual.enc_resolucion),
      enc_sede: conserva(body.ENC_SEDE, actual.enc_sede),
      enc_municipio: conserva(body.ENC_MUNICIPIO, actual.enc_municipio),
      lema: body.LEMA?.trim() || null,
      pie_direccion: conserva(body.PIE_DIRECCION, actual.pie_direccion),
      pie_telefono: conserva(body.PIE_TELEFONO, actual.pie_telefono),
      pie_correo: conserva(body.PIE_CORREO, actual.pie_correo),
      pie_pagina_web: conserva(body.PIE_PAGINA_WEB, actual.pie_pagina_web),
      texto_pie: body.TEXTO_PIE?.trim() || null,
      fk_membrete: body.FK_MEMBRETE ?? null,
      ultima_modificacion: new Date().toISOString().slice(0, 19),
    }
    return rows([filaEncabezado(ESTABLECIMIENTO_PROPIO, false)])
  }),

  http.post(URL_MEMBRETE, async ({ request }) => {
    await delay(200)
    if (quienConsulta(request).superadministrador) return error("El Administrador solo consulta.", 403)
    const archivo = (await request.formData()).get("ARCHIVO")
    if (!(archivo instanceof File)) return error("Adjunte el archivo en el campo ARCHIVO.")
    if (!EXTENSIONES_MEMBRETE.some((e) => archivo.name.toLowerCase().endsWith(e))) return error("El membrete debe ser un archivo PNG, JPG o SVG.")
    if (archivo.size > MAX_MEMBRETE_BYTES) return error("El archivo del membrete no puede pesar más de 2 MB.")
    siguienteMembrete += 1
    archivosMembreteDb[siguienteMembrete] = archivo.name
    return rows([{ pk_tarchivo: siguienteMembrete }])
  }),
]
