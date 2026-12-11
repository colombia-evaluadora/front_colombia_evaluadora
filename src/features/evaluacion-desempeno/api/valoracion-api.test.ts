import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de la parte 3b de la ficha (docs/evaluacion-desempeno/contrato-back.md, §4.6 a §4.9) contra el mock de MSW.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoEvaluacionesHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-evaluaciones")
const { evaluacionDesempenoValoracionHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-valoracion")
const { reiniciarConfiguracionDesempeno } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, buscarEvaluacion, evaluacionesDb, EVALUACION } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const { sumarDiasHabiles } = await import("@/mocks/db/evaluacion-desempeno/valoracion")
const q = await import("@/features/evaluacion-desempeno/api/query/use-valoracion-query")
const qf = await import("@/features/evaluacion-desempeno/api/query/use-evaluaciones-query")
const m = await import("@/features/evaluacion-desempeno/api/mutations/valoracion")

const server = setupServer(...evaluacionDesempenoHandlers, ...evaluacionDesempenoEvaluacionesHandlers, ...evaluacionDesempenoValoracionHandlers)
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
/** Regla 3: la respuesta no lleva calificaciones, puntajes ni nivel. */
const sinResultados = (x: unknown) => expect(JSON.stringify(x)).not.toMatch(/calificacion|puntaje|"nivel"|obligatorio":"S/i)
const { JUAN_RAMIREZ: JUAN, SANDRA_PINEDA: SANDRA, CARMEN_MEDINA: CARMEN, LUIS_HERRERA: LUIS, MARCELA_TORRES: MARCELA } = EVALUACION
const SUSTENTO = "Sustento de prueba con más de veinte caracteres."

/** Evaluaciones generadas de IE Central 2026 en un estado, en orden. */
const generadas = (estado: string) => evaluacionesDb.filter((e) => e.cicloId === 1 && e.id > 508 && e.estado === estado)
const escritas = (v: { competencias: { id: number; puntaje: number | null; sustento: string; evidencias: { id: number }[] }[] }) =>
  v.competencias.map((c) => ({ competenciaId: c.id, puntaje: c.puntaje == null ? "" : String(c.puntaje), sustento: c.sustento, evidencias: c.evidencias.map((x) => x.id) }))

