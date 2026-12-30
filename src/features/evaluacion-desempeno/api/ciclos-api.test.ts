import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de Ciclos y participantes (docs/evaluacion-desempeno/contrato-back.md, §3) contra el mock de MSW.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoCiclosHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-ciclos")
const { reiniciarConfiguracionDesempeno } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, EVALUACION } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const q = await import("@/features/evaluacion-desempeno/api/query/use-ciclos-query")
const m = await import("@/features/evaluacion-desempeno/api/mutations/ciclos")
const { fetchContextoDesempeno } = await import("@/features/evaluacion-desempeno/api/query/use-configuracion-query")

const server = setupServer(...evaluacionDesempenoHandlers, ...evaluacionDesempenoCiclosHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  reiniciarConfiguracionDesempeno()
  reiniciarCiclos()
  reiniciarEvaluaciones()
  forzarFuncionMock("ADM")
})

const mensaje = (e: unknown) => (e as { response?: { data?: { message?: string } } }).response?.data?.message
const CICLO_2026 = 1
const sinFiltros = { buscar: "", anio: null, calendario: "", estado: "" as const, page: 0, pageSize: 50 }
const participantesTodos = { buscar: "", tipoEvaluado: "" as const, elegible: null, page: 0, pageSize: 50 }
const pdf = (nombre = "soporte.pdf") => new File(["%PDF-1.4"], nombre, { type: "application/pdf" })

describe("ciclos del establecimiento (D.1.CIC)", () => {
  it("el Administrador del establecimiento ve sus tres ciclos con las cantidades de D.1.CIC.1", async () => {
    expect((await fetchContextoDesempeno()).puedeGestionarCiclos).toBe(true)
    const r = await q.fetchCiclos(sinFiltros)
    expect(r.rows.map((c) => [c.anio, c.calendario, c.estado, c.participantes, c.valoradas, c.notificadas, c.enFirme, c.excluidas])).toEqual([
      [2026, "A", "ABIERTO", 38, 24, 18, 11, 2],
      [2025, "A", "CERRADO", 36, 36, 36, 36, 0],
      [2024, "A", "CERRADO", 35, 34, 34, 34, 1],
    ])
    expect(r.rows[0].puedeCerrar).toBe(true)
    expect(r.rows[1].puedeCerrar).toBe(false)
    expect((await q.fetchCiclos({ ...sinFiltros, estado: "CERRADO" })).totalCount).toBe(2)
    expect((await q.fetchCiclos({ ...sinFiltros, buscar: "2025" })).rows.map((c) => c.anio)).toEqual([2025])
  })

  it("el detalle trae el avance por etapa y las cantidades por estado, sin nombres ni calificaciones (Regla 3)", async () => {
    const d = await q.fetchCiclo(CICLO_2026)
    expect(d.etapas.map((e) => [e.nombre, e.estado, e.pendientes])).toEqual([
      ["Planeación", "TERMINADA", 0],
      ["Seguimiento I", "TERMINADA", 0],
      ["Seguimiento II", "TERMINADA", 3],
      ["Valoración intermedia", "TERMINADA", 0],
      ["Valoración final", "TERMINADA", 12],
      ["Notificación y recursos", "EN_CURSO", 7],
    ])
    expect(Object.fromEntries(d.porEstado.map((x) => [x.estado, x.cantidad]))).toEqual({
      EN_SEGUIMIENTO: 12,
      VALORADA: 6,
      NOTIFICADA: 6,
      EN_RECURSO: 1,
      EN_FIRME: 11,
      EXCLUIDA: 2,
    })
    const texto = JSON.stringify(d)
    for (const prohibido of ["Juan Ramírez", "calificacion", "puntaje", "nivel"]) expect(texto).not.toContain(prohibido)
    expect(d.puedeVerParticipantes).toBe(true)
  })

  it("abre un ciclo solo con un cronograma publicado, en su fecha de apertura y sin otro igual", async () => {
    const apertura = await q.fetchAperturaCiclo()
    expect(apertura.establecimientos).toEqual([{ id: 12, nombre: "IE Central" }])
    expect(apertura.cronogramas.map((c) => [c.anio, c.calendario, c.version])).toEqual([
      [2026, "A", 1],
      [2026, "B", 1],
    ])
    await expect(m.abrirCiclo({ establecimientoId: 12, anio: 2026, calendario: "A" })).rejects.toSatisfy(
      (e) => mensaje(e) === "Ya hay un ciclo 2026 · calendario A en IE Central.",
    )
    await expect(m.abrirCiclo({ establecimientoId: 12, anio: 2027, calendario: "A" })).rejects.toSatisfy(
      (e) => mensaje(e) === "No hay un cronograma publicado para 2027 · calendario A.",
    )
    const { id } = await m.abrirCiclo({ establecimientoId: 12, anio: 2026, calendario: "B" })
    const nuevo = await q.fetchCiclo(id)
    expect(nuevo.estado).toBe("ABIERTO")
    expect(nuevo.cronograma).toBe("Versión 1 · publicado el 15/07/2026")
    // Propuestos: los funcionarios con Estatuto 1278 (sin Sandra Pineda ni los tres sin estatuto).
    const participantes = await q.fetchParticipantes(id, participantesTodos)
    expect(participantes.totalCount).toBe(37)
    expect(participantes.rows.every((p) => p.estado === "EN_SEGUIMIENTO")).toBe(true)
  })

  it("cierra con la advertencia y el conteo de las evaluaciones sin terminar", async () => {
    const conteo = await q.fetchConteoCierre(CICLO_2026)
    expect(conteo.sinTerminar).toBe(25)
    expect(conteo.porEstado).toEqual([
      { estado: "EN_SEGUIMIENTO", cantidad: 12 },
      { estado: "VALORADA", cantidad: 6 },
      { estado: "NOTIFICADA", cantidad: 6 },
      { estado: "EN_RECURSO", cantidad: 1 },
    ])
    await m.cerrarCiclo(CICLO_2026)
    const d = await q.fetchCiclo(CICLO_2026)
    expect(d.estado).toBe("CERRADO")
    expect(d.puedeGestionarParticipantes).toBe(false)
    await expect(m.cerrarCiclo(CICLO_2026)).rejects.toSatisfy((e) => mensaje(e) === "El ciclo ya está cerrado.")
  })
})

