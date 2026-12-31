import { delay, http } from "msw"

import type { ColumnaRow, ReporteDetalleRow, ReporteRow } from "@/features/configuracion-reportes/api/rows-reportes-externos"
import type { VersionCalidadRow } from "@/features/configuracion-reportes/api/rows-calidad"
import { academicPeriodsDb } from "@/mocks/db/academic-period/academic-periods"
import {
  FORMATOS_ARCHIVO_MOCK,
  UNIDADES_REPORTE_MOCK,
  datosPlataformaDb,
  nuevoPkColumna,
  reportesExternosDb,
  siguienteVersion,
  versionesCalidadDb,
  type ColumnaMock,
  type ReporteExternoMock,
  type VersionCalidadMock,
} from "@/mocks/db/configuracion-reportes/reportes-externos"
import { error, jsonbDelCuerpo, rows, sinTildes } from "@/mocks/handlers/configuracion-reportes-helpers"
import { CATALOGS_BY_CATEGORIA } from "@/mocks/handlers/academic-period/select-catalog"

/** Reportes externos y Parámetros de calidad (R.3; sso V830.23 y V830.24). Solo el Superadministrador entra a la vista. */
const R = "*/api/eval-col/configuracion-reportes/reportes-externos"
const C = "*/api/eval-col/configuracion-reportes/parametros-calidad"

const nombreDe = (lista: { pk: number; nombre: string }[], pk: number) => lista.find((x) => x.pk === pk)?.nombre ?? ""
const datoDe = (pk: number) => datosPlataformaDb.find((d) => d.pk === pk)
const familia = (r: ReporteExternoMock) => reportesExternosDb.filter((x) => x.codigo === r.codigo)
const activaDe = (r: ReporteExternoMock) => familia(r).find((x) => x.estado === "ACTIVO") ?? null
const reporteDe = (id: unknown) => reportesExternosDb.find((r) => r.pk === Number(id))

function equivalencias(c: ColumnaMock) {
  return (datoDe(c.dato)?.valores ?? []).map((v) => {
    const efectivo = c.codigos[v.pk] || v.codigo
    return { pk_valor: v.pk, nombre: v.nombre, codigo_oficial: v.codigo, codigo_columna: c.codigos[v.pk] ?? null, codigo_efectivo: efectivo, sin_equivalencia: !efectivo }
  })
}

function filaColumna(c: ColumnaMock): ColumnaRow {
  const dato = datoDe(c.dato)
  const eq = equivalencias(c)
  const conCodigo = eq.filter((e) => !e.sin_equivalencia).length
  return {
    pk: c.pk,
    orden: c.orden,
    encabezado: c.encabezado,
    fk_dato: c.dato,
    campo: dato?.campo ?? "",
    dato_nombre: dato?.nombre ?? null,
    formato: c.formato,
    obligatorio: c.obligatorio,
    sensible: dato?.sensible ?? false,
    es_lista: Boolean(dato?.valores),
    equivalencias_total: eq.length,
    equivalencias_con_codigo: conCodigo,
    sin_equivalencia: eq.length - conCodigo,
  }
}

function filaReporte(r: ReporteExternoMock, total: number): ReporteRow {
  const borrador = r.estado === "BORRADOR"
  const activo = r.estado === "ACTIVO"
  return {
    pk: r.pk,
    codigo: r.codigo,
    nombre: r.nombre,
    sistema_destino: r.sistemaDestino,
    fk_unidad: r.unidad,
    unidad: nombreDe(UNIDADES_REPORTE_MOCK, r.unidad),
    version: r.version,
    estado: r.estado,
    vigente_desde: r.vigenteDesde ? `${r.vigenteDesde}T00:00:00` : null,
    version_activa: activaDe(r)?.version ?? null,
    siguiente_version: siguienteVersion(familia(r).map((x) => x.version)),
    puede_modificar: borrador,
    puede_activar: borrador,
    puede_eliminar: borrador && !r.generado,
    puede_nueva_version: activo && !familia(r).some((x) => x.estado === "BORRADOR"),
    puede_inactivar: activo,
    total_count: total,
  }
}

function detalle(r: ReporteExternoMock): { reporte: ReporteDetalleRow } {
  const { total_count: _t, puede_activar: _a, puede_eliminar: _e, puede_nueva_version: _n, puede_inactivar: _i, ...fila } = filaReporte(r, 1)
  return {
    reporte: {
      ...fila,
      fk_formato: r.formato,
      formato: nombreDe(FORMATOS_ARCHIVO_MOCK, r.formato),
      periodicidad: r.periodicidad,
      columnas: [...r.columnas].sort((a, b) => a.orden - b.orden).map(filaColumna),
    },
  }
}

