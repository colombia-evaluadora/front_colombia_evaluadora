import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de Evaluaciones y ficha (docs/evaluacion-desempeno/contrato-back.md, §4.1 a §4.5) contra el mock de MSW.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoEvaluacionesHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-evaluaciones")
const { reiniciarConfiguracionDesempeno } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, EVALUACION } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const q = await import("@/features/evaluacion-desempeno/api/query/use-evaluaciones-query")
const m = await import("@/features/evaluacion-desempeno/api/mutations/evaluaciones")

const server = setupServer(...evaluacionDesempenoHandlers, ...evaluacionDesempenoEvaluacionesHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  reiniciarConfiguracionDesempeno()
  reiniciarCiclos()
  reiniciarEvaluaciones()
  forzarFuncionMock("ADM")
})

const status = (e: unknown) => (e as { response?: { status?: number } }).response?.status
const mensaje = (e: unknown) => (e as { response?: { data?: { message?: string } } }).response?.data?.message
const todos = { buscar: "", ciclo: null, estado: "" as const, tipoEvaluado: "" as const, conPendientes: null, page: 0, pageSize: 50 }
const pdf = (nombre = "soporte.pdf") => new File(["%PDF-1.4"], nombre, { type: "application/pdf" })
/** Regla 3: ninguna respuesta lleva calificaciones, puntajes ni nivel. */
const sinResultados = (x: unknown) => expect(JSON.stringify(x)).not.toMatch(/calificacion|puntaje|"nivel"/i)
const { JUAN_RAMIREZ: JUAN, SANDRA_PINEDA: SANDRA, LUISA_DUARTE: LUISA, CARMEN_MEDINA: CARMEN } = EVALUACION

