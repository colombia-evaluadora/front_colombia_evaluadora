import { delay, http, HttpResponse } from "msw"

import type { EstadoTarjeta, Tarjeta, TarjetaConfig } from "@/features/administration/tarjetas-inicio/api/types"
import { LIMITES, MENSAJES } from "@/features/administration/tarjetas-inicio/api/types"
import { motivoNoPublicable } from "@/features/administration/tarjetas-inicio/lib/publicable"
import { catalogosTarjetaDb, tarjetasDb, type TarjetaRecord } from "@/mocks/db/tarjetas-inicio"
import { nextId } from "@/mocks/db/next-id"

// Contrato propuesto (Sección 4.5, Reglas 52 a 55): `{ rows: [{ resultado }] }`; 400 validación, 404 inexistente,
// 409 título repetido. Solo el Superadministrador.
const BASE = "*/api/eval-col/tarjetas-inicio"
const resultado = (data: unknown, status = 200) => HttpResponse.json({ rows: [{ resultado: data }] }, { status })
const error = (status: number, message: string) => HttpResponse.json({ message }, { status })

const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()

function vistaOrigen(t: TarjetaConfig) {
  if (t.queMide === "INDICADOR") return catalogosTarjetaDb.indicadores.find((i) => i.codigo === t.indicador)?.vistaOrigen ?? ""
  return catalogosTarjetaDb.listados.find((l) => l.codigo === t.listado)?.nombre.split(" › ").at(-1) ?? ""
}

/** Como `fn_tarjeta_inicio_motivo`: lo que aún no se puede calcular. */
function noPublicable(t: TarjetaRecord) {
  if (t.origen === "BASE") return null
  const sinConteo = ["INFORMES_COBERTURA", "INFORMES_CONSOLIDADOS", "SEGUIMIENTO_ENSENANZA", "ESPACIOS_ACADEMICOS"]
  if (t.queMide === "CONTEO" && sinConteo.includes(t.listado ?? "")) return "El conteo de este listado aún no se puede calcular."
  if (t.queMide === "CONTEO" && t.barras === "APILADAS") return "El conteo de un listado aún no se puede mostrar en barras apiladas."
  return t.mostrarVariacion ? "La variación de una tarjeta propia aún no se puede calcular." : null
}

function aJson(t: TarjetaRecord): Tarjeta {
  const personas = t.roles.reduce((s, pk) => s + (catalogosTarjetaDb.roles.find((r) => r.pkRol === pk)?.personas ?? 0), 0)
  return { ...t, vistaOrigen: vistaOrigen(t), personas, noPublicable: noPublicable(t) }
}

interface Body {
  [k: string]: unknown
}

const s = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v.trim() : null)