interface CabeceraBody {
  NOMBRE?: string
  SISTEMA_DESTINO?: string
  UNIDAD?: number | string
  FORMATO?: number | string
  PERIODICIDAD?: string
  VIGENTE_DESDE?: string
}

function rechazoCabecera(b: CabeceraBody): string | null {
  const nombre = (b.NOMBRE ?? "").trim()
  if (nombre.length < 3 || nombre.length > 100) return "El nombre debe tener entre 3 y 100 caracteres."
  const sistema = (b.SISTEMA_DESTINO ?? "").trim()
  if (sistema.length < 3 || sistema.length > 100) return "El sistema destino debe tener entre 3 y 100 caracteres."
  if (!UNIDADES_REPORTE_MOCK.some((u) => u.pk === Number(b.UNIDAD))) return "Elija la unidad de reporte."
  if (!FORMATOS_ARCHIVO_MOCK.some((f) => f.pk === Number(b.FORMATO))) return "Elija el formato del archivo."
  if ((b.PERIODICIDAD ?? "").length > 100) return "La periodicidad no puede superar 100 caracteres."
  return null
}

interface ColumnaBody {
  ORDEN?: number | string
  ENCABEZADO?: string
  DATO?: number | string
  FORMATO?: string
  OBLIGATORIO?: boolean | string
}

function guardarColumna(r: ReporteExternoMock, pk: number | null, b: ColumnaBody) {
  if (r.estado !== "BORRADOR") return error("Un reporte Activo no se modifica: cree una versión nueva.", 409)
  const orden = Number(b.ORDEN)
  if (!Number.isInteger(orden) || orden < 1 || orden > 40) return error("El orden debe estar entre 1 y 40.")
  if (r.columnas.some((c) => c.orden === orden && c.pk !== pk)) return error(`Ya hay una columna con el orden ${orden}.`, 409)
  const encabezado = (b.ENCABEZADO ?? "").trim()
  if (!encabezado || encabezado.length > 60) return error("El encabezado es obligatorio y no puede superar 60 caracteres.")
  const dato = datoDe(Number(b.DATO))
  if (!dato || dato.unidad !== r.unidad) return error("Elija el dato de la plataforma.")
  const valores = { orden, encabezado, dato: dato.pk, formato: (b.FORMATO ?? "").trim() || null, obligatorio: b.OBLIGATORIO === true || b.OBLIGATORIO === "true" }
  const previa = r.columnas.find((c) => c.pk === pk)
  if (previa) Object.assign(previa, valores, previa.dato === dato.pk ? {} : { codigos: {} })
  else r.columnas.push({ pk: nuevoPkColumna(), ...valores, codigos: {} })
  return rows([detalle(r)])
}