describe("participantes (D.1.PAR)", () => {
  it("lista a las personas del prototipo con documento, meses y elegibilidad, y filtra", async () => {
    const r = await q.fetchParticipantes(CICLO_2026, { ...participantesTodos, pageSize: 5 })
    expect(r.totalCount).toBe(38)
    expect(r.rows.map((p) => [p.funcionario.nombre, p.funcionario.documento, p.tipoEvaluado, p.mesesAcumulados, p.elegible, p.estado])).toEqual([
      ["Juan Ramírez", "79445120", "DOCENTE", 10.1, true, "EN_SEGUIMIENTO"],
      ["Carmen Medina", "52118904", "COORDINADOR", 10.1, true, "VALORADA"],
      ["Luisa Duarte", "41330762", "DOCENTE", 7.6, true, "EN_RECURSO"],
      ["Marcela Torres", "52733618", "DOCENTE_ORIENTADOR", 9.1, true, "EN_SEGUIMIENTO"],
      ["Pedro Gómez", "80221447", "DOCENTE", 5.1, false, "EXCLUIDA"],
    ])
    expect(r.rows[0]).toMatchObject({ puedeExcluir: true, puedeReincorporar: false, puedeDesignarApoyo: true })
    expect(r.rows[4]).toMatchObject({ puedeExcluir: false, puedeReincorporar: true, puedeDesignarApoyo: false })
    expect((await q.fetchParticipantes(CICLO_2026, { ...participantesTodos, buscar: "ramirez" })).rows[0].funcionario.nombre).toBe("Juan Ramírez")
    expect((await q.fetchParticipantes(CICLO_2026, { ...participantesTodos, buscar: "80.221.447" })).rows[0].funcionario.nombre).toBe("Pedro Gómez")
    expect((await q.fetchParticipantes(CICLO_2026, { ...participantesTodos, elegible: false })).totalCount).toBe(2)
    expect((await q.fetchParticipantes(CICLO_2026, { ...participantesTodos, tipoEvaluado: "DOCENTE_ORIENTADOR" })).totalCount).toBe(2)
  })

  it("«Ver participante» trae el detalle sin calificaciones, con el motivo de la inclusión", async () => {
    const sandra = await q.fetchParticipante(CICLO_2026, EVALUACION.SANDRA_PINEDA)
    expect(sandra.origen).toBe("MANUAL")
    expect(sandra.conSolicitud).toBe(true)
    expect(sandra.evaluador).toBe("Martha López (rector)")
    expect(sandra.historial[0].motivo).toBe("La ficha no registra el Estatuto docente; ejerce como docente de aula desde febrero.")
    const juan = await q.fetchParticipante(CICLO_2026, EVALUACION.JUAN_RAMIREZ)
    expect(juan.apoyos).toEqual([{ nombre: "Carmen Medina", alcance: "EVALUACION" }])
    expect(JSON.stringify(juan)).not.toMatch(/calificacion|puntaje|nivel/)
  })

  it("agrega un participante con sus períodos; el back calcula tipo, meses y elegibilidad", async () => {
    const candidatos = await q.fetchCandidatos(CICLO_2026)
    expect(candidatos.map((c) => c.nombre)).toEqual(["Diana Rojas", "Felipe Castaño", "Camila Ortega"])
    const periodos = [{ inicio: "2026-02-03", fin: "2026-11-30", tipo: "DOCENTE" as const }]
    expect(await q.calcularParticipanteRemoto(CICLO_2026, periodos, "PROPIEDAD_CARRERA")).toEqual({
      tipoEvaluado: "DOCENTE",
      mesesAcumulados: 10,
      elegible: true,
    })
    const valores = { funcionarioId: 301, condicionVinculacion: "PROPIEDAD_CARRERA", motivo: "corto", periodos }
    await expect(m.agregarParticipante({ cicloId: CICLO_2026, valores })).rejects.toSatisfy((e) => mensaje(e)?.includes("al menos 10") ?? false)
    await expect(
      m.agregarParticipante({ cicloId: CICLO_2026, valores: { ...valores, motivo: "Docente de aula sin estatuto en la ficha.", periodos: [{ ...periodos[0], fin: "2027-01-10" }] } }),
    ).rejects.toSatisfy((e) => mensaje(e) === "Período 1: Debe estar entre el 01/01/2026 y el 31/12/2026.")
    const { id_evaluacion } = await m.agregarParticipante({ cicloId: CICLO_2026, valores: { ...valores, motivo: "Docente de aula sin estatuto en la ficha." } })
    const diana = await q.fetchParticipante(CICLO_2026, id_evaluacion)
    expect([diana.funcionario.nombre, diana.mesesAcumulados, diana.elegible, diana.estado, diana.origen]).toEqual([
      "Diana Rojas",
      10,
      true,
      "EN_SEGUIMIENTO",
      "MANUAL",
    ])
    expect((await q.fetchCiclos(sinFiltros)).rows[0].participantes).toBe(39)
  })

  it("excluye con motivo de lista y soporte, y reincorpora solo con el ciclo Abierto", async () => {
    await expect(m.excluirParticipante({ idEvaluacion: EVALUACION.JUAN_RAMIREZ, motivo: "MENOS_TRES_MESES", soportes: [] })).rejects.toSatisfy(
      (e) => mensaje(e) === "Adjunte al menos un soporte.",
    )
    await m.excluirParticipante({ idEvaluacion: EVALUACION.JUAN_RAMIREZ, motivo: "MENOS_TRES_MESES", soportes: [pdf()] })
    let juan = await q.fetchParticipante(CICLO_2026, EVALUACION.JUAN_RAMIREZ)
    expect(juan.estado).toBe("EXCLUIDA")
    expect(juan.historial.at(-1)).toMatchObject({ tipo: "EXCLUSION", motivo: "No cumple tres meses de servicio", soportes: ["soporte.pdf"] })

    await m.reincorporarParticipante({ idEvaluacion: EVALUACION.JUAN_RAMIREZ, motivo: "Cumplía tres meses de servicio.", soportes: [pdf("acta.pdf")] })
    juan = await q.fetchParticipante(CICLO_2026, EVALUACION.JUAN_RAMIREZ)
    expect(juan.estado).toBe("EN_SEGUIMIENTO")

    await m.cerrarCiclo(CICLO_2026)
    await expect(
      m.reincorporarParticipante({ idEvaluacion: EVALUACION.PEDRO_GOMEZ, motivo: "Cumplía tres meses de servicio.", soportes: [pdf()] }),
    ).rejects.toSatisfy((e) => mensaje(e) === "Solo se reincorpora con el ciclo Abierto.")
  })

  it("designa apoyo para una evaluación o para todo el ciclo, nunca de su propia evaluación", async () => {
    const candidatos = await q.fetchCandidatosApoyo(CICLO_2026)
    expect(candidatos.map((c) => c.nombre)).toEqual(expect.arrayContaining(["Carmen Medina", "Andrés Lozano", "Luis Herrera"]))
    await expect(
      m.designarApoyo({ cicloId: CICLO_2026, funcionarios: [202], alcance: "EVALUACION", idEvaluacion: EVALUACION.CARMEN_MEDINA, sedeId: null, jornada: null }),
    ).rejects.toSatisfy((e) => mensaje(e) === "Carmen Medina no puede ser apoyo de su propia evaluación.")
    await m.designarApoyo({ cicloId: CICLO_2026, funcionarios: [207], alcance: "CICLO", idEvaluacion: null, sedeId: null, jornada: null })
    const marcela = await q.fetchParticipante(CICLO_2026, EVALUACION.MARCELA_TORRES)
    expect(marcela.apoyos.map((a) => [a.nombre, a.alcance])).toEqual([
      ["Luis Herrera", "EVALUACION"],
      ["Andrés Lozano", "CICLO"],
    ])
    const andres = await q.fetchParticipante(CICLO_2026, EVALUACION.ANDRES_LOZANO)
    expect(andres.apoyos).toEqual([])
  })

  it("solo quien administra el establecimiento ve los participantes", async () => {
    forzarFuncionMock("APOYO")
    await expect(q.fetchParticipantes(CICLO_2026, participantesTodos)).rejects.toSatisfy((e) => mensaje(e)?.includes("No puede ver") ?? false)
    forzarFuncionMock("ATE")
    expect((await q.fetchCiclo(CICLO_2026)).puedeVerParticipantes).toBe(false)
  })
})