describe("listado por función (D.2.LIS.1 a 3)", () => {
  it("la evaluadora ve las 38 evaluaciones del ciclo 2026 con etapa, fecha límite y pendientes de D.2.LIS.1", async () => {
    const r = await q.fetchEvaluaciones({ ...todos, ciclo: 2026 })
    expect(r.totalCount).toBe(38)
    const fila = (id: number) => r.rows.find((x) => x.id === id)!
    expect([JUAN, CARMEN, LUISA, SANDRA].map((id) => [fila(id).funcionario.nombre, fila(id).estado, fila(id).etapaActual, fila(id).limite, fila(id).pendientes])).toEqual([
      ["Juan Ramírez", "EN_SEGUIMIENTO", "Seguimiento II", "2026-09-30", 2],
      ["Carmen Medina", "VALORADA", "Notificación y recursos", "2026-12-18", 1],
      ["Luisa Duarte", "EN_RECURSO", "Notificación y recursos", "2026-12-18", 1],
      ["Sandra Pineda", "EN_SEGUIMIENTO", "Valoración final", "2026-11-30", 3],
    ])
    expect(fila(SANDRA).conSolicitud).toBe(true)
    expect(fila(JUAN).funcion).toBe("EVALUADOR")
    expect(fila(JUAN).puede).toMatchObject({ abrirFicha: true, registrarSeguimiento: true, aportarEvidencia: true, registrarValoracion: true, anular: true, reasignarEvaluador: false })
    // Con una solicitud sobre el evaluador no se registra la valoración.
    expect(fila(SANDRA).puede.registrarValoracion).toBe(false)
    // Después de notificar ya no anula el evaluador.
    expect(fila(LUISA).puede.anular).toBe(false)
    sinResultados(r.rows)
  })

  it("filtra por ciclo, estado, tipo de evaluado, con pendientes y por nombre o documento", async () => {
    expect((await q.fetchEvaluaciones({ ...todos, ciclo: 2025 })).totalCount).toBe(36)
    expect((await q.fetchEvaluaciones({ ...todos, ciclo: 2026, estado: "EN_RECURSO" })).rows.map((x) => x.funcionario.nombre)).toEqual(["Luisa Duarte"])
    const coordinadores = await q.fetchEvaluaciones({ ...todos, ciclo: 2026, tipoEvaluado: "COORDINADOR" })
    expect(coordinadores.rows.every((x) => x.tipoEvaluado === "COORDINADOR")).toBe(true)
    const conPendientes = await q.fetchEvaluaciones({ ...todos, ciclo: 2026, conPendientes: true })
    expect(conPendientes.rows.every((x) => x.pendientes > 0)).toBe(true)
    expect(conPendientes.rows.map((x) => x.id)).toEqual(expect.arrayContaining([JUAN, CARMEN, LUISA, SANDRA]))
    expect((await q.fetchEvaluaciones({ ...todos, buscar: "ramirez" })).rows.map((x) => x.id)).toContain(JUAN)
    expect((await q.fetchEvaluaciones({ ...todos, ciclo: 2026, buscar: "79445120" })).rows.map((x) => x.id)).toEqual([JUAN])
  })

  it("el apoyo ve solo las evaluaciones que apoya, sin anular ni valorar", async () => {
    forzarFuncionMock("APOYO")
    const r = await q.fetchEvaluaciones(todos)
    expect(r.rows.map((x) => [x.funcionario.nombre, x.funcion])).toEqual([["Juan Ramírez", "APOYO"]])
    expect(r.rows[0].puede).toMatchObject({ registrarSeguimiento: true, aportarEvidencia: true, registrarValoracion: false, anular: false })
  })

  it("el superior jerárquico ve las de los establecimientos desde Notificada y anula antes de En firme", async () => {
    forzarFuncionMock("SUP")
    const r = await q.fetchEvaluaciones({ ...todos, pageSize: 1000 })
    expect(r.totalCount).toBeGreaterThan(0)
    expect(r.rows.every((x) => ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"].includes(x.estado) && x.funcion === "SUPERIOR")).toBe(true)
    const luisa = r.rows.find((x) => x.id === LUISA)!
    expect(luisa.puede).toMatchObject({ abrirFicha: true, anular: true, aportarEvidencia: false })
    expect(r.rows.find((x) => x.estado === "EN_FIRME")!.puede.anular).toBe(false)
    sinResultados(r.rows)
  })

  it("el Administrador territorial ve su alcance sin ficha: reasigna en curso y anula por autoridad las En firme (D.2.LIS.5)", async () => {
    forzarFuncionMock("ATE")
    const enFirme = await q.fetchEvaluaciones({ ...todos, ciclo: 2026, estado: "EN_FIRME" })
    expect(enFirme.totalCount).toBeGreaterThan(11)
    expect(new Set(enFirme.rows.map((x) => x.establecimiento)).size).toBeGreaterThan(1)
    expect(enFirme.rows[0].enFirmeDesde).toBeTruthy()
    expect(enFirme.rows[0].puede).toMatchObject({ abrirFicha: false, anularAutoridad: true, reasignarEvaluador: false })
    const juan = (await q.fetchEvaluaciones({ ...todos, buscar: "Juan Ramírez" })).rows[0]
    expect(juan.puede).toMatchObject({ reasignarEvaluador: true, anularAutoridad: false })
    await expect(q.fetchFicha(JUAN)).rejects.toSatisfy((e) => status(e) === 403)
  })
})

describe("ficha: resumen y pestañas (D.2.FIC.1 y 1a)", () => {
  it("la evaluadora ve el resumen de Juan Ramírez con sus seis pestañas", async () => {
    const f = await q.fetchFicha(JUAN)
    expect(f).toMatchObject({
      funcion: "EVALUADOR",
      persona: "Martha López",
      estado: "EN_SEGUIMIENTO",
      evaluado: { nombre: "Juan Ramírez", tipoDocumento: "CC", documento: "79445120", tipoEvaluado: "DOCENTE" },
      evaluador: { nombre: "Martha López", cargo: "rector" },
      apoyos: [{ nombre: "Carmen Medina" }],
      etapaActual: { nombre: "Seguimiento II", hasta: "2026-09-30" },
      pendientes: { cantidad: 2, detalle: "un seguimiento y una evidencia por aportar" },
      planAnterior: null,
    })
    expect(f.pestanas).toEqual(["RESUMEN", "COMPROMISOS", "EVIDENCIAS", "SEGUIMIENTOS", "VALORACION_PRELIMINAR", "VALORACION"])
    expect(f.puede).toMatchObject({ proponerCompromiso: true, aportarEvidencia: true, registrarSeguimiento: true, observarSeguimiento: false })
  })

  it("Sandra Pineda trae el plan del ciclo anterior (No satisfactorio) solo para el evaluador", async () => {
    const f = await q.fetchFicha(SANDRA)
    expect(f.conSolicitud).toBe(true)
    expect(f.planAnterior).toMatchObject({ ciclo: 2025, nivel: "NO_SATISFACTORIO", estadoPlan: "CONCERTADO" })
    expect(f.planAnterior!.acciones.map((a) => a.estado)).toEqual(["CUMPLIDA", "EN_CURSO", "NO_CUMPLIDA"])
    expect(f.pendientes).toEqual({ cantidad: 3, detalle: "2 evidencias por aportar y la valoración final" })
  })

  it("el apoyo ve la ficha sin Valoración ni Plan y sin resultados; no ve las que no apoya", async () => {
    forzarFuncionMock("APOYO")
    const f = await q.fetchFicha(JUAN)
    expect(f.funcion).toBe("APOYO")
    expect(f.pestanas).toEqual(["RESUMEN", "COMPROMISOS", "EVIDENCIAS", "SEGUIMIENTOS", "VALORACION_PRELIMINAR"])
    expect(f.puede).toMatchObject({ proponerCompromiso: false, registrarSeguimiento: false, observarSeguimiento: true })
    sinResultados(f)
    await expect(q.fetchFicha(SANDRA)).rejects.toSatisfy((e) => status(e) === 404)
  })

  it("el superior ve la Notificación y no la Valoración", async () => {
    forzarFuncionMock("SUP")
    const f = await q.fetchFicha(LUISA)
    expect(f.funcion).toBe("SUPERIOR")
    expect(f.pestanas).toContain("NOTIFICACION")
    expect(f.pestanas).not.toContain("VALORACION")
    sinResultados(f)
  })

  it("la competencias del protocolo congelado aplican al tipo de evaluado", async () => {
    const c = await q.fetchCompetenciasEvaluacion(JUAN)
    expect(c.map((x) => x.nombre)).toEqual(["Gestión académica", "Gestión administrativa", "Liderazgo", "Trabajo en equipo", "Comunicación"])
  })
})

describe("compromisos (D.2.FIC.2, 10 y 11)", () => {
  it("lista los dos de Juan Ramírez; decide solo la parte que no propuso", async () => {
    const c = await q.fetchCompromisos(JUAN)
    expect(c.map((x) => [x.competencia, x.propuestoPor.nombre, x.propuestoPor.funcion, x.estado, x.puedeDecidir])).toEqual([
      ["Gestión académica", "Martha López", "EVALUADOR", "CONCERTADO", false],
      ["Trabajo en equipo", "Juan Ramírez", "EVALUADO", "EN_CONCERTACION", true],
    ])
    forzarFuncionMock("APOYO")
    expect((await q.fetchCompromisos(JUAN)).every((x) => !x.puedeDecidir)).toBe(true)
    await expect(m.decidirCompromiso({ id: c[1].id, decision: "ACEPTAR", observaciones: "" })).rejects.toSatisfy((e) => status(e) === 409)
  })

  it("devolver pide observaciones; aceptar deja el compromiso Concertado", async () => {
    const [, enConcertacion] = await q.fetchCompromisos(JUAN)
    await expect(m.decidirCompromiso({ id: enConcertacion.id, decision: "DEVOLVER", observaciones: "corto" })).rejects.toSatisfy((e) => status(e) === 400)
    await m.decidirCompromiso({ id: enConcertacion.id, decision: "DEVOLVER", observaciones: "Precisar a qué área corresponde la jornada y cuántas sesiones incluye." })
    const devuelto = (await q.fetchCompromisos(JUAN))[1]
    expect(devuelto).toMatchObject({ estado: "DEVUELTO", puedeDecidir: false })
    expect(devuelto.observaciones).toMatch(/Precisar/)
    await expect(m.decidirCompromiso({ id: enConcertacion.id, decision: "ACEPTAR", observaciones: "" })).rejects.toSatisfy((e) => status(e) === 409)
  })

  it("propone el evaluador (nace En concertación); el apoyo no propone", async () => {
    const valores = { competenciaId: 6, compromiso: "Liderar una jornada de planeación con el área.", evidenciaEsperada: "Acta de la jornada", fechaRevision: "2026-09-30" }
    await m.proponerCompromiso({ evaluacionId: JUAN, valores })
    const nuevo = (await q.fetchCompromisos(JUAN)).at(-1)!
    expect(nuevo).toMatchObject({ estado: "EN_CONCERTACION", propuestoPor: { nombre: "Martha López", funcion: "EVALUADOR" }, puedeDecidir: false })
    await expect(m.proponerCompromiso({ evaluacionId: JUAN, valores: { ...valores, compromiso: "Muy corto" } })).rejects.toSatisfy((e) => status(e) === 400)
    await expect(m.proponerCompromiso({ evaluacionId: JUAN, valores: { ...valores, competenciaId: 5 } })).rejects.toSatisfy(
      (e) => mensaje(e) === "Elija una competencia del protocolo que aplique al tipo de evaluado.",
    )
    forzarFuncionMock("APOYO")
    await expect(m.proponerCompromiso({ evaluacionId: JUAN, valores })).rejects.toSatisfy((e) => status(e) === 403)
  })

  it("aceptar la evidencia esperada pendiente suma a los pendientes del listado", async () => {
    const [, enConcertacion] = await q.fetchCompromisos(JUAN)
    await m.decidirCompromiso({ id: enConcertacion.id, decision: "ACEPTAR", observaciones: "" })
    expect((await q.fetchFicha(JUAN)).pendientes).toEqual({ cantidad: 3, detalle: "un seguimiento y 2 evidencias por aportar" })
  })
})

describe("evidencias (D.2.FIC.3, 12 y 13)", () => {
  it("lista la carpeta de Juan Ramírez; cada quien retira solo lo propio", async () => {
    const ev = await q.fetchEvidencias(JUAN)
    expect(ev.map((x) => [x.fecha, x.tipo, x.competencias.map((c) => c.nombre).join("; "), x.descripcion, x.aportadaPor.nombre, x.puedeRetirar])).toEqual([
      ["2026-03-12", "PLANEACION", "Gestión académica", "Plan de aula del primer período", "Juan Ramírez", false],
      ["2026-05-22", "OBSERVACION_CLASE", "Gestión académica; Comunicación", "Registro de la visita al grupo 7A", "Carmen Medina", false],
      ["2026-06-18", "SEGUIMIENTO", "Liderazgo", "Acta de la reunión de área", "Martha López", true],
    ])
    forzarFuncionMock("APOYO")
    expect((await q.fetchEvidencias(JUAN)).map((x) => x.puedeRetirar)).toEqual([false, true, false])
    await expect(m.retirarEvidencia(ev[2].id)).rejects.toSatisfy((e) => status(e) === 403)
  })

  it("retirar no elimina: deja de mostrarse", async () => {
    const ev = await q.fetchEvidencias(JUAN)
    await m.retirarEvidencia(ev[2].id)
    expect((await q.fetchEvidencias(JUAN)).map((x) => x.id)).not.toContain(ev[2].id)
    await expect(m.retirarEvidencia(ev[2].id)).rejects.toSatisfy((e) => status(e) === 404)
  })

  it("aporta con hasta 5 archivos sin ejecutables, solo En seguimiento", async () => {
    const valores = { tipo: "SEGUIMIENTO", fecha: "2026-06-18", competencias: [4], descripcion: "Acta de la reunión de área del segundo período.", archivos: [pdf("acta.pdf")] }
    await m.aportarEvidencia({ evaluacionId: JUAN, valores })
    const nueva = (await q.fetchEvidencias(JUAN)).find((x) => x.descripcion === valores.descripcion)!
    expect(nueva).toMatchObject({ aportadaPor: { nombre: "Martha López", funcion: "EVALUADOR" }, archivos: [{ nombre: "acta.pdf" }], puedeRetirar: true })
    await expect(m.aportarEvidencia({ evaluacionId: JUAN, valores: { ...valores, archivos: [pdf("virus.exe")] } })).rejects.toSatisfy((e) =>
      /ejecutable/.test(mensaje(e) ?? ""),
    )
    await expect(m.aportarEvidencia({ evaluacionId: JUAN, valores: { ...valores, fecha: "2026-12-20" } })).rejects.toSatisfy((e) => status(e) === 400)
    await expect(m.aportarEvidencia({ evaluacionId: CARMEN, valores })).rejects.toSatisfy((e) => status(e) === 409)
  })
})

describe("seguimientos (D.2.FIC.4, 14 y 14a)", () => {
  it("trae todos los ítems, también el que aún no se registra", async () => {
    const s = await q.fetchSeguimientos(JUAN)
    expect(s.map((x) => [x.etapa, x.registrado, x.fecha, x.hasta, x.puedeRegistrar])).toEqual([
      ["Seguimiento I", true, "2026-06-12", "2026-06-30", false],
      ["Seguimiento II", false, null, "2026-09-30", true],
    ])
    expect(s[0].observacionesApoyo).toMatch(/grupo 7A/)
  })

  it("el evaluador registra una vez: no se modifica (Regla 16) y baja los pendientes", async () => {
    const datos = { evaluacionId: JUAN, etapaId: 13, fecha: "2026-09-18", observaciones: "Avanza en el trabajo con el área; la jornada quedó programada.", acuerdos: "" }
    await m.registrarSeguimiento(datos)
    await expect(m.registrarSeguimiento(datos)).rejects.toSatisfy((e) => status(e) === 409)
    await expect(m.registrarSeguimiento({ ...datos, etapaId: 12 })).rejects.toSatisfy((e) => /no se modifica/.test(mensaje(e) ?? ""))
    // Con los seguimientos al día, la evaluación pasa a la valoración final.
    expect((await q.fetchFicha(JUAN)).pendientes).toEqual({ cantidad: 2, detalle: "una evidencia por aportar y la valoración final" })
    forzarFuncionMock("APOYO")
    await expect(m.registrarSeguimiento(datos)).rejects.toSatisfy((e) => status(e) === 403)
  })

  it("el apoyo escribe sus observaciones una vez, en el seguimiento que no las tiene", async () => {
    forzarFuncionMock("APOYO")
    const [primero, segundo] = await q.fetchSeguimientos(JUAN)
    expect([primero.puedeObservarApoyo, segundo.puedeObservarApoyo]).toEqual([false, true])
    await m.observarSeguimientoApoyo({ id: segundo.id, fecha: "2026-09-18", observaciones: "Se observó la clase de 7A con buena participación." })
    expect((await q.fetchSeguimientos(JUAN))[1]).toMatchObject({ registrado: false, puedeObservarApoyo: false, fechaApoyo: "2026-09-18" })
    await expect(m.observarSeguimientoApoyo({ id: primero.id, fecha: "2026-06-18", observaciones: "Otra observación del apoyo." })).rejects.toSatisfy(
      (e) => status(e) === 409,
    )
  })
})

describe("anular y reasignar (D.2.LIS.4 y 6, D.2.FIC.9)", () => {
  it("el evaluador anula antes de notificar; la anulada deja de mostrarse", async () => {
    await expect(m.anularEvaluacion({ id: JUAN, motivo: "corto" })).rejects.toSatisfy((e) => status(e) === 400)
    await m.anularEvaluacion({ id: JUAN, motivo: "Se registró en el ciclo equivocado." })
    expect((await q.fetchEvaluaciones(todos)).rows.map((x) => x.id)).not.toContain(JUAN)
    expect((await q.fetchEvaluaciones({ ...todos, estado: "ANULADA" })).rows.map((x) => x.id)).toEqual([JUAN])
    await expect(m.anularEvaluacion({ id: LUISA, motivo: "Se registró en el ciclo equivocado." })).rejects.toSatisfy((e) => status(e) === 409)
  })

  it("el superior anula después de notificar", async () => {
    forzarFuncionMock("SUP")
    await m.anularEvaluacion({ id: LUISA, motivo: "Decisión del superior jerárquico tras revisar el caso." })
    forzarFuncionMock("ADM")
    expect((await q.fetchEvaluaciones({ ...todos, estado: "ANULADA" })).rows.map((x) => x.id)).toEqual([LUISA])
  })

  it("el Administrador territorial anula una En firme por autoridad, con soporte", async () => {
    forzarFuncionMock("ATE")
    const enFirme = (await q.fetchEvaluaciones({ ...todos, ciclo: 2026, estado: "EN_FIRME" })).rows[0]
    await expect(m.anularPorAutoridad({ id: enFirme.id, motivo: "Resolución de la Secretaría que ordena anular la evaluación.", soportes: [] })).rejects.toSatisfy(
      (e) => status(e) === 400,
    )
    await m.anularPorAutoridad({ id: enFirme.id, motivo: "Resolución de la Secretaría que ordena anular la evaluación.", soportes: [pdf()] })
    expect((await q.fetchEvaluaciones({ ...todos, estado: "ANULADA" })).rows.map((x) => x.id)).toEqual([enFirme.id])
    await expect(m.anularPorAutoridad({ id: JUAN, motivo: "Resolución de la Secretaría.", soportes: [pdf()] })).rejects.toSatisfy((e) => status(e) === 409)
    forzarFuncionMock("ADM")
    await expect(m.anularPorAutoridad({ id: CARMEN, motivo: "Resolución de la Secretaría.", soportes: [pdf()] })).rejects.toSatisfy((e) => status(e) === 403)
  })

  it("la entidad territorial reasigna al evaluador y el anterior pierde el acceso", async () => {
    forzarFuncionMock("ATE")
    const candidatos = await q.fetchCandidatosEvaluador(JUAN)
    const carmen = candidatos.find((c) => c.nombre === "Carmen Medina")!
    expect(carmen).toBeTruthy()
    expect(candidatos.map((c) => c.nombre)).not.toContain("Juan Ramírez")
    expect(candidatos.map((c) => c.nombre)).not.toContain("Martha López")
    await m.reasignarEvaluador({ id: JUAN, evaluadorId: carmen.id, motivo: "Cambio de rector en el establecimiento." })
    // Con un coordinador como evaluador, la rectora vuelve a ser candidata.
    expect((await q.fetchCandidatosEvaluador(JUAN)).map((c) => c.nombre)).toContain("Martha López")
    forzarFuncionMock("ADM")
    await expect(q.fetchFicha(JUAN)).rejects.toSatisfy((e) => status(e) === 404)
    await expect(m.reasignarEvaluador({ id: SANDRA, evaluadorId: carmen.id, motivo: "Cambio de rector en el establecimiento." })).rejects.toSatisfy(
      (e) => status(e) === 403,
    )
    forzarFuncionMock("APOYO")
    expect((await q.fetchFicha(JUAN)).funcion).toBe("EVALUADOR")
  })

  it("recordar compromisos avisa a quienes tienen compromisos por concertar", async () => {
    expect((await m.recordarCompromisos({ evaluaciones: [] })).avisados).toBeGreaterThan(0)
    forzarFuncionMock("APOYO")
    await expect(m.recordarCompromisos({ evaluaciones: [] })).rejects.toSatisfy((e) => status(e) === 403)
  })
})