const reportes = [
  http.get(`${R}/datos-opciones`, async ({ request }) => {
    await delay(100)
    const unidad = Number(new URL(request.url).searchParams.get("UNIDAD"))
    return rows(datosPlataformaDb.filter((d) => d.unidad === unidad).map((d) => ({ pk: d.pk, campo: d.campo, nombre: d.nombre, es_lista: Boolean(d.valores), sensible: d.sensible })))
  }),

  http.get(`${R}/:id/columnas/:col/equivalencias`, async ({ params }) => {
    await delay(100)
    const c = reporteDe(params.id)?.columnas.find((x) => x.pk === Number(params.col))
    return c ? rows(equivalencias(c)) : error("La columna no existe.", 404)
  }),

  http.put(`${R}/:id/columnas/:col/equivalencias`, async ({ params, request }) => {
    await delay(150)
    const r = reporteDe(params.id)
    const c = r?.columnas.find((x) => x.pk === Number(params.col))
    if (!r || !c) return error("La columna no existe.", 404)
    if (r.estado !== "BORRADOR") return error("Un reporte Activo no se modifica: cree una versión nueva.", 409)
    const { EQUIVALENCIAS } = (await request.json()) as { EQUIVALENCIAS?: unknown }
    const items = jsonbDelCuerpo<{ valor: number; codigo: string }[]>(EQUIVALENCIAS) ?? []
    if (items.some((i) => (i.codigo ?? "").trim().length > 30)) return error("El código externo no puede superar 30 caracteres.")
    c.codigos = Object.fromEntries(items.filter((i) => (i.codigo ?? "").trim()).map((i) => [i.valor, i.codigo.trim()]))
    return rows([])
  }),

  http.patch(`${R}/:id/columnas/:col/eliminar`, async ({ params }) => {
    await delay(150)
    const r = reporteDe(params.id)
    if (!r) return error("El reporte no existe.", 404)
    if (r.estado !== "BORRADOR") return error("Un reporte Activo no se modifica: cree una versión nueva.", 409)
    if (r.columnas.length <= 1) return error("El reporte debe tener al menos una columna.")
    r.columnas = r.columnas.filter((c) => c.pk !== Number(params.col))
    return rows([detalle(r)])
  }),

  http.put(`${R}/:id/columnas/:col`, async ({ params, request }) => {
    await delay(150)
    const r = reporteDe(params.id)
    return r ? guardarColumna(r, Number(params.col), (await request.json()) as ColumnaBody) : error("El reporte no existe.", 404)
  }),

  http.post(`${R}/:id/columnas`, async ({ params, request }) => {
    await delay(150)
    const r = reporteDe(params.id)
    return r ? guardarColumna(r, null, (await request.json()) as ColumnaBody) : error("El reporte no existe.", 404)
  }),

  http.patch(`${R}/:id/activar`, async ({ params }) => {
    await delay(200)
    const r = reporteDe(params.id)
    if (!r) return error("El reporte no existe.", 404)
    if (r.estado !== "BORRADOR") return error("Solo se activa un reporte en Borrador.", 409)
    if (!r.vigenteDesde) return error("Indique la fecha de vigencia antes de activar.")
    const anterior = activaDe(r)
    if (anterior) anterior.estado = "INACTIVO"
    r.estado = "ACTIVO"
    return rows([{ resultado: { activada: { pk: r.pk, version: r.version }, inactivada: anterior ? { pk: anterior.pk, version: anterior.version } : null } }])
  }),

  http.post(`${R}/:id/nueva-version`, async ({ params }) => {
    await delay(200)
    const r = reporteDe(params.id)
    if (!r) return error("El reporte no existe.", 404)
    if (r.estado !== "ACTIVO") return error("Solo se copia la versión Activa.", 409)
    if (familia(r).some((x) => x.estado === "BORRADOR")) return error("Ya hay una versión en Borrador de este reporte.", 409)
    const nueva: ReporteExternoMock = {
      ...r,
      pk: Math.max(...reportesExternosDb.map((x) => x.pk)) + 1,
      version: siguienteVersion(familia(r).map((x) => x.version)),
      estado: "BORRADOR",
      generado: false,
      columnas: r.columnas.map((c) => ({ ...c, pk: nuevoPkColumna(), codigos: { ...c.codigos } })),
    }
    reportesExternosDb.push(nueva)
    return rows([{ reporte: { pk: nueva.pk, codigo: nueva.codigo, version: nueva.version } }])
  }),

  http.patch(`${R}/:id/inactivar`, async ({ params }) => {
    await delay(150)
    const r = reporteDe(params.id)
    if (!r) return error("El reporte no existe.", 404)
    if (r.estado !== "ACTIVO") return error("Solo se inactiva un reporte Activo.", 409)
    r.estado = "INACTIVO"
    return rows([{ pk: r.pk }])
  }),

  http.patch(`${R}/:id/eliminar`, async ({ params }) => {
    await delay(150)
    const r = reporteDe(params.id)
    if (!r) return error("El reporte no existe.", 404)
    if (r.estado !== "BORRADOR" || r.generado) return error("Solo se elimina un reporte que nunca se generó.", 409)
    reportesExternosDb.splice(reportesExternosDb.indexOf(r), 1)
    return rows([{ pk: r.pk }])
  }),

  http.get(`${R}/:id`, async ({ params }) => {
    await delay(120)
    const r = reporteDe(params.id)
    return r ? rows([detalle(r)]) : error("El reporte no existe.", 404)
  }),

  http.put(`${R}/:id`, async ({ params, request }) => {
    await delay(150)
    const r = reporteDe(params.id)
    if (!r) return error("El reporte no existe.", 404)
    if (r.estado !== "BORRADOR") return error("Un reporte Activo no se modifica: cree una versión nueva.", 409)
    const b = (await request.json()) as CabeceraBody
    const rechazo = rechazoCabecera(b)
    if (rechazo) return error(rechazo)
    Object.assign(r, {
      nombre: b.NOMBRE!.trim(),
      sistemaDestino: b.SISTEMA_DESTINO!.trim(),
      unidad: Number(b.UNIDAD),
      formato: Number(b.FORMATO),
      periodicidad: (b.PERIODICIDAD ?? "").trim() || null,
      vigenteDesde: b.VIGENTE_DESDE ?? r.vigenteDesde,
    })
    return rows([detalle(r)])
  }),

  http.get(R, async ({ request }) => {
    await delay(150)
    const q = new URL(request.url).searchParams
    const texto = sinTildes(q.get("Q") ?? "")
    const estado = q.get("ESTADO")
    const unidad = q.get("UNIDAD")
    const orden = q.get("ORDEN")
    const signo = q.get("DIRECCION") === "desc" ? -1 : 1
    const page = Number(q.get("PAGE") ?? 0)
    const size = Number(q.get("SIZE") ?? 10)
    const clave: Record<string, (r: ReporteExternoMock) => string> = {
      nombre: (r) => r.nombre,
      sistema: (r) => r.sistemaDestino,
      unidad: (r) => nombreDe(UNIDADES_REPORTE_MOCK, r.unidad),
      version: (r) => r.version,
      estado: (r) => r.estado,
    }
    const filtradas = reportesExternosDb
      .filter((r) => !texto || sinTildes(`${r.nombre} ${r.sistemaDestino}`).includes(texto))
      .filter((r) => !estado || r.estado === estado)
      .filter((r) => !unidad || r.unidad === Number(unidad))
    if (orden && clave[orden]) filtradas.sort((a, b) => signo * clave[orden](a).localeCompare(clave[orden](b), "es"))
    return rows(filtradas.slice(page * size, page * size + size).map((r) => filaReporte(r, filtradas.length)))
  }),

  http.post(R, async ({ request }) => {
    await delay(200)
    const b = (await request.json()) as CabeceraBody
    const rechazo = rechazoCabecera(b)
    if (rechazo) return error(rechazo)
    const nombre = b.NOMBRE!.trim()
    if (reportesExternosDb.some((r) => sinTildes(r.nombre) === sinTildes(nombre))) return error(`Ya existe un reporte llamado "${nombre}".`, 409)
    const pk = Math.max(...reportesExternosDb.map((x) => x.pk)) + 1
    const nuevo: ReporteExternoMock = {
      pk,
      codigo: `REPORTE_${pk}`,
      nombre,
      sistemaDestino: b.SISTEMA_DESTINO!.trim(),
      unidad: Number(b.UNIDAD),
      formato: Number(b.FORMATO),
      periodicidad: (b.PERIODICIDAD ?? "").trim() || null,
      vigenteDesde: b.VIGENTE_DESDE ?? null,
      version: `${new Date().getFullYear()}.1`,
      estado: "BORRADOR",
      generado: false,
      columnas: [],
    }
    reportesExternosDb.push(nuevo)
    return rows([{ reporte: { pk, codigo: nuevo.codigo, version: nuevo.version } }])
  }),
]

