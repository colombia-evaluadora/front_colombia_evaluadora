import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de Mi evaluación (docs/evaluacion-desempeno/contrato-back.md, §7) contra el mock de MSW.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoEvaluacionesHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-evaluaciones")
const { evaluacionDesempenoValoracionHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-valoracion")
const { evaluacionDesempenoMiEvaluacionHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-mi-evaluacion")
const { reiniciarConfiguracionDesempeno } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, buscarEvaluacion, evaluacionesDb, EVALUACION } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const q = await import("@/features/evaluacion-desempeno/api/query/use-mi-evaluacion-query")
const qf = await import("@/features/evaluacion-desempeno/api/query/use-evaluaciones-query")
const qv = await import("@/features/evaluacion-desempeno/api/query/use-valoracion-query")
const m = await import("@/features/evaluacion-desempeno/api/mutations/mi-evaluacion")
const me = await import("@/features/evaluacion-desempeno/api/mutations/evaluaciones")

const server = setupServer(
  ...evaluacionDesempenoHandlers,
  ...evaluacionDesempenoEvaluacionesHandlers,
  ...evaluacionDesempenoValoracionHandlers,
  ...evaluacionDesempenoMiEvaluacionHandlers,
)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  reiniciarConfiguracionDesempeno()
  reiniciarCiclos()
  reiniciarEvaluaciones()
  forzarFuncionMock("EVALUADO")
})

const status = (e: unknown) => (e as { response?: { status?: number } }).response?.status
const mensaje = (e: unknown) => (e as { response?: { data?: { message?: string } } }).response?.data?.message
const pdf = (nombre = "soporte.pdf") => new File(["%PDF-1.4"], nombre, { type: "application/pdf" })
const mia = async () => (await q.fetchMiEvaluacion())!
/** Id de la evaluación de Samuel Bernal (la notificada con plan de «Ver como»). */
const samuel = () => evaluacionesDb.find((e) => e.funcionario.nombre === "Samuel Bernal" && e.cicloId === 1)!.id

