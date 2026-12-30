import { delay, http, HttpResponse } from "msw"

import type { AgrupacionDesglose, MostrarDesglose, OrdenAmpliar } from "@/features/inicio/api/types/inicio"
import {
  catalogoPersonalizable,
  comparacionDb,
  configuracionIndicador,
  conUmbrales,
  corteDb,
  desglose,
  guardarPreferencia,
  hayTarjetasNuevas,
  indicadoresApagadosDb,
  LISTAS_INICIO,
  opcionesDesglose,
  restablecerPreferencia,
  tablaAmpliar,
  tarjetaPorCodigo,
  tarjetasVisibles,
  guardarUmbrales,
} from "@/mocks/db/inicio/inicio"
import { rolActivo, ROLES_INICIO_MOCK } from "@/mocks/db/inicio/roles"
import { RESUMEN_ESTUDIANTE } from "@/mocks/db/inicio/tarjetas-acu"
import { CONSULTA_ACUDIENTES_7A } from "@/mocks/db/inicio/consulta-acudientes"
import { estudiantesDesglose } from "@/mocks/db/inicio/desgloses"

const BASE = "*/api/eval-col/inicio"
const rows = <T>(data: T[], init?: ResponseInit) => HttpResponse.json({ rows: data }, init)
const noEncontrada = () => HttpResponse.json({ message: "Tarjeta no encontrada." }, { status: 404 })

