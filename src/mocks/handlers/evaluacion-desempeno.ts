import { delay, http, HttpResponse } from "msw"

import type { CompetenciaRow, CronogramaRow, EtapaRow, ProtocoloDetalleRow } from "@/features/evaluacion-desempeno/api/rows"
import type { Competencia, Etapa, TipoEtapa } from "@/features/evaluacion-desempeno/api/types"
import { erroresPublicacion, validarEtapa } from "@/features/evaluacion-desempeno/lib/cronograma"
import { mensajesProtocolo } from "@/features/evaluacion-desempeno/lib/protocolo"
import {
  cronogramasDb,
  nuevoId,
  parametrosDb,
  protocolosDb,
} from "@/mocks/db/evaluacion-desempeno/configuracion"
import { FUNCIONES_MOCK, funcionActiva } from "@/mocks/db/evaluacion-desempeno/funciones"
import { LISTAS_DESEMPENO } from "@/mocks/db/evaluacion-desempeno/listas"
import { MAX_MB_SOPORTE, registrarSoporte } from "@/mocks/db/evaluacion-desempeno/soportes"

const BASE = "*/api/eval-col/evaluacion-desempeno"
const FILES = "*/api/files/eval-col/evaluacion-desempeno"
const rows = <T>(data: T[], init?: ResponseInit) => HttpResponse.json({ rows: data }, init)
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
/** Fecha de hoy del prototipo (04/12/2026): decide qué etapas ya cerraron. */
export const HOY_DESEMPENO = "2026-12-04"

const etiqueta = (categoria: string, valor: string) => LISTAS_DESEMPENO[categoria]?.find(([v]) => v === valor)?.[1] ?? valor
const ETIQUETAS_ETAPA = Object.fromEntries(LISTAS_DESEMPENO.ED_TIPO_ETAPA) as Partial<Record<TipoEtapa, string>>

/** Solo el Administrador territorial escribe la configuración; los demás la consultan. */
const sinPermiso = () =>
  funcionActiva().contexto.puede_configurar === "S" ? null : error("No tiene permiso para modificar la configuración.", 403)

interface ProtocoloBody {
  NOMBRE: string
  VERSION: string
  ACTO_ADOPCION: string
  DESDE: string
  COMPETENCIAS: { NOMBRE: string; TIPO: CompetenciaRow["tipo"]; APLICA_A: CompetenciaRow["aplica_a"]; AREA_GESTION: string | null; DESCRIPTOR: string | null; PESO: number }[]
}

const aCompetencias = (b: ProtocoloBody): CompetenciaRow[] =>
  b.COMPETENCIAS.map((c) => ({
    id: nuevoId(),
    nombre: c.NOMBRE,
    tipo: c.TIPO,
    aplica_a: c.APLICA_A,
    area_gestion: c.TIPO === "FUNCIONAL" ? c.AREA_GESTION : null,
    descriptor: c.DESCRIPTOR,
    peso: c.PESO,
  }))

/** Las mismas reglas que el formulario (Sección 8.1), más la versión repetida. */
function validarProtocolo(b: ProtocoloBody, propioId: number | null) {
  if (!b.NOMBRE?.trim() || !b.ACTO_ADOPCION?.trim() || !b.DESDE) return "Complete los campos obligatorios."
  if (protocolosDb.some((p) => p.id !== propioId && p.nombre.toLowerCase() === b.NOMBRE.trim().toLowerCase() && p.version.toLowerCase() === b.VERSION.trim().toLowerCase())) {
    return `Ya existe el ${b.NOMBRE.trim()} versión ${b.VERSION}.`
  }
  const competencias: Competencia[] = aCompetencias(b).map((c) => ({ ...c, aplicaA: c.aplica_a, areaGestion: c.area_gestion, descriptor: c.descriptor ?? "" }))
  const mensajes = mensajesProtocolo(competencias, (t) => etiqueta("ED_TIPO_EVALUADO", t))
  return mensajes[0] ?? null
}

interface CronogramaBody {
  ANIO: number
  CALENDARIO: string
  PROTOCOLO: number | null
  ETAPAS: { ID: number | null; TIPO: TipoEtapa; NOMBRE: string | null; INICIO: string; FIN: string; PESO: number | null }[]
}