describe("valoración (D.2.FIC.5, 5a, 6, 6a y 15)", () => {
  it("Juan Ramírez: Valoración I registrada (78) y la final en borrador con las cifras de D.2.FIC.5", async () => {
    const r = await q.fetchValoraciones(JUAN)
    const [v1, final] = r.valoraciones
    expect([v1.nombre, v1.peso, v1.estado, v1.calificacion]).toEqual(["Valoración I", 40, "REGISTRADA", 78])
    expect([final.nombre, final.peso, final.estado]).toEqual(["Valoración final", 60, "BORRADOR"])
    expect([final.promedioFuncional, final.promedioComportamental, final.calificacion]).toEqual([85, 75, 82])
    expect([r.calificacionFinal, r.nivel]).toEqual([80, "SATISFACTORIO"])
    expect(final.competencias.find((c) => c.nombre === "Gestión académica")).toMatchObject({ tipo: "FUNCIONAL", areaGestion: "ACADEMICA", pesoRelativo: 2, puntaje: 88 })
    expect(final.competencias[0].evidencias[0].descripcion).toBe("Plan de aula del primer período")
    expect([final.puedeEditar, final.puedeRegistrar]).toEqual([true, true])
    expect(v1.puedeEditar).toBe(false)
  })

  it("solo la recibe el evaluador: el apoyo y el superior reciben 403, el evaluado nada antes de Notificada (Regla 3)", async () => {
    forzarFuncionMock("APOYO")
    expect(status(await q.fetchValoraciones(JUAN).catch((e) => e))).toBe(403)
    forzarFuncionMock("EVALUADO")
    const propia = await q.fetchValoraciones(JUAN)
    expect(propia.reservada).toBe(true)
    sinResultados(propia.valoraciones)
    expect(propia.calificacionFinal).toBeNull()
  })

  it("guarda el borrador con validación de rango y no registra si falta puntaje o sustento", async () => {
    const final = (await q.fetchValoraciones(JUAN)).valoraciones[1]
    const competencias = escritas(final)
    competencias[0] = { ...competencias[0], puntaje: "101" }
    expect(mensaje(await m.guardarBorradorValoracion({ valoracionId: final.id, borrador: { competencias, observaciones: "" } }).catch((e) => e))).toMatch(/va de 1 a 100/)
    competencias[0] = { ...competencias[0], puntaje: "", sustento: "" }
    await m.guardarBorradorValoracion({ valoracionId: final.id, borrador: { competencias, observaciones: "Buen año." } })
    const r = await q.fetchValoraciones(JUAN)
    expect(r.valoraciones[1].observacionesGenerales).toBe("Buen año.")
    expect(r.calificacionFinal).toBeNull()
    const e = await m.registrarValoracion({ valoracionId: final.id, borrador: null }).catch((x) => x)
    expect(status(e)).toBe(400)
    expect(mensaje(e)).toMatch(/Gestión académica/)
  })

  it("registrar la final pasa la evaluación a Valorada y ya no se modifica (Regla 17)", async () => {
    const final = (await q.fetchValoraciones(JUAN)).valoraciones[1]
    const r = await m.registrarValoracion({ valoracionId: final.id, borrador: null })
    expect(r).toMatchObject({ estadoEvaluacion: "VALORADA", nivel: "SATISFACTORIO", avisoConsecutiva: false })
    const ficha = await qf.fetchFicha(JUAN)
    expect(ficha.estado).toBe("VALORADA")
    expect(ficha.pestanas).toEqual(expect.arrayContaining(["NOTIFICACION", "PLAN"]))
    expect(ficha.puede.descargarProtocolo).toBe(true)
    expect(status(await m.guardarBorradorValoracion({ valoracionId: final.id, borrador: { competencias: escritas(final), observaciones: "" } }).catch((e) => e))).toBe(409)
  })

  it("una intermedia la deja En seguimiento; la final no se registra antes que la intermedia", async () => {
    const otra = generadas("EN_SEGUIMIENTO")[0]
    const [v1, final] = (await q.fetchValoraciones(otra.id)).valoraciones
    expect(v1.estado).toBe("REGISTRADA")
    // Se borra la intermedia para probar el orden.
    buscarEvaluacion(otra.id)!.valoraciones![0].estado = "BORRADOR"
    const conFinal = (await q.fetchValoraciones(otra.id)).valoraciones[1]
    expect(conFinal.puedeRegistrar).toBe(false)
    expect(conFinal.motivoNoRegistra).toMatch(/Primero registre la Valoración I/)
    const r = await m.registrarValoracion({ valoracionId: v1.id, borrador: null })
    expect(r.estadoEvaluacion).toBe("EN_SEGUIMIENTO")
    expect(final.id).toBe(conFinal.id)
  })

  it("Sandra Pineda: la solicitud sobre el evaluador bloquea; decidida, la segunda No satisfactoria avisa (D.2.FIC.15)", async () => {
    const [v1, final] = (await q.fetchValoraciones(SANDRA)).valoraciones
    expect([v1.calificacion, final.promedioFuncional, final.promedioComportamental, final.calificacion]).toEqual([56, 52, 58, 53.8])
    expect(final.puedeRegistrar).toBe(false)
    expect(final.motivoNoRegistra).toMatch(/solicitud sobre el evaluador/)
    expect(status(await m.registrarValoracion({ valoracionId: final.id, borrador: null }).catch((e) => e))).toBe(409)
    buscarEvaluacion(SANDRA)!.conSolicitud = false
    const r = await m.registrarValoracion({ valoracionId: final.id, borrador: null })
    expect(r).toMatchObject({ nivel: "NO_SATISFACTORIO", avisoConsecutiva: true, ciclosConsecutivos: [2025, 2026] })
    expect((await q.fetchPlan(SANDRA)).obligatorio).toBe(true)
  })
})