/** Contrato: docs/inicio/contrato-back.md. Solo el rol del piloto (Administrador del establecimiento). */
export const inicioHandlers = [
  // Listas de valores del Inicio (antes que el genérico de /select/:categoria).
  ...Object.entries(LISTAS_INICIO).map(([categoria, valores]) =>
    http.get(`*/api/eval-col/select/${categoria}`, async () => {
      await delay(80)
      return rows(valores.map(([valor, nombre], i) => ({ pk_lista_valor: i + 1, nombre, valor, accion: null })))
    }),
  ),

  // Solo para el selector «Ver como» de los mocks.
  http.get(`${BASE}/mock/roles`, async () => {
    await delay(60)
    return rows(ROLES_INICIO_MOCK.map(({ clave, etiqueta, pantalla }) => ({ clave, etiqueta, pantalla })))
  }),

  // H.1.RGR.1b: solo del Responsable de grupo.
  http.get(`${BASE}/consulta-acudientes`, async () => {
    await delay(200)
    if (!rolActivo().clave.startsWith("RGR")) {
      return HttpResponse.json({ message: "Solo el Responsable de grupo consulta este detalle." }, { status: 403 })
    }
    return rows([{ grupo: "7°A", filas: CONSULTA_ACUDIENTES_7A }])
  }),

  http.get(`${BASE}/contexto`, async () => {
    await delay(150)
    return rows([rolActivo().contexto])
  }),

  // Antes que /tarjetas/:codigo/...: MSW usa el primer match.
  http.post(`${BASE}/tarjetas/lista`, async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as { GRADO_GRUPO?: number | null }
    const visibles = tarjetasVisibles()
    const indicadores = visibles.indicadores.filter(
      (t) => t.codigo !== "GA_HORAS_EFECTIVAS" || indicadoresApagadosDb.horas_efectivas === "S",
    )
    const sinResultados = body.GRADO_GRUPO === 71
    const pendiente = (t: { codigo: string; titulo: string }) => ({ codigo: t.codigo, titulo: t.titulo })
    return rows([
      {
        calculado_en: new Date().toISOString(),
        sin_resultados_filtros: sinResultados,
        atencion: sinResultados ? [] : visibles.atencion.map(pendiente),
        indicadores: sinResultados ? [] : indicadores.map(pendiente),
        accesos_directos: rolActivo().accesosDirectos ?? null,
        hay_tarjetas_nuevas: hayTarjetasNuevas(),
        estudiantes: rolActivo().estudiantes ?? null,
        resumen_estudiante: rolActivo().resumenes ? RESUMEN_ESTUDIANTE : null,
      },
    ])
  }),

  http.post(`${BASE}/tarjetas/:codigo/calculo`, async ({ params, request }) => {
    await delay(250 + Math.random() * 600)
    if (params.codigo === RESUMEN_ESTUDIANTE) {
      const { MATRICULA } = (await request.clone().json()) as { MATRICULA?: number }
      const resumen = MATRICULA == null ? undefined : rolActivo().resumenes?.[MATRICULA]
      return resumen ? rows([{ tarjeta: resumen }]) : noEncontrada()
    }
    const t = tarjetaPorCodigo(String(params.codigo))
    if (!t) return noEncontrada()
    // Como en POST /tarjetas: las de Requiere su atención van tal cual; los indicadores, con umbrales y aviso.
    if (tarjetasVisibles().atencion.some((a) => a.codigo === t.codigo)) return rows([{ tarjeta: t }])
    const body = (await request.json()) as { PERIODO?: string }
    const aviso = body.PERIODO === "PE2" ? "1 período académico no tiene un Segundo período y no se incluye." : null
    return rows([{ tarjeta: { ...conUmbrales(t), aviso_periodo: t.ver ? aviso : null } }])
  }),

  http.post(`${BASE}/tarjetas`, async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as { GRADO_GRUPO?: number | null; PERIODO?: string }
    const visibles = tarjetasVisibles()
    const atencion = visibles.atencion
    // Indicador apagado por la entidad territorial: no aparece en ningún rol (Regla 43).
    const indicadores = visibles.indicadores.filter(
      (t) => t.codigo !== "GA_HORAS_EFECTIVAS" || indicadoresApagadosDb.horas_efectivas === "S",
    )
    // H.1.ADM.1h: una combinación sin datos (en el mock, el grupo 7°A).
    const sinResultados = body.GRADO_GRUPO === 71
    // H.1.ADM.1j: un Período Académico (Fin de semana) no tiene Segundo período.
    const aviso = body.PERIODO === "PE2" ? "1 período académico no tiene un Segundo período y no se incluye." : null
    return rows([
      {
        calculado_en: new Date().toISOString(),
        sin_resultados_filtros: sinResultados,
        atencion: sinResultados ? [] : atencion,
        indicadores: sinResultados ? [] : indicadores.map((t) => ({ ...conUmbrales(t), aviso_periodo: t.ver ? aviso : null })),
        accesos_directos: rolActivo().accesosDirectos ?? null,
        hay_tarjetas_nuevas: hayTarjetasNuevas(),
      },
    ])
  }),

  http.post(`${BASE}/tarjetas/:codigo/ampliar`, async ({ params, request }) => {
    await delay(250)
    const t = tarjetaPorCodigo(String(params.codigo))
    if (!t) return noEncontrada()
    const body = (await request.json()) as { ORDEN?: OrdenAmpliar; DESC?: boolean }
    return rows([tablaAmpliar(conUmbrales(t), body.ORDEN ?? (t.lista ? "URGENCIA" : "VALOR"), Boolean(body.DESC))])
  }),

  http.get(`${BASE}/tarjetas/:codigo/comparacion`, async ({ params }) => {
    await delay(120)
    const codigo = String(params.codigo)
    const t = tarjetaPorCodigo(codigo)
    if (!t) return noEncontrada()
    // El modo es el del engranaje de la tarjeta: edita quien la administra, consulta el Supervisor territorial.
    return rows([{ comparar_con: comparacionDb.get(codigo) ?? t.variacion?.base ?? "PA_ANTERIOR", modo: t.engranaje?.modo ?? "CONSULTAR" }])
  }),

  http.put(`${BASE}/tarjetas/:codigo/comparacion`, async ({ params, request }) => {
    await delay(200)
    const body = (await request.json()) as { COMPARAR_CON: string }
    comparacionDb.set(String(params.codigo), body.COMPARAR_CON as never)
    return rows([{ ok: true }])
  }),

  http.get(`${BASE}/personalizacion`, async () => {
    await delay(150)
    return rows(catalogoPersonalizable())
  }),

  http.put(`${BASE}/personalizacion`, async ({ request }) => {
    await delay(250)
    const body = (await request.json()) as {
      TARJETAS: { CODIGO: string; VISIBLE: "S" | "N"; POSICION: number }[]
      DESCARTADAS: string[]
    }
    guardarPreferencia(body.TARJETAS, body.DESCARTADAS ?? [])
    return rows([{ ok: true }])
  }),

  http.post(`${BASE}/personalizacion/restablecer`, async () => {
    await delay(200)
    restablecerPreferencia()
    return rows([{ ok: true }])
  }),

  http.get(`${BASE}/indicadores/:codigo/configuracion`, async ({ params }) => {
    await delay(150)
    const config = configuracionIndicador(String(params.codigo))
    return config ? rows([config]) : noEncontrada()
  }),

  http.put(`${BASE}/indicadores/:codigo/configuracion`, async ({ params, request }) => {
    await delay(250)
    const body = (await request.json()) as { UMBRAL_MEDIO: number | null; UMBRAL_ALTO: number | null }
    const medio = body.UMBRAL_MEDIO
    const alto = body.UMBRAL_ALTO
    if ((medio == null) !== (alto == null)) {
      return HttpResponse.json({ message: "Complete los dos niveles o ninguno." }, { status: 400 })
    }
    if (medio != null && alto != null && medio >= alto) {
      return HttpResponse.json({ message: "Nivel Medio desde debe ser menor que Nivel Alto desde" }, { status: 400 })
    }
    guardarUmbrales(String(params.codigo), medio, alto)
    return rows([{ ok: true }])
  }),

  http.get(`${BASE}/indicadores/:codigo/desglose/opciones`, async ({ params }) => {
    await delay(150)
    const opciones = opcionesDesglose(String(params.codigo))
    return opciones ? rows([opciones]) : noEncontrada()
  }),

  // Antes que el desglose: MSW toma el primer match.
  http.post(`${BASE}/indicadores/:codigo/desglose/estudiantes`, async ({ params, request }) => {
    await delay(250)
    const body = (await request.json()) as {
      CLAVE: number
      TEXTO?: string
      SEDE?: number | null
      GRADO?: number | null
      PAGE_INDEX?: number
      PAGE_SIZE?: number
    }
    const lista = estudiantesDesglose(String(params.codigo), rolActivo().nivelDesglose === "TERRITORIAL", Number(body.CLAVE))
    if (!lista) return noEncontrada()
    // Busca por nombre o documento, sin tildes ni mayúsculas.
    const sinTildes = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    const texto = sinTildes(body.TEXTO).trim()
    // «Sede y grado» viene como «Sede 2 · 6°»: de ahí salen las opciones de Sede y de Grado de la celda.
    const parte = (f: (typeof lista.filas)[number], i: number) => String(f.c2 ?? "").split(" · ")[i] ?? ""
    const opcionesDe = (i: number) =>
      [...new Set(lista.filas.map((f) => parte(f, i)).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
        .map((nombre, k) => ({ id: k + 1, nombre }))
    const sedes = opcionesDe(0)
    const grados = opcionesDe(1)
    const sede = sedes.find((o) => o.id === body.SEDE)?.nombre
    const grado = grados.find((o) => o.id === body.GRADO)?.nombre
    const filas = lista.filas.filter(
      (f) =>
        (!sede || parte(f, 0) === sede) &&
        (!grado || parte(f, 1) === grado) &&
        (!texto || sinTildes(f.grupo).includes(texto) || sinTildes(f.c1).includes(texto)),
    )
    const tam = body.PAGE_SIZE || 50
    const desde = (body.PAGE_INDEX ?? 0) * tam
    return rows([
      {
        titulo: lista.titulo,
        descripcion: `${lista.filas.length} estudiantes · corte 30/04/2027`,
        columnas: lista.columnas,
        filas: filas.slice(desde, desde + tam),
        total: null,
        total_count: filas.length,
        sedes,
        grados,
      },
    ])
  }),

  http.post(`${BASE}/indicadores/:codigo/desglose`, async ({ params, request }) => {
    await delay(300)
    const codigo = String(params.codigo)
    if (!tarjetaPorCodigo(codigo)) return noEncontrada()
    const body = (await request.json()) as {
      AGRUPAR_POR: AgrupacionDesglose | null
      MOSTRAR: MostrarDesglose
      FILTROS?: Record<string, number[]>
      TEXTO?: string
      CICLO?: number
    }
    return rows([desglose(codigo, body.AGRUPAR_POR, body.MOSTRAR ?? "RESULTADO", body.FILTROS ?? {}, body.TEXTO ?? "", body.CICLO)])
  }),

  http.get(`${BASE}/indicadores-apagados`, async () => {
    await delay(120)
    return rows([indicadoresApagadosDb])
  }),

  http.put(`${BASE}/indicadores-apagados`, async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { HORAS_EFECTIVAS: "S" | "N" }
    indicadoresApagadosDb.horas_efectivas = body.HORAS_EFECTIVAS
    return rows([{ ok: true }])
  }),

  http.get(`${BASE}/corte`, async () => {
    await delay(120)
    return rows([corteDb])
  }),

  http.put(`${BASE}/corte`, async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { MESES_ENTRE_CORTES: number; DIA_CORTE: number }
    corteDb.meses_entre_cortes = body.MESES_ENTRE_CORTES
    corteDb.dia_corte = body.DIA_CORTE
    return rows([{ ok: true }])
  }),
]