const grados = () => CATALOGS_BY_CATEGORIA.GRADOS?.() ?? []
const nombreGrado = (pk: number) => grados().find((g) => g.pk_lista_valor === pk)?.nombre ?? String(pk)
const calidadDe = (id: unknown) => versionesCalidadDb.find((v) => v.pk === Number(id))
const calidadActiva = () => versionesCalidadDb.find((v) => v.estado === "ACTIVO") ?? null

function filaCalidad(v: VersionCalidadMock): VersionCalidadRow {
  const borrador = v.estado === "BORRADOR"
  return {
    pk: v.pk,
    version: v.version,
    vigente_desde: v.vigenteDesde,
    cortes: v.cortes.length,
    estado: v.estado,
    version_activa: calidadActiva()?.version ?? null,
    siguiente_version: siguienteVersion(versionesCalidadDb.map((x) => x.version)),
    puede_modificar: borrador,
    puede_activar: borrador,
    puede_eliminar: borrador,
    puede_nueva_version: v.estado === "ACTIVO" && !versionesCalidadDb.some((x) => x.estado === "BORRADOR"),
  }
}

const detalleCalidad = (v: VersionCalidadMock) => ({
  parametro: {
    pk: v.pk,
    version: v.version,
    estado: v.estado,
    vigente_desde: v.vigenteDesde,
    umbral: v.umbral,
    puede_modificar: v.estado === "BORRADOR",
    cortes: v.cortes,
    edades: v.edades.map((e) => ({ ...e, grado_nombre: nombreGrado(e.grado) })),
    ciclos: v.ciclos.map((c) => ({ ...c, grado_nombre: nombreGrado(c.grado) })),
  },
})