describe("valoración preliminar del apoyo (D.2.FIC.20 a 20d) y usar como base (5a-bis y 5b)", () => {
  it("el evaluador ve lo enviado por Carmen Medina el 12/09/2026, sin promedios ni nivel", async () => {
    const p = await q.fetchPreliminar(JUAN)
    expect([p.estado, p.autor, p.enviadaEl, p.puedeUsarComoBase]).toEqual(["ENVIADA", "Carmen Medina", "2026-09-12", true])
    expect(p.competencias.map((c) => c.puntajeSugerido)).toEqual([85, 80, 72, 78, 74])
    expect(p.competencias[0].evidencias.map((x) => x.descripcion)).toEqual(["Plan de aula del primer período", "Registro de la visita al grupo 7A"])
    expect(JSON.stringify(p)).not.toMatch(/promedio|calificacion|"nivel"/)
  })

  it("sin envío del apoyo, el evaluador recibe el estado vacío (D.2.FIC.20b)", async () => {
    const p = await q.fetchPreliminar(MARCELA)
    expect([p.estado, p.competencias.length, p.puedeUsarComoBase]).toEqual([null, 0, false])
    expect(p.motivoNoUsa).toBe("El apoyo aún no ha enviado una valoración preliminar.")
  })

  it("usar como base copia al borrador y se puede deshacer; guardar confirma la copia", async () => {
    const p = await q.fetchPreliminar(JUAN)
    await m.usarPreliminarComoBase(p.valoracionDestinoId!)
    let final = (await q.fetchValoraciones(JUAN)).valoraciones[1]
    expect(final.basePreliminar).toEqual({ autor: "Carmen Medina", copiadaEl: "2026-12-04" })
    expect(final.competencias.map((c) => c.puntaje)).toEqual([85, 80, 72, 78, 74])
    await m.deshacerBasePreliminar(final.id)
    final = (await q.fetchValoraciones(JUAN)).valoraciones[1]
    expect(final.basePreliminar).toBeNull()
    expect(final.competencias.map((c) => c.puntaje)).toEqual([88, 79, 75, 78, 72])
    await m.usarPreliminarComoBase(final.id)
    await m.guardarBorradorValoracion({ valoracionId: final.id, borrador: { competencias: escritas((await q.fetchValoraciones(JUAN)).valoraciones[1]), observaciones: "" } })
    expect(status(await m.deshacerBasePreliminar(final.id).catch((e) => e))).toBe(409)
  })

  it("el apoyo escribe su borrador, lo envía completo y lo corrige mientras no se registre la final", async () => {
    forzarFuncionMock("APOYO")
    let p = await q.fetchPreliminar(JUAN)
    expect([p.estado, p.cambiosSinEnviar, p.puedeEditar]).toEqual(["ENVIADA", false, true])
    const competencias = p.competencias.map((c) => ({ competenciaId: c.id, puntaje: String(c.puntajeSugerido), sustento: c.sustento, evidencias: c.evidencias.map((x) => x.id) }))
    competencias[1] = { ...competencias[1], puntaje: "83" }
    await m.guardarPreliminar({ evaluacionId: JUAN, competencias })
    p = await q.fetchPreliminar(JUAN)
    expect([p.estado, p.cambiosSinEnviar]).toEqual(["BORRADOR", true])
    // El evaluador sigue viendo lo enviado.
    forzarFuncionMock("ADM")
    expect((await q.fetchPreliminar(JUAN)).competencias[1].puntajeSugerido).toBe(80)
    forzarFuncionMock("APOYO")
    competencias[2] = { ...competencias[2], sustento: "Corto." }
    expect(mensaje(await m.enviarPreliminar({ evaluacionId: JUAN, competencias }).catch((e) => e))).toMatch(/Liderazgo/)
    competencias[2] = { ...competencias[2], sustento: SUSTENTO }
    await m.enviarPreliminar({ evaluacionId: JUAN, competencias })
    expect((await q.fetchPreliminar(JUAN)).estado).toBe("ENVIADA")
    // Registrada la final, ya no se corrige.
    forzarFuncionMock("ADM")
    await m.registrarValoracion({ valoracionId: (await q.fetchValoraciones(JUAN)).valoraciones[1].id, borrador: null })
    forzarFuncionMock("APOYO")
    expect((await q.fetchPreliminar(JUAN)).puedeEditar).toBe(false)
    expect(status(await m.guardarPreliminar({ evaluacionId: JUAN, competencias }).catch((e) => e))).toBe(409)
  })

  it("no aplica a rectores ni la ven el superior o el evaluado", async () => {
    forzarFuncionMock("EVALUADO")
    expect(status(await q.fetchPreliminar(JUAN).catch((e) => e))).toBe(403)
    forzarFuncionMock("EVR")
    const rector = evaluacionesDb.find((e) => e.tipoEvaluado === "RECTOR" && e.evaluador?.nombre === "Jorge Salazar")!
    expect(status(await q.fetchPreliminar(rector.id).catch((e) => e))).toBe(404)
  })
})