/** Lee el body como `fn_tarjeta_validar_*`; devuelve el error o la configuración. */
function leer(b: Body, pk: number | null): { status: number; message: string } | TarjetaConfig {
  const titulo = s(b.TITULO) ?? ""
  if (titulo.length < LIMITES.titulo.min || titulo.length > LIMITES.titulo.max)
    return { status: 400, message: `El título debe tener entre ${LIMITES.titulo.min} y ${LIMITES.titulo.max} caracteres.` }
  if (tarjetasDb.some((t) => t.pkTarjeta !== pk && normalizar(t.titulo) === normalizar(titulo)))
    return { status: 409, message: MENSAJES.tituloRepetido }
  const ficha = s(b.FICHA) ?? ""
  if (ficha.length < LIMITES.ficha.min || ficha.length > LIMITES.ficha.max)
    return { status: 400, message: `La ficha debe tener entre ${LIMITES.ficha.min} y ${LIMITES.ficha.max} caracteres.` }
  const queMide = b.QUE_MIDE as TarjetaConfig["queMide"]
  if (queMide !== "INDICADOR" && queMide !== "CONTEO") return { status: 400, message: "Seleccione qué mide la tarjeta." }
  if (queMide === "INDICADOR" && !catalogosTarjetaDb.indicadores.some((i) => i.codigo === b.INDICADOR))
    return { status: 400, message: "Seleccione un indicador del Anexo B." }
  if (queMide === "CONTEO" && !catalogosTarjetaDb.listados.some((l) => l.codigo === b.LISTADO))
    return { status: 400, message: "Seleccione uno de los listados elegibles." }
  const filtros = Array.isArray(b.FILTROS_FIJOS) ? (b.FILTROS_FIJOS as string[]) : []
  if (filtros.length > LIMITES.filtros) return { status: 400, message: `Hasta ${LIMITES.filtros} filtros fijos.` }
  const bloque = b.BLOQUE === "ATENCION" ? "ATENCION" : "INDICADORES"
  const grafica = b.GRAFICA as TarjetaConfig["grafica"]
  if (bloque === "ATENCION" && (queMide !== "CONTEO" || (grafica !== "CIFRA" && grafica !== "CIFRA_LISTA")))
    return { status: 400, message: "Requiere su atención solo con Conteo de un listado y gráfica Cifra o Cifra con lista." }
  const nivel = Boolean(b.MOSTRAR_NIVEL)
  if (nivel && queMide !== "INDICADOR") return { status: 400, message: "Un conteo de un listado no tiene porcentaje: no lleva nivel." }
  if (nivel && !(Number(b.NIVEL_MEDIO) < Number(b.NIVEL_ALTO)))
    return { status: 400, message: "Nivel Medio desde debe ser menor que Nivel Alto desde" }
  const roles = Array.isArray(b.ROLES) ? (b.ROLES as number[]).filter((pk) => catalogosTarjetaDb.roles.some((r) => r.pkRol === pk)) : []
  return {
    titulo,
    ficha,
    bloque,
    queMide,
    indicador: s(b.INDICADOR),
    listado: s(b.LISTADO),
    agruparPor: s(b.AGRUPAR_POR),
    filtrosFijos: filtros,
    grafica,
    mensaje: s(b.MENSAJE),
    textoFila: s(b.TEXTO_FILA),
    detalleFila: s(b.DETALLE_FILA),
    ordenLista: s(b.ORDEN_LISTA) as TarjetaConfig["ordenLista"],
    agruparColumnasPor: s(b.AGRUPAR_COLUMNAS_POR),
    escalaColor: s(b.ESCALA_COLOR) as TarjetaConfig["escalaColor"],
    estiloCifra: s(b.ESTILO_CIFRA) as TarjetaConfig["estiloCifra"],
    estiloTendencia: s(b.ESTILO_TENDENCIA) as TarjetaConfig["estiloTendencia"],
    barras: s(b.BARRAS) as TarjetaConfig["barras"],
    mostrarNivel: nivel,
    nivelMedio: nivel ? Number(b.NIVEL_MEDIO) : null,
    nivelAlto: nivel ? Number(b.NIVEL_ALTO) : null,
    mostrarVariacion: Boolean(b.MOSTRAR_VARIACION),
    compararCon: s(b.COMPARAR_CON) as TarjetaConfig["compararCon"],
    mostrarComo: s(b.MOSTRAR_COMO) as TarjetaConfig["mostrarComo"],
    lectura: s(b.LECTURA) as TarjetaConfig["lectura"],
    rotuloNivel: s(b.ROTULO_NIVEL),
    roles,
  }
}

const buscar = (id: string) => tarjetasDb.find((t) => t.pkTarjeta === Number(id))