describe("Mi evaluación en seguimiento (D.6.MIE.1 y 5)", () => {
  it("devuelve la evaluación propia con la función evaluado y las pestañas del evaluado, sin Notificación", async () => {
    const r = await mia()
    expect(r.ficha.id).toBe(EVALUACION.JUAN_RAMIREZ)
    expect(r.ficha.funcion).toBe("EVALUADO")
    expect(r.ficha.estado).toBe("EN_SEGUIMIENTO")
    expect(r.ficha.pestanas).toEqual(["RESUMEN", "COMPROMISOS", "EVIDENCIAS", "SEGUIMIENTOS", "VALORACION", "PLAN", "ANTERIORES"])
    expect(r.ficha.etapaActual).toEqual({ nombre: "Seguimiento II", hasta: "2026-09-30" })
    expect(r.ficha.evaluador).toEqual({ nombre: "Martha López", cargo: "rector" })
    expect(r.resumenSeguimientos).toBe("Seguimiento I registrado el 12/06/2026")
    expect(r.resumenCompromisos).toBe("1 concertado, 1 por aceptar")
    expect(r.autorizaNotificacionElectronica).toBe(true)
    expect(r.puede).toMatchObject({ autorizarNotificacion: true, recusar: true, presentarRecurso: false })
    expect(r.ficha.puede).toMatchObject({ proponerCompromiso: true, aportarEvidencia: true, descargarProtocolo: false })
  })

  it("Regla 3: antes de Notificada no llegan calificación, nivel, promedios ni puntajes", async () => {
    const r = await mia()
    expect(r.resultado).toBeNull()
    const crudo = JSON.stringify(r)
    expect(crudo).not.toMatch(/calificacion|puntaje|promedio/i)
    // La pestaña Valoración llega reservada (el borrador de la final existe, pero no se manda).
    const v = await qv.fetchValoraciones(EVALUACION.JUAN_RAMIREZ)
    expect(v.reservada).toBe(true)
    expect(v.valoraciones).toEqual([])
    expect(v.calificacionFinal).toBeNull()
  })

  it("apaga y prende la autorización de la notificación electrónica", async () => {
    await m.autorizarNotificacionElectronica(false)
    expect((await mia()).autorizaNotificacionElectronica).toBe(false)
    expect(buscarEvaluacion(EVALUACION.JUAN_RAMIREZ)!.autorizacionElectronica!.autoriza).toBe(false)
    await m.autorizarNotificacionElectronica(true)
    const r = await mia()
    expect(r.autorizaNotificacionElectronica).toBe(true)
    expect(r.autorizadaEl?.slice(0, 10)).toBe("2026-12-04")
  })

  it("venció la valoración final sin hacerse: solicita la evaluación una vez y avisa al evaluador y al superior", async () => {
    expect((await mia()).puede.solicitarEvaluacion).toBe(true)
    const r = await m.solicitarEvaluacion()
    expect(r.avisados).toEqual(["Martha López (evaluador)", "Raúl Méndez (superior jerárquico)"])
    const despues = await mia()
    expect(despues.puede.solicitarEvaluacion).toBe(false)
    expect(despues.evaluacionSolicitadaEl).toBe("2026-12-04")
    expect(despues.motivos.solicitarEvaluacion).toBe("Ya la solicitó el 04/12/2026.")
    expect(status(await m.solicitarEvaluacion().catch((e) => e))).toBe(409)
  })

  it("no presenta recurso antes de notificar", async () => {
    const r = await mia()
    expect(r.tiposRecurso).toEqual([])
    expect(r.motivos.presentarRecurso).toBe("El recurso se presenta cuando la evaluación esté notificada.")
    const e = await m.presentarRecurso({ tipo: "REPOSICION", motivos: "No estoy de acuerdo.", soportes: [] }).catch((x) => x)
    expect(status(e)).toBe(409)
  })

  it("presenta la solicitud sobre el evaluador (recusación): marca la evaluación y no se repite", async () => {
    await m.presentarRecusacion({ causal: "Enemistad manifiesta con la evaluadora.", soportes: [pdf()] })
    const e = buscarEvaluacion(EVALUACION.JUAN_RAMIREZ)!
    expect(e.conSolicitud).toBe(true)
    expect(e.solicitudes).toMatchObject([{ tipo: "RECUSACION", estado: "PRESENTADA", evaluador: "Martha López", soportes: ["soporte.pdf"] }])
    const r = await mia()
    expect(r.ficha.conSolicitud).toBe(true)
    expect(r.puede.recusar).toBe(false)
    expect(status(await m.presentarRecusacion({ causal: "Otra vez.", soportes: [] }).catch((x) => x))).toBe(409)
  })

  it("un impedimento del evaluador sin decidir no impide recusar", async () => {
    const e = buscarEvaluacion(EVALUACION.JUAN_RAMIREZ)!
    e.solicitudes = [
      {
        id: 9901,
        tipo: "IMPEDIMENTO",
        presentada: "2026-12-01",
        causal: "Parentesco con el evaluado.",
        soportes: [],
        presentadaPor: { nombre: "Martha López", funcion: "EVALUADOR" },
        evaluador: "Martha López",
        estado: "PRESENTADA",
        decision: null,
      },
    ]
    e.conSolicitud = true
    const r = await mia()
    expect([r.puede.recusar, r.motivos.recusar]).toEqual([true, null])
    await m.presentarRecusacion({ causal: "Enemistad manifiesta con la evaluadora.", soportes: [] })
    expect(e.solicitudes.map((s) => s.tipo).sort()).toEqual(["IMPEDIMENTO", "RECUSACION"])
    expect((await mia()).puede.recusar).toBe(false)
  })

  it("valida la recusación: causal obligatoria, hasta 3 soportes de PDF o imágenes", async () => {
    expect(mensaje(await m.presentarRecusacion({ causal: " ", soportes: [] }).catch((x) => x))).toMatch(/obligatori/)
    const cuatro = [pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf"), pdf("d.pdf")]
    expect(status(await m.presentarRecusacion({ causal: "Causal.", soportes: cuatro }).catch((x) => x))).toBe(400)
    expect(status(await m.presentarRecusacion({ causal: "Causal.", soportes: [pdf("acta.docx")] }).catch((x) => x))).toBe(400)
  })

  it("registra sus observaciones en un seguimiento mientras la etapa está abierta, una vez", async () => {
    const e = buscarEvaluacion(EVALUACION.JUAN_RAMIREZ)!
    const [s1] = await qf.fetchSeguimientos(e.id)
    // El 04/12/2026 la etapa del Seguimiento I (hasta el 30/06) ya cerró.
    expect(s1.puedeObservarEvaluado).toBe(false)
    expect(status(await me.observarSeguimientoEvaluado({ id: s1.id, observaciones: "Acepto." }).catch((x) => x))).toBe(409)
  })
})

describe("Mi evaluación notificada (D.6.MIE.2 y 3)", () => {
  beforeEach(() => forzarFuncionMock("EVALUADO_NOTIFICADO"))

  it("desde Notificada llegan la calificación final, el nivel, los promedios y el plazo para recurrir", async () => {
    const r = await mia()
    expect(r.ficha.id).toBe(samuel())
    expect(r.ficha.estado).toBe("NOTIFICADA")
    expect(r.resultado).not.toBeNull()
    expect(r.resultado!.calificacionFinal).toBeGreaterThan(0)
    expect(["SOBRESALIENTE", "SATISFACTORIO", "NO_SATISFACTORIO"]).toContain(r.resultado!.nivel)
    expect(r.resultado!.promedioFuncional).not.toBeNull()
    expect(r.notificadaEl).toBe("2026-11-24")
    expect(r.recursoHasta).toBe("2026-12-09")
    expect(r.tiposRecurso).toEqual(["REPOSICION", "APELACION"])
    expect(r.ficha.puede.descargarProtocolo).toBe(true)
    expect(r.ficha.puede.aportarEvidencia).toBe(false)
    expect(r.puede.autorizarNotificacion).toBe(false)
  })

  it("presentar un recurso deja la evaluación En recurso, con el plazo para resolver, y queda para la fase 5", async () => {
    const r = await m.presentarRecurso({ tipo: "REPOSICION", motivos: "Solicito revisar el puntaje de Liderazgo.", soportes: [pdf(), pdf("acta.docx")] })
    expect(r.plazo).toBe("Se resolverá en 15 días hábiles desde su presentación.")
    expect(r.resolver_hasta).toBe("2026-12-29")
    const e = buscarEvaluacion(samuel())!
    expect(e.estado).toBe("EN_RECURSO")
    expect(e.recursos).toMatchObject([
      { tipo: "REPOSICION", estado: "PRESENTADO", resuelve: "EVALUADOR", estadoAnterior: "NOTIFICADA", soportes: ["soporte.pdf", "acta.docx"], resolucion: null },
    ])
    const despues = await mia()
    expect(despues.ficha.estado).toBe("EN_RECURSO")
    expect(despues.recursoPresentado).toMatchObject({ tipo: "REPOSICION", resolverHasta: "2026-12-29" })
    expect(despues.puede.presentarRecurso).toBe(false)
    // La evaluadora la ve En recurso en su listado.
    forzarFuncionMock("ADM")
    const fila = (await qf.fetchEvaluaciones({ buscar: "Samuel Bernal", ciclo: 2026, estado: "", tipoEvaluado: "", conPendientes: null, page: 0, pageSize: 50 })).rows[0]
    expect(fila.estado).toBe("EN_RECURSO")
    expect(fila.puede.resolverRecurso).toBe(true)
  })

  it("valida el recurso: tipo, motivos hasta 3000 y hasta 5 soportes de 10 MB sin ejecutables", async () => {
    expect(status(await m.presentarRecurso({ tipo: "", motivos: "Motivos.", soportes: [] }).catch((x) => x))).toBe(400)
    expect(status(await m.presentarRecurso({ tipo: "APELACION", motivos: "x".repeat(3001), soportes: [] }).catch((x) => x))).toBe(400)
    const seis = Array.from({ length: 6 }, (_, i) => pdf(`s${i}.pdf`))
    expect(status(await m.presentarRecurso({ tipo: "APELACION", motivos: "Motivos.", soportes: seis }).catch((x) => x))).toBe(400)
    expect(status(await m.presentarRecurso({ tipo: "APELACION", motivos: "Motivos.", soportes: [pdf("virus.exe")] }).catch((x) => x))).toBe(400)
    expect(buscarEvaluacion(samuel())!.estado).toBe("NOTIFICADA")
  })

  it("la Valoración del evaluado notificado trae solo lo registrado", async () => {
    const v = await qv.fetchValoraciones(samuel())
    expect(v.reservada).toBe(false)
    expect(v.valoraciones.length).toBeGreaterThan(0)
    expect(v.valoraciones.every((x) => x.estado === "REGISTRADA")).toBe(true)
  })
})

describe("Evaluaciones anteriores (D.6.MIE.11)", () => {
  it("lista los ciclos En firme propios con su nivel, sin puntajes ni calificación", async () => {
    const r = await q.fetchEvaluacionesAnteriores()
    expect(r.map((x) => [x.ciclo, x.establecimiento])).toEqual([
      [2025, "IE Central"],
      [2024, "IE Central"],
    ])
    expect(r.every((x) => x.nivel != null && x.enFirmeDesde != null)).toBe(true)
    expect(JSON.stringify(r)).not.toMatch(/calificacion|puntaje|promedio/i)
  })
})

describe("sin evaluación (D.6.MIE.6)", () => {
  it.each(["ATE", "STE"])("%s no tiene evaluación: rows vacío y 404 al presentar", async (clave) => {
    forzarFuncionMock(clave)
    expect(await q.fetchMiEvaluacion()).toBeNull()
    expect(status(await m.solicitarEvaluacion().catch((x) => x))).toBe(404)
  })
})

describe("datos de recursos y solicitudes para la fase 5", () => {
  it("Luisa Duarte con su reposición, Rosa Beltrán con su apelación y Sandra Pineda con su recusación", () => {
    expect(buscarEvaluacion(EVALUACION.LUISA_DUARTE)!.recursos).toMatchObject([{ tipo: "REPOSICION", presentado: "2026-12-03T10:42", estado: "PRESENTADO" }])
    const rosa = evaluacionesDb.find((e) => e.funcionario.nombre === "Rosa Beltrán" && e.estado === "EN_RECURSO")!
    expect(rosa.recursos).toMatchObject([{ tipo: "APELACION", resuelve: "SUPERIOR", estado: "PRESENTADO" }])
    expect(rosa.fechas.notificada! < rosa.recursos![0].presentado).toBe(true)
    const sandra = buscarEvaluacion(EVALUACION.SANDRA_PINEDA)!
    expect(sandra.conSolicitud).toBe(true)
    expect(sandra.solicitudes).toMatchObject([{ tipo: "RECUSACION", evaluador: "Martha López", estado: "PRESENTADA" }])
  })
})

describe("Evidencia del sistema (D.7.SIS.1 y 2)", async () => {
  const qs = await import("@/features/evaluacion-desempeno/api/query/use-evidencia-sistema-query")
  const ms = await import("@/features/evaluacion-desempeno/api/mutations/evidencia-sistema")

  it("ofrece el resumen sin datos de estudiantes y lo adjunta una sola vez como evidencia del evaluado", async () => {
    const r = (await qs.fetchEvidenciaSistema())!
    expect(r).toMatchObject({ disponible: true, decision: null, puedeDecidir: true })
    expect(r.indicadores.map((i) => i.id)).toEqual(["programadas", "en_curso", "por_calificar", "retrasadas", "resultados", "asistencias"])
    const id = (await mia()).ficha.id
    const competencia = (await qf.fetchCompetenciasEvaluacion(id))[0].id
    await ms.adjuntarEvidenciaSistema({ competencias: [competencia], descripcion: r.descripcionSugerida! })
    const evidencias = await qf.fetchEvidencias(id)
    expect(evidencias.at(-1)).toMatchObject({ tipo: "REGISTRO_ACADEMICO", aportadaPor: { funcion: "EVALUADO" } })
    expect(await qs.fetchResumenesSistema(id)).toEqual([{ fkEvidencia: evidencias.at(-1)!.id, periodo: r.periodo, indicadores: r.indicadores }])
    expect(await qs.fetchEvidenciaSistema()).toMatchObject({ decision: "ADJUNTADA", puedeDecidir: false })
    await expect(ms.descartarEvidenciaSistema()).rejects.toSatisfy((e) => status(e) === 400)
  })

  it("sin competencias no adjunta", async () => {
    await expect(ms.adjuntarEvidenciaSistema({ competencias: [], descripcion: "Resumen del período" })).rejects.toSatisfy((e) => status(e) === 400)
  })
})