describe("notificación (D.2.FIC.7 a 7b y 16 a 16b)", () => {
  it("calcula la desfijación del edicto en días hábiles: 02/12/2026 + 10 = 17/12/2026 (festivo del 8)", async () => {
    expect(sumarDiasHabiles("2026-12-02", 10)).toBe("2026-12-17")
    const n = await q.fetchNotificacion(CARMEN, "2026-12-02")
    expect(n.desfijacion).toBe("2026-12-17")
  })

  it("electrónica solo si el evaluado la autorizó; ningún dato de la notificación lleva calificaciones", async () => {
    const carmen = await q.fetchNotificacion(CARMEN)
    expect([carmen.electronicaAutorizada, carmen.autorizadaEl, carmen.correo, carmen.puedeNotificar]).toEqual([true, "2026-11-20T16:40", "c.medina@iecentral.edu.co", true])
    const luis = await q.fetchNotificacion(LUIS)
    expect([luis.electronicaAutorizada, luis.correo]).toEqual([false, null])
    expect(mensaje(await m.notificar({ evaluacionId: LUIS, valores: { tipo: "ELECTRONICA", fechaHora: "", lugar: "", fijacion: "" } }).catch((e) => e))).toMatch(/no autorizó/)
    sinResultados([carmen, luis])
    await m.notificar({ evaluacionId: CARMEN, valores: { tipo: "ELECTRONICA", fechaHora: "", lugar: "", fijacion: "" } })
    const enviada = await q.fetchNotificacion(CARMEN)
    expect(enviada.registrada).toMatchObject({ tipo: "ELECTRONICA", correo: "c.medina@iecentral.edu.co" })
    // Queda Valorada hasta que el evaluado abra el enlace.
    expect((await qf.fetchFicha(CARMEN)).estado).toBe("VALORADA")
  })

  it("personal: «Asistió» se registra después de la fecha de la citación y deja la evaluación Notificada", async () => {
    await m.notificar({ evaluacionId: LUIS, valores: { tipo: "PERSONAL", fechaHora: "2026-12-10T09:00", lugar: "Rectoría", fijacion: "" } })
    let n = await q.fetchNotificacion(LUIS)
    expect(n.registrada).toMatchObject({ tipo: "PERSONAL", fechaHora: "2026-12-10T09:00", lugar: "Rectoría", asistio: null })
    expect(n.puedeRegistrarAsistencia).toBe(false)
    expect(status(await m.registrarAsistencia({ notificacionId: n.registrada!.id, asistio: true }).catch((e) => e))).toBe(409)

    const citada = generadas("VALORADA")[1]
    n = await q.fetchNotificacion(citada.id)
    expect(n.registrada).toMatchObject({ fechaHora: "2026-12-02T09:00", asistio: null })
    expect(n.puedeRegistrarAsistencia).toBe(true)
    await m.registrarAsistencia({ notificacionId: n.registrada!.id, asistio: true })
    n = await q.fetchNotificacion(citada.id)
    expect([n.notificadaEl, n.recursoHasta, n.puedeNotificar]).toEqual(["2026-12-02", "2026-12-17", false])
    expect((await qf.fetchFicha(citada.id)).estado).toBe("NOTIFICADA")
  })

  it("por edicto: guarda la fijación y la desfijación calculada; valida el lugar de la citación", async () => {
    const lista = generadas("VALORADA")[0]
    expect((await q.fetchNotificacion(lista.id)).registrada).toMatchObject({ tipo: "PERSONAL", asistio: false })
    await m.notificar({ evaluacionId: lista.id, valores: { tipo: "EDICTO", fechaHora: "", lugar: "", fijacion: "2026-12-04" } })
    expect((await q.fetchNotificacion(lista.id)).registrada).toMatchObject({ tipo: "EDICTO", fijacion: "2026-12-04", desfijacion: "2026-12-21" })
    expect(mensaje(await m.notificar({ evaluacionId: LUIS, valores: { tipo: "PERSONAL", fechaHora: "2026-12-10T09:00", lugar: "R", fijacion: "" } }).catch((e) => e))).toMatch(/lugar/)
  })

  it("bloqueada con una solicitud sobre el evaluador y solo para el evaluador; el apoyo no la ve", async () => {
    buscarEvaluacion(LUIS)!.conSolicitud = true
    const n = await q.fetchNotificacion(LUIS)
    expect([n.puedeNotificar, n.motivoNoNotifica]).toEqual([false, "Hay una solicitud sobre el evaluador sin decidir: se notifica cuando se decida."])
    forzarFuncionMock("APOYO")
    expect(status(await q.fetchNotificacion(JUAN).catch((e) => e))).toBe(403)
  })

  it("el superior la consulta desde Notificada sin calificaciones ni acciones", async () => {
    forzarFuncionMock("SUP")
    const notificada = generadas("NOTIFICADA")[0]
    const n = await q.fetchNotificacion(notificada.id)
    expect(n.registrada).toMatchObject({ tipo: "PERSONAL", asistio: true })
    expect([n.puedeNotificar, n.puedeCargarProtocolo, n.puedeRegistrarAsistencia]).toEqual([false, false, false])
    sinResultados(n)
  })

  it("el protocolo firmado es un PDF de hasta 10 MB", async () => {
    const pdf = new File(["%PDF-1.4"], "protocolo-firmado.pdf", { type: "application/pdf" })
    await m.cargarProtocoloFirmado({ evaluacionId: CARMEN, archivo: pdf })
    expect((await q.fetchNotificacion(CARMEN)).protocoloFirmado).toEqual({ id: null, nombre: "protocolo-firmado.pdf" })
    const png = new File(["x"], "foto.png", { type: "image/png" })
    expect(mensaje(await m.cargarProtocoloFirmado({ evaluacionId: CARMEN, archivo: png }).catch((e) => e))).toMatch(/no es un PDF/)
  })
})