describe("vista territorial (D.1.REC)", () => {
  beforeEach(() => forzarFuncionMock("ATE"))

  it("lista los 15 ciclos de los establecimientos con cantidades; reabrir solo en los Cerrados", async () => {
    const r = await q.fetchCiclosEstablecimientos(sinFiltros)
    expect(r.totalCount).toBe(15)
    const fila = (est: string, anio: number) => r.rows.find((c) => c.establecimiento === est && c.anio === anio)!
    expect(fila("IE Los Pinos", 2026)).toMatchObject({ participantes: 29, valoradas: 20, notificadas: 15, enFirme: 9, excluidas: 1, puedeReabrir: false })
    expect(fila("IE San José", 2025)).toMatchObject({ participantes: 31, valoradas: 31, notificadas: 30, enFirme: 28, excluidas: 0, puedeReabrir: true })
    expect((await q.fetchCiclosEstablecimientos({ ...sinFiltros, buscar: "norte", anio: 2025 })).rows.map((c) => c.establecimiento)).toEqual(["IE Norte"])

    forzarFuncionMock("STE")
    const ste = await q.fetchCiclosEstablecimientos(sinFiltros)
    expect(ste.rows.every((c) => !c.puedeReabrir && !c.puedeCerrar)).toBe(true)
  })

  it("reabre un ciclo cerrado con motivo y los conteos de la advertencia", async () => {
    const sanJose = (await q.fetchCiclosEstablecimientos({ ...sinFiltros, buscar: "San José", anio: 2025 })).rows[0]
    const conteo = await q.fetchConteoCierre(sanJose.id, "reapertura")
    expect([conteo.sinTerminar, conteo.enFirme]).toEqual([3, 28])
    await expect(m.reabrirCiclo({ id: sanJose.id, motivo: "corto" })).rejects.toSatisfy((e) => mensaje(e)?.includes("al menos 10") ?? false)
    forzarFuncionMock("STE")
    await expect(m.reabrirCiclo({ id: sanJose.id, motivo: "El ciclo se cerró antes de notificar a tres docentes." })).rejects.toSatisfy(
      (e) => mensaje(e) === "Solo el Administrador territorial reabre ciclos.",
    )
    forzarFuncionMock("ATE")
    await m.reabrirCiclo({ id: sanJose.id, motivo: "El ciclo se cerró antes de notificar a tres docentes." })
    expect((await q.fetchCiclo(sanJose.id)).estado).toBe("ABIERTO")
  })

  it("muestra el ciclo de rectores 2026 con sus evaluadores y filtra", async () => {
    const actual = await q.fetchCicloRectoresActual()
    expect(actual).toMatchObject({ anio: 2026, calendario: "A", estado: "ABIERTO" })
    const r = await q.fetchRectores(actual!.id, { buscar: "", estado: "", evaluador: null, page: 0, pageSize: 4 })
    expect(r.totalCount).toBe(15)
    expect(r.rows.map((x) => [x.rector, x.establecimiento, x.evaluador, x.estado])).toEqual([
      ["Martha López", "IE Central", "Jorge Salazar", "EN_SEGUIMIENTO"],
      ["Ricardo Vega", "IE Los Pinos", "Jorge Salazar", "VALORADA"],
      ["Ana Torres", "IE San José", "Pilar Quintero", "EN_SEGUIMIENTO"],
      ["Hugo Prieto", "IE Norte", "Pilar Quintero", "EXCLUIDA"],
    ])
    expect((await q.fetchRectores(actual!.id, { buscar: "", estado: "", evaluador: 89, page: 0, pageSize: 50 })).totalCount).toBe(7)
    expect((await q.fetchEvaluadoresRectores(actual!.id)).map((u) => u.nombre)).toEqual(["Jorge Salazar", "Pilar Quintero"])
  })

  it("abre el ciclo de rectores con los rectores elegibles y asigna evaluador y superior", async () => {
    const apertura = await q.fetchAperturaCicloRectores()
    expect([apertura.elegibles, apertura.total]).toEqual([15, 17])
    await expect(m.abrirCicloRectores({ anio: 2026, calendario: "A" })).rejects.toSatisfy(
      (e) => mensaje(e) === "Ya hay un ciclo de rectores 2026 · calendario A.",
    )
    const { id } = await m.abrirCicloRectores({ anio: 2026, calendario: "B" })
    expect((await q.fetchCicloRectoresActual())?.id).toBe(id)
    const sinEvaluador = await q.fetchRectores(id, { buscar: "", estado: "", evaluador: null, page: 0, pageSize: 50 })
    expect(sinEvaluador.totalCount).toBe(15)
    expect(sinEvaluador.rows.every((x) => x.evaluador == null)).toBe(true)

    const { actualizadas } = await m.asignarEvaluadorRectores({ cicloId: id, asignarPor: "GRUPO", establecimientos: [12, 13], evaluaciones: [], usuarioId: 88, acto: "" })
    expect(actualizadas).toBe(2)
    await expect(
      m.asignarEvaluadorRectores({ cicloId: id, asignarPor: "GRUPO", establecimientos: [12, 13], evaluaciones: [], usuarioId: 89, acto: "" }),
    ).rejects.toSatisfy((e) => mensaje(e)?.startsWith("No se asignó el evaluador") ?? false)
    await expect(m.asignarSuperiorJerarquico({ aplicaA: "CICLO_RECTORES", cicloId: id, usuarioId: 88, acto: "" })).rejects.toSatisfy(
      (e) => mensaje(e)?.startsWith("Jorge Salazar es evaluador de rectores") ?? false,
    )
    await m.asignarSuperiorJerarquico({ aplicaA: "CICLO_RECTORES", cicloId: id, usuarioId: 90, acto: "Resolución 0420 de 2026" })
    await expect(
      m.asignarEvaluadorRectores({ cicloId: id, asignarPor: "RECTOR", establecimientos: [], evaluaciones: [sinEvaluador.rows[2].idEvaluacion], usuarioId: 90, acto: "" }),
    ).rejects.toSatisfy((e) => mensaje(e)?.includes("superior jerárquico") ?? false)
  })

  it("el Supervisor territorial no abre ni asigna", async () => {
    forzarFuncionMock("STE")
    await expect(m.abrirCicloRectores({ anio: 2026, calendario: "B" })).rejects.toSatisfy((e) => mensaje(e)?.includes("Solo el Administrador territorial") ?? false)
  })
})