const calidad = [
  http.post(`${C}/nueva-version`, async () => {
    await delay(200)
    if (versionesCalidadDb.some((v) => v.estado === "BORRADOR")) return error("Ya hay una versión en Borrador de los parámetros de calidad.", 409)
    const activa = calidadActiva()
    const nueva: VersionCalidadMock = {
      pk: Math.max(...versionesCalidadDb.map((v) => v.pk)) + 1,
      version: siguienteVersion(versionesCalidadDb.map((v) => v.version)),
      vigenteDesde: null,
      estado: "BORRADOR",
      umbral: activa?.umbral ?? null,
      cortes: activa?.cortes.map((c) => ({ ...c })) ?? [],
      edades: activa?.edades.map((e) => ({ ...e })) ?? [],
      ciclos: activa?.ciclos.map((c) => ({ ...c })) ?? [],
    }
    versionesCalidadDb.push(nueva)
    return rows([{ parametro: { pk: nueva.pk, version: nueva.version } }])
  }),

  http.patch(`${C}/:id/activar`, async ({ params }) => {
    await delay(200)
    const v = calidadDe(params.id)
    if (!v) return error("La versión no existe.", 404)
    if (v.estado !== "BORRADOR") return error("Solo se activa la versión en Borrador.", 409)
    if (!v.vigenteDesde) return error("Indique la fecha de vigencia.")
    const anterior = calidadActiva()
    if (anterior) anterior.estado = "INACTIVO"
    v.estado = "ACTIVO"
    return rows([{ resultado: { activada: { pk: v.pk, version: v.version }, inactivada: anterior ? { pk: anterior.pk, version: anterior.version } : null } }])
  }),

  http.patch(`${C}/:id/eliminar`, async ({ params }) => {
    await delay(150)
    const v = calidadDe(params.id)
    if (!v) return error("La versión no existe.", 404)
    if (v.estado !== "BORRADOR") return error("Solo se elimina la versión en Borrador.", 409)
    versionesCalidadDb.splice(versionesCalidadDb.indexOf(v), 1)
    return rows([{ pk: v.pk }])
  }),

  http.get(`${C}/:id`, async ({ params }) => {
    await delay(120)
    const v = calidadDe(params.id)
    return v ? rows([detalleCalidad(v)]) : error("La versión no existe.", 404)
  }),

  http.put(`${C}/:id`, async ({ params, request }) => {
    await delay(150)
    const v = calidadDe(params.id)
    if (!v) return error("La versión no existe.", 404)
    if (v.estado !== "BORRADOR") return error("Una versión Activa no se modifica: cree una versión nueva.", 409)
    const b = (await request.json()) as Record<string, unknown>
    const umbral = Number(b.UMBRAL)
    if (!Number.isInteger(umbral) || umbral < 2 || umbral > 999) return error("El umbral de dirección repetida debe estar entre 2 y 999.")
    Object.assign(v, {
      vigenteDesde: (b.VIGENTE_DESDE as string) || null,
      umbral,
      cortes: jsonbDelCuerpo(b.CORTES) ?? [],
      edades: jsonbDelCuerpo(b.EDADES) ?? [],
      ciclos: jsonbDelCuerpo(b.CICLOS) ?? [],
    })
    return rows([detalleCalidad(v)])
  }),

  http.get(C, async () => {
    await delay(150)
    return rows([...versionesCalidadDb].sort((a, b) => b.pk - a.pk).map(filaCalidad))
  }),

  // Cobertura › Calidad de la información (R.3.CAL.4): los cortes de la versión Activa en el año del período.
  http.get("*/api/eval-col/informes-reportes/calidad/parametros", async ({ request }) => {
    await delay(100)
    const activa = calidadActiva()
    if (!activa) return rows([{ parametros: { hay_version: false, version: null, cortes: [] } }])
    const periodo = Number(new URL(request.url).searchParams.get("PERIODO"))
    const anio = academicPeriodsDb.find((p) => p.id === periodo)?.schoolYearId ?? Number(activa.vigenteDesde?.slice(0, 4))
    const dos = (n: number) => String(n).padStart(2, "0")
    return rows([
      {
        parametros: {
          hay_version: true,
          version: activa.version,
          cortes: activa.cortes.map((c) => ({ ...c, fecha: `${anio}-${dos(c.mes)}-${dos(c.dia)}` })),
        },
      },
    ])
  }),
]

export const configuracionReportesExternosHandlers = [...reportes, ...calidad]