describe("plan de desarrollo (D.2.FIC.8, 8a y 17 a 19)", () => {
  const conPlan = () => evaluacionesDb.find((e) => e.plan?.acciones.length)!

  it("la notificada con plan tiene las tres acciones de D.2.FIC.8, En concertación", async () => {
    const p = await q.fetchPlan(conPlan().id)
    expect(p.estado).toBe("EN_CONCERTACION")
    expect(p.acciones.map((a) => [a.competencia, a.concertacion, a.estado])).toEqual([
      ["Liderazgo", "CONCERTADO", "PENDIENTE"],
      ["Comunicación", "CONCERTADO", "EN_CURSO"],
      ["Gestión académica", "EN_CONCERTACION", "PENDIENTE"],
    ])
    expect(p.acciones.map((a) => a.puedeRegistrarAvance)).toEqual([true, true, false])
    expect([p.puedeProponer, p.puedeCerrar, p.motivoNoCierra]).toEqual([true, false, "Se cierra cuando toda acción esté Cumplida o No cumplida."])
  })

  it("propone acciones con fecha límite después de la notificación y registra avances", async () => {
    const e = conPlan()
    const valores = { competenciaId: 4, fechaLimite: "2027-05-30", accion: "Curso de liderazgo pedagógico.", responsable: e.funcionario.nombre }
    expect(mensaje(await m.proponerAccion({ evaluacionId: e.id, valores: { ...valores, fechaLimite: e.fechas.notificada! } }).catch((x) => x))).toMatch(/después de la notificación/)
    await m.proponerAccion({ evaluacionId: e.id, valores })
    let p = await q.fetchPlan(e.id)
    expect(p.acciones.at(-1)).toMatchObject({ concertacion: "EN_CONCERTACION", estado: "PENDIENTE" })
    const taller = p.acciones[1]
    expect(mensaje(await m.registrarAvance({ accionId: taller.id, fecha: "2026-12-31", estado: "CUMPLIDA", avance: "Se hizo el taller." }).catch((x) => x))).toMatch(/hasta hoy/)
    await m.registrarAvance({ accionId: taller.id, fecha: "2026-12-04", estado: "CUMPLIDA", avance: "Se realizó el primer taller con las familias." })
    p = await q.fetchPlan(e.id)
    expect(p.acciones[1].estado).toBe("CUMPLIDA")
    expect(p.acciones[1].avances.map((a) => a.por.nombre)).toEqual(["Martha López", "Martha López"])
  })

  it("cierra el plan solo con toda acción Cumplida o No cumplida; después no admite avances (D.2.FIC.19)", async () => {
    const e = conPlan()
    for (const a of e.plan!.acciones) a.concertacion = "CONCERTADO"
    let p = await q.fetchPlan(e.id)
    expect(p.estado).toBe("CONCERTADO")
    expect(status(await m.cerrarPlan(e.id).catch((x) => x))).toBe(409)
    const [a1, a2, a3] = p.acciones
    for (const [a, estado] of [[a1, "CUMPLIDA"], [a2, "CUMPLIDA"], [a3, "NO_CUMPLIDA"]] as const) {
      await m.registrarAvance({ accionId: a.id, fecha: "2026-12-04", estado, avance: "Avance registrado para cerrar el plan." })
    }
    await m.cerrarPlan(e.id)
    p = await q.fetchPlan(e.id)
    expect([p.estado, p.puedeProponer, p.acciones.some((a) => a.puedeRegistrarAvance)]).toEqual(["CERRADO", false, false])
  })

  it("el evaluado acepta las acciones; el apoyo no ve el plan", async () => {
    const e = conPlan()
    e.funcionario.nombre = "Juan Ramírez"
    forzarFuncionMock("EVALUADO")
    const p = await q.fetchPlan(e.id)
    const pendiente = p.acciones.find((a) => a.puedeDecidir)!
    await m.decidirAccion({ id: pendiente.id, decision: "ACEPTAR", observaciones: "" })
    expect((await q.fetchPlan(e.id)).estado).toBe("CONCERTADO")
    forzarFuncionMock("APOYO")
    expect(status(await q.fetchPlan(JUAN).catch((x) => x))).toBe(403)
  })
})