export const tarjetasInicioHandlers = [
  http.get(`${BASE}/catalogos`, async () => {
    await delay(150)
    return resultado(catalogosTarjetaDb)
  }),

  http.get(BASE, async () => {
    await delay(200)
    return resultado(tarjetasDb.map(aJson))
  }),

  http.get(`${BASE}/:id`, async ({ params }) => {
    await delay(150)
    const t = buscar(String(params.id))
    return t ? resultado(aJson(t)) : error(404, "La tarjeta no existe.")
  }),

  http.post(`${BASE}/:id/duplicar`, async ({ params }) => {
    await delay(200)
    const t = buscar(String(params.id))
    if (!t || t.origen !== "PROPIA") return error(404, "La tarjeta no existe.")
    let titulo = `${t.titulo} (copia)`.slice(0, LIMITES.titulo.max)
    for (let n = 2; tarjetasDb.some((x) => normalizar(x.titulo) === normalizar(titulo)); n++)
      titulo = `${t.titulo} (copia ${n})`.slice(0, LIMITES.titulo.max)
    const copia: TarjetaRecord = {
      ...t,
      pkTarjeta: nextId(tarjetasDb.map((x) => x.pkTarjeta), 1),
      titulo,
      estado: "BORRADOR",
      publicadaAlgunaVez: false,
    }
    tarjetasDb.push(copia)
    return resultado(aJson(copia), 201)
  }),

  http.post(BASE, async ({ request }) => {
    await delay(250)
    const r = leer((await request.json()) as Body, null)
    if ("status" in r) return error(r.status, r.message)
    const t: TarjetaRecord = {
      ...r,
      pkTarjeta: nextId(tarjetasDb.map((x) => x.pkTarjeta), 1),
      origen: "PROPIA",
      estado: "BORRADOR",
      publicadaAlgunaVez: false,
    }
    tarjetasDb.push(t)
    return resultado(aJson(t), 201)
  }),

  http.put(`${BASE}/:id/roles`, async ({ params, request }) => {
    await delay(200)
    const t = buscar(String(params.id))
    if (!t) return error(404, "La tarjeta no existe.")
    const { ROLES } = (await request.json()) as { ROLES?: number[] }
    const roles = (ROLES ?? []).filter((pk) => catalogosTarjetaDb.roles.some((r) => r.pkRol === pk))
    if (t.estado === "PUBLICADA" && roles.length === 0) return error(400, "Una tarjeta publicada necesita al menos un rol.")
    t.roles = roles
    return resultado(aJson(t))
  }),

  http.put(`${BASE}/:id/estado`, async ({ params, request }) => {
    await delay(200)
    const t = buscar(String(params.id))
    if (!t) return error(404, "La tarjeta no existe.")
    if (t.origen === "BASE") return error(400, "Una tarjeta base no cambia de estado: la define el informe de su módulo.")
    const { ESTADO } = (await request.json()) as { ESTADO?: EstadoTarjeta }
    const permitido =
      (t.estado === "BORRADOR" && ESTADO === "PUBLICADA") ||
      (t.estado === "PUBLICADA" && ESTADO === "ARCHIVADA") ||
      (t.estado === "ARCHIVADA" && ESTADO === "PUBLICADA")
    if (!permitido) return error(400, "Ese cambio de estado no es posible.")
    if (ESTADO === "PUBLICADA") {
      const motivo = motivoNoPublicable(aJson(t), catalogosTarjetaDb.listados)
      if (motivo) return error(400, motivo)
      t.publicadaAlgunaVez = true
    }
    t.estado = ESTADO
    return resultado(aJson(t))
  }),

  http.put(`${BASE}/:id/eliminar`, async ({ params }) => {
    await delay(200)
    const i = tarjetasDb.findIndex((t) => t.pkTarjeta === Number(params.id))
    if (i < 0) return error(404, "La tarjeta no existe.")
    if (tarjetasDb[i].estado !== "BORRADOR" || tarjetasDb[i].publicadaAlgunaVez)
      return error(400, "Una tarjeta publicada alguna vez no se elimina: se archiva.")
    tarjetasDb.splice(i, 1)
    return resultado(null)
  }),

  http.put(`${BASE}/:id`, async ({ params, request }) => {
    await delay(250)
    const t = buscar(String(params.id))
    if (!t) return error(404, "La tarjeta no existe.")
    if (t.origen === "BASE") return error(400, "Una tarjeta base no se modifica: la define el informe de su módulo.")
    const r = leer((await request.json()) as Body, t.pkTarjeta)
    if ("status" in r) return error(r.status, r.message)
    if (t.estado === "PUBLICADA" && r.roles.length === 0) return error(400, "Una tarjeta publicada necesita al menos un rol.")
    Object.assign(t, r)
    return resultado(aJson(t))
  }),
]