/** Copia publicada de cada cronograma: al cambiar uno publicado se comparan las etapas cerradas y en curso. */
const publicados = new Map<number, EtapaRow[]>([[4, structuredClone(cronogramasDb[0].etapas)]])

const aEtapas = (b: CronogramaBody): EtapaRow[] =>
  b.ETAPAS.map((e) => ({ id: e.ID ?? nuevoId(), tipo: e.TIPO, nombre: e.NOMBRE, inicio: e.INICIO, fin: e.FIN, peso: e.PESO }))

const aDominio = (e: EtapaRow): Etapa => ({ ...e })

/** «Las etapas cerradas no se cambian ni se acortan las que están en curso» (D.5.CRO.3). */
function cambiosNoPermitidos(anteriores: EtapaRow[], nuevas: EtapaRow[]) {
  for (const a of anteriores) {
    const n = nuevas.find((x) => x.id === a.id)
    const nombre = a.nombre ?? etiqueta("ED_TIPO_ETAPA", a.tipo)
    if (a.fin < HOY_DESEMPENO) {
      if (!n || n.inicio !== a.inicio || n.fin !== a.fin || n.peso !== a.peso || n.nombre !== a.nombre) {
        return `La etapa ${nombre} ya cerró: no se puede cambiar.`
      }
    } else if (a.inicio <= HOY_DESEMPENO && (!n || n.fin < a.fin || n.inicio !== a.inicio)) {
      return `La etapa ${nombre} está en curso: no se puede acortar.`
    }
  }
  return null
}

type Resultado = { error: string; status?: number } | { fila: CronogramaRow }

function guardarCronograma(b: CronogramaBody, id: number | null): Resultado {
  const etapas = aEtapas(b)
  for (const e of etapas) {
    const errores = validarEtapa(aDominio(e), etapas.filter((o) => o !== e).map(aDominio), ETIQUETAS_ETAPA)
    // Al guardar el borrador solo se exige que cada etapa esté completa; los traslapes y la suma de pesos se
    // validan al publicar.
    const { inicio, ...resto } = errores
    const primero = Object.values(resto)[0] ?? (inicio && !inicio.startsWith("Las fechas se cruzan") ? inicio : undefined)
    if (primero) return { error: `${e.nombre ?? etiqueta("ED_TIPO_ETAPA", e.tipo)}: ${primero}` }
  }
  const protocolo = protocolosDb.find((p) => p.id === b.PROTOCOLO)
  let fila = id == null ? undefined : cronogramasDb.find((c) => c.id === id)
  if (id != null && !fila) return { error: "Cronograma no encontrado.", status: 404 }
  if (!fila) {
    fila = { id: nuevoId(), anio: b.ANIO, calendario: b.CALENDARIO, version: 1, estado: "BORRADOR", protocolo: null, etapas: [] }
    cronogramasDb.push(fila)
  } else if (fila.estado === "PUBLICADO") {
    // Cambiar uno publicado abre una versión nueva en borrador.
    fila.version += 1
    fila.estado = "BORRADOR"
  }
  fila.protocolo = protocolo ? { id: protocolo.id, nombre: protocolo.nombre, version: protocolo.version } : null
  fila.etapas = etapas
  return { fila }
}

/** Contrato: docs/evaluacion-desempeno/contrato-back.md (Configuración y contexto). */
export const evaluacionDesempenoHandlers = [
  // Paso 1 de un soporte o archivo (file-service, campo SOPORTE): uno de hasta 10 MB; devuelve pk_tarchivo. Los
  // formularios mandan después los ids (excluir, reincorporar, anular por autoridad, evidencias...).
  http.post(`${FILES}/soporte`, async ({ request }) => {
    await delay(200)
    const archivo = (await request.formData()).get("SOPORTE")
    if (!(archivo instanceof File)) return error("Adjunte el archivo en el campo SOPORTE.")
    if (archivo.size > MAX_MB_SOPORTE * 1024 * 1024) return error(`${archivo.name} supera los ${MAX_MB_SOPORTE} MB.`)
    return rows([{ pk_tarchivo: registrarSoporte(archivo.name) }])
  }),

  // Listas de valores del módulo (antes que el genérico de /select/:categoria).
  ...Object.entries(LISTAS_DESEMPENO).map(([categoria, valores], k) =>
    http.get(`*/api/eval-col/select/${categoria}`, async () => {
      await delay(60)
      return rows(valores.map(([valor, nombre], i) => ({ pk_lista_valor: 7000 + k * 20 + i, nombre, valor, accion: null })))
    }),
  ),

  // Solo para el selector «Ver como» de los mocks.
  http.get(`${BASE}/mock/funciones`, async () => {
    await delay(40)
    return rows(FUNCIONES_MOCK.map(({ clave, etiqueta }) => ({ clave, etiqueta })))
  }),

  http.get(`${BASE}/contexto`, async () => {
    await delay(80)
    return rows([funcionActiva().contexto])
  }),

  // --- Protocolos -------------------------------------------------------------------------------------------
  http.post(`${BASE}/protocolos/query`, async ({ request }) => {
    await delay(200)
    const b = (await request.json()) as { BUSCAR?: string; ESTADO?: string[]; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const texto = (b.BUSCAR ?? "").trim().toLowerCase()
    const filtradas = protocolosDb
      .filter((p) => !texto || p.nombre.toLowerCase().includes(texto) || p.acto_adopcion.toLowerCase().includes(texto))
      .filter((p) => !b.ESTADO?.length || b.ESTADO.includes(p.estado))
      .sort((x, y) => y.vigente_desde.localeCompare(x.vigente_desde))
    const tam = b.PAGE_SIZE || 50
    const desde = (b.PAGE_INDEX ?? 0) * tam
    return rows(filtradas.slice(desde, desde + tam).map(({ competencias: _c, ...p }) => ({ ...p, total_count: filtradas.length })))
  }),

  http.get(`${BASE}/protocolos/:id`, async ({ params }) => {
    await delay(150)
    const p = protocolosDb.find((x) => x.id === Number(params.id))
    return p ? rows([p]) : error("Protocolo no encontrado.", 404)
  }),

  http.post(`${BASE}/protocolos`, async ({ request }) => {
    await delay(250)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const b = (await request.json()) as ProtocoloBody
    const mensaje = validarProtocolo(b, null)
    if (mensaje) return error(mensaje)
    const nuevo: ProtocoloDetalleRow = {
      id: nuevoId(),
      nombre: b.NOMBRE.trim(),
      version: b.VERSION.trim(),
      acto_adopcion: b.ACTO_ADOPCION.trim(),
      vigente_desde: b.DESDE,
      usado_en_ciclos: 0,
      estado: "ACTIVO",
      puede_editar: "S",
      competencias: aCompetencias(b),
    }
    protocolosDb.push(nuevo)
    return rows([{ id: nuevo.id }])
  }),

  http.post(`${BASE}/protocolos/:id/version`, async ({ params, request }) => {
    await delay(250)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const origen = protocolosDb.find((x) => x.id === Number(params.id))
    if (!origen) return error("Protocolo no encontrado.", 404)
    const b = (await request.json()) as ProtocoloBody
    const mensaje = validarProtocolo(b, null)
    if (mensaje) return error(mensaje)
    const nuevo: ProtocoloDetalleRow = {
      id: nuevoId(),
      nombre: b.NOMBRE.trim(),
      version: b.VERSION.trim(),
      acto_adopcion: b.ACTO_ADOPCION.trim(),
      vigente_desde: b.DESDE,
      usado_en_ciclos: 0,
      estado: "ACTIVO",
      puede_editar: "S",
      competencias: aCompetencias(b),
    }
    protocolosDb.push(nuevo)
    return rows([{ id: nuevo.id }])
  }),

  http.put(`${BASE}/protocolos/:id`, async ({ params, request }) => {
    await delay(250)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const p = protocolosDb.find((x) => x.id === Number(params.id))
    if (!p) return error("Protocolo no encontrado.", 404)
    if (p.puede_editar !== "S") return error("El protocolo ya se usó en un ciclo: cree una versión nueva o inactívelo.", 409)
    const b = (await request.json()) as ProtocoloBody
    const mensaje = validarProtocolo(b, p.id)
    if (mensaje) return error(mensaje)
    Object.assign(p, {
      nombre: b.NOMBRE.trim(),
      version: b.VERSION.trim(),
      acto_adopcion: b.ACTO_ADOPCION.trim(),
      vigente_desde: b.DESDE,
      competencias: aCompetencias(b),
    })
    return rows([{ id: p.id }])
  }),

  http.patch(`${BASE}/protocolos/:id/:accion`, async ({ params }) => {
    await delay(200)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const p = protocolosDb.find((x) => x.id === Number(params.id))
    if (!p) return error("Protocolo no encontrado.", 404)
    if (params.accion !== "activar" && params.accion !== "inactivar") return error("Acción no válida.", 404)
    p.estado = params.accion === "activar" ? "ACTIVO" : "INACTIVO"
    return rows([{ id: p.id }])
  }),

  // --- Cronograma -------------------------------------------------------------------------------------------
  http.get(`${BASE}/cronogramas`, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const anio = Number(url.searchParams.get("ANIO"))
    const calendario = url.searchParams.get("CALENDARIO") ?? ""
    const c = cronogramasDb.find((x) => x.anio === anio && x.calendario === calendario)
    // Sin cronograma para ese año y calendario: uno vacío por crear.
    const vacio: CronogramaRow = { id: null, anio, calendario, version: 1, estado: "BORRADOR", protocolo: null, etapas: [] }
    return rows([c ?? vacio])
  }),

  http.post(`${BASE}/cronogramas`, async ({ request }) => {
    await delay(250)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const b = (await request.json()) as CronogramaBody
    if (cronogramasDb.some((c) => c.anio === b.ANIO && c.calendario === b.CALENDARIO)) {
      return error("Ya hay un cronograma para ese año y calendario.", 409)
    }
    const r = guardarCronograma(b, null)
    return "error" in r ? error(r.error, r.status) : rows([r.fila])
  }),

  http.put(`${BASE}/cronogramas/:id`, async ({ params, request }) => {
    await delay(250)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const r = guardarCronograma((await request.json()) as CronogramaBody, Number(params.id))
    return "error" in r ? error(r.error, r.status) : rows([r.fila])
  }),

  http.post(`${BASE}/cronogramas/:id/publicar`, async ({ params }) => {
    await delay(300)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const c = cronogramasDb.find((x) => x.id === Number(params.id))
    if (!c) return error("Cronograma no encontrado.", 404)
    if (!c.protocolo) return error("Elija el protocolo de evaluación.")
    const errores = erroresPublicacion(c.etapas.map(aDominio), ETIQUETAS_ETAPA)
    if (errores.length) return error(errores[0])
    const anterior = publicados.get(c.id!)
    const bloqueo = anterior ? cambiosNoPermitidos(anterior, c.etapas) : null
    if (bloqueo) return error(bloqueo)
    c.estado = "PUBLICADO"
    c.publicado_el = HOY_DESEMPENO
    publicados.set(c.id!, structuredClone(c.etapas))
    return rows([c])
  }),

  // --- Parámetros -------------------------------------------------------------------------------------------
  http.get(`${BASE}/parametros`, async () => {
    await delay(120)
    return rows([parametrosDb])
  }),

  http.put(`${BASE}/parametros`, async ({ request }) => {
    await delay(250)
    const denegado = sinPermiso()
    if (denegado) return denegado
    const b = (await request.json()) as Record<string, number>
    const valores = Object.values(b)
    if (valores.some((v) => !Number.isInteger(v) || v < 1)) return error("Todos los plazos deben ser números enteros mayores que cero.")
    if (b.GRUPO_MINIMO_RESULTADOS < 3 || b.GRUPO_MINIMO_RESULTADOS > 20) return error("El grupo mínimo para mostrar resultados va entre 3 y 20.")
    Object.assign(parametrosDb, {
      dias_resolver_recursos: b.DIAS_RESOLVER_RECURSOS,
      dias_decidir_impedimento: b.DIAS_DECIDIR_IMPEDIMENTO,
      dias_decidir_recusacion: b.DIAS_DECIDIR_RECUSACION,
      plazo_interponer_recursos: b.PLAZO_INTERPONER_RECURSOS,
      dias_abrir_notificacion_electronica: b.DIAS_ABRIR_NOTIFICACION_ELECTRONICA,
      dias_fijacion_edicto: b.DIAS_FIJACION_EDICTO,
      dias_recordatorio_recurso: b.DIAS_RECORDATORIO_RECURSO,
      grupo_minimo_resultados: b.GRUPO_MINIMO_RESULTADOS,
    })
    return rows([{ ok: true }])
  }),
]
