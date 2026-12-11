import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de Recursos y solicitudes sobre el evaluador (docs/evaluacion-desempeno/contrato-back.md, §5) contra el mock.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoEvaluacionesHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-evaluaciones")
const { evaluacionDesempenoValoracionHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-valoracion")
const { evaluacionDesempenoMiEvaluacionHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-mi-evaluacion")
const { evaluacionDesempenoRecursosHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-recursos")
const { reiniciarConfiguracionDesempeno } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, buscarEvaluacion, EVALUACION } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const q = await import("@/features/evaluacion-desempeno/api/query/use-recursos-query")
const qe = await import("@/features/evaluacion-desempeno/api/query/use-evaluaciones-query")
const qm = await import("@/features/evaluacion-desempeno/api/query/use-mi-evaluacion-query")
const qv = await import("@/features/evaluacion-desempeno/api/query/use-valoracion-query")
const m = await import("@/features/evaluacion-desempeno/api/mutations/recursos")
const { vistaPreviaAjuste } = await import("@/features/evaluacion-desempeno/lib/recursos")

const server = setupServer(
  ...evaluacionDesempenoHandlers,
  ...evaluacionDesempenoEvaluacionesHandlers,
  ...evaluacionDesempenoValoracionHandlers,
  ...evaluacionDesempenoMiEvaluacionHandlers,
  ...evaluacionDesempenoRecursosHandlers,
)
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
const pdf = (nombre = "soporte.pdf") => new File(["%PDF-1.4"], nombre, { type: "application/pdf" })
const todosRecursos = { buscar: "", estado: "" as const, page: 0, pageSize: 50 }
const todasSolicitudes = { buscar: "", tipo: "" as const, estado: "" as const, page: 0, pageSize: 50 }
const recursos = async () => (await q.fetchRecursos(todosRecursos)).rows
const solicitudes = async () => (await q.fetchSolicitudes(todasSolicitudes)).rows
const recursoDe = async (nombre: string) => (await recursos()).find((r) => r.evaluado === nombre)!
/** Claves con calificaciones (`con_calificaciones` es solo la bandera). */
const SIN_CALIFICACIONES = /"calificacion|"puntaje|"promedio|"nivel"|"versiones":\[|"valoraciones":\[/i

/** Crudo de una respuesta del mock (para comprobar que no viaja ninguna calificación). */
async function crudo(ruta: string, init?: RequestInit) {
  return (await fetch(`http://localhost/api/eval-col/evaluacion-desempeno${ruta}`, init)).text()
}

/** La valoración ajustada de Luisa Duarte: Trabajo en equipo 55 → 85 y Comunicación 65 → 80 en la valoración final. */
async function ajusteLuisa(id: number) {
  const d = await q.fetchRecurso(id)
  const final = d.valoraciones!.find((v) => v.nombre === "Valoración final")!
  const comp = (nombre: string) => final.competencias.find((c) => c.nombre === nombre)!.id
  return {
    detalle: d,
    final,
    ajustes: [
      {
        valoracionId: final.id,
        competencias: [
          { competenciaId: comp("Trabajo en equipo"), puntaje: 85, sustento: "El acta de las jornadas de planeación acredita su participación." },
          { competenciaId: comp("Comunicación"), puntaje: 80, sustento: "Las actas de reunión con familias muestran comunicación frecuente." },
        ],
      },
    ],
  }
}

describe("listado de recursos por función (D.3.REC.1 y 3)", () => {
  it("el evaluador ve los recursos de sus evaluaciones y resuelve la reposición", async () => {
    const r = await recursos()
    expect(r.map((x) => [x.evaluado, x.tipo, x.estado, x.resuelve, x.puedeResolver])).toEqual([
      ["Luisa Duarte", "REPOSICION", "PRESENTADO", "EVALUADOR", true],
      [expect.any(String), "REPOSICION", "RESUELTO", "EVALUADOR", false],
    ])
    expect(r[0]).toMatchObject({ presentado: "2026-12-03T10:42", plazoVencido: false, funcion: "EVALUADOR" })
    expect(r[1].motivoNoResuelve).toBe("El recurso ya está resuelto.")
  })

  it("el superior ve la apelación de Rosa Beltrán con «Plazo vencido» y solo resuelve apelaciones", async () => {
    forzarFuncionMock("SUP")
    const luisa = await recursoDe("Luisa Duarte")
    const rosa = await recursoDe("Rosa Beltrán")
    expect(rosa).toMatchObject({ tipo: "APELACION", presentado: "2026-11-20T14:05", resuelve: "SUPERIOR", plazoVencido: true, puedeResolver: true })
    expect(luisa).toMatchObject({ puedeResolver: false, motivoNoResuelve: "La reposición la resuelve el evaluador." })
  })

  it("el Administrador territorial ve la marca, no resuelve y nada lleva calificaciones (Regla 3)", async () => {
    forzarFuncionMock("ATE")
    const r = await recursos()
    expect(r.every((x) => !x.puedeResolver)).toBe(true)
    expect(r.find((x) => x.evaluado === "Rosa Beltrán")!.plazoVencido).toBe(true)
    const lista = await crudo("/recursos/query", { method: "POST", body: JSON.stringify({ BUSCAR: "", ESTADO: [] }) })
    expect(lista).not.toMatch(SIN_CALIFICACIONES)
    const d = await q.fetchRecurso(r[0].id)
    expect(d).toMatchObject({ conCalificaciones: false, versiones: null, valoraciones: null })
  })

  it("filtra por estado y por nombre", async () => {
    forzarFuncionMock("SUP")
    expect((await q.fetchRecursos({ ...todosRecursos, estado: "RESUELTO" })).rows.every((x) => x.estado === "RESUELTO")).toBe(true)
    expect((await q.fetchRecursos({ ...todosRecursos, buscar: "beltran" })).rows.map((x) => x.evaluado)).toEqual(["Rosa Beltrán"])
  })

  it("el evaluado ve su recurso sin la marca y sin resolverlo", async () => {
    forzarFuncionMock("EVALUADO_RECURSO")
    expect(await recursos()).toMatchObject([{ evaluado: "Luisa Duarte", funcion: "EVALUADO", puedeResolver: false, plazoVencido: false }])
  })
})

describe("resolver un recurso (D.3.REC.2 a 5)", () => {
  it("el detalle trae a quien resuelve las valoraciones registradas para ajustarlas (78,0 y 69,9 → 73)", async () => {
    const { detalle, final } = await ajusteLuisa((await recursoDe("Luisa Duarte")).id)
    expect(detalle).toMatchObject({ tipo: "REPOSICION", motivos: expect.stringMatching(/^Solicito revisar la competencia Trabajo en equipo/), resuelvePor: "Martha López (evaluador)", puedeResolver: true, versiones: null })
    expect(detalle.valoraciones!.map((v) => [v.nombre, v.peso, v.calificacion])).toEqual([
      ["Valoración I", 40, 78],
      ["Valoración final", 60, 69.9],
    ])
    expect(final.competencias.find((c) => c.nombre === "Trabajo en equipo")!.puntaje).toBe(55)
  })

  it("Modifica: recalcula la final, guarda la versión ajustada como Vigente y conserva la anterior (Regla 19)", async () => {
    const id = (await recursoDe("Luisa Duarte")).id
    const { detalle, ajustes } = await ajusteLuisa(id)
    // La vista previa del front (D.3.REC.4) con las mismas reglas que el mock.
    const previa = vistaPreviaAjuste(
      detalle.valoraciones!,
      Object.fromEntries(ajustes.map((a) => [a.valoracionId, Object.fromEntries(a.competencias.map((c) => [c.competenciaId, c.puntaje]))])),
    )
    expect([previa.valoraciones[1].antes, previa.valoraciones[1].despues, previa.finalAntes, previa.finalDespues]).toEqual([69.9, 74.4, 73, 76])

    const r = await m.resolverRecurso({ id, decision: "MODIFICA", motivacion: "Se acepta el acta aportada: el puntaje de Trabajo en equipo se ajusta.", ajustes })
    expect(r).toMatchObject({ estadoEvaluacion: "NOTIFICADA", aviso: "Se avisó a Luisa Duarte, sin calificaciones." })
    expect(r.aviso).not.toMatch(/\d/)

    const d = await q.fetchRecurso(id)
    expect(d).toMatchObject({ estado: "RESUELTO", decision: "MODIFICA", resuelvePor: "Martha López (evaluador)", conCalificaciones: true, puedeResolver: false })
    expect(d.versiones!.map((v) => [v.version, v.origen, v.valoraciones.map((x) => x.calificacion), v.calificacionFinal, v.nivel, v.vigente])).toEqual([
      [2, "AJUSTADA", [78, 74.4], 76, "SATISFACTORIO", true],
      [1, "REGISTRADA", [78, 69.9], 73, "SATISFACTORIO", false],
    ])
    expect(d.versiones![1].fecha).toBe("2026-11-25")

    // La ficha y Mi evaluación leen la vigente; la versión 1 conserva los puntajes anteriores.
    const e = buscarEvaluacion(EVALUACION.LUISA_DUARTE)!
    expect(e.estado).toBe("NOTIFICADA")
    expect(e.versionesValoracion![0].valoraciones[1].competencias.some((c) => c.puntaje === 55)).toBe(true)
    const valoraciones = await qv.fetchValoraciones(EVALUACION.LUISA_DUARTE)
    expect(valoraciones.calificacionFinal).toBe(76)
    forzarFuncionMock("EVALUADO_RECURSO")
    const mi = (await qm.fetchMiEvaluacion())!
    expect(mi.ficha.estado).toBe("NOTIFICADA")
    expect(mi.resultado!.calificacionFinal).toBe(76)
    expect(mi.recursoResuelto).toMatchObject({ id, tipo: "REPOSICION", decision: "MODIFICA" })
  })

  it("solo quien resolvió y el evaluado ven el detalle con calificaciones (Regla 3)", async () => {
    const id = (await recursoDe("Luisa Duarte")).id
    const { ajustes } = await ajusteLuisa(id)
    await m.resolverRecurso({ id, decision: "MODIFICA", motivacion: "Se ajusta Trabajo en equipo.", ajustes })
    forzarFuncionMock("EVALUADO_RECURSO")
    expect((await q.fetchRecurso(id)).versiones).toHaveLength(2)
    for (const clave of ["SUP", "ATE"]) {
      forzarFuncionMock(clave)
      const d = await q.fetchRecurso(id)
      expect(d).toMatchObject({ estado: "RESUELTO", decision: "MODIFICA", conCalificaciones: false, versiones: null, valoraciones: null })
      expect(await crudo(`/recursos/${id}`)).not.toMatch(SIN_CALIFICACIONES)
    }
  })

  it("Confirma: la apelación vuelve a Notificada sin cambios y con una sola versión, la vigente", async () => {
    forzarFuncionMock("SUP")
    const rosa = await recursoDe("Rosa Beltrán")
    const antes = structuredClone(buscarEvaluacion(rosa.evaluacionId)!.valoraciones)
    const r = await m.resolverRecurso({ id: rosa.id, decision: "CONFIRMA", motivacion: "El informe no modifica lo valorado en Liderazgo." })
    expect(r.estadoEvaluacion).toBe("NOTIFICADA")
    expect(buscarEvaluacion(rosa.evaluacionId)!.valoraciones).toEqual(antes)
    const d = await q.fetchRecurso(rosa.id)
    expect(d).toMatchObject({ estado: "RESUELTO", decision: "CONFIRMA", resuelvePor: "Raúl Méndez (superior jerárquico)" })
    expect(d.versiones!.map((v) => [v.version, v.origen, v.vigente])).toEqual([[1, "REGISTRADA", true]])
    expect(status(await m.resolverRecurso({ id: rosa.id, decision: "CONFIRMA", motivacion: "Otra vez." }).catch((x) => x))).toBe(409)
  })

  it("rechaza a quien no resuelve y los ajustes incompletos", async () => {
    const luisa = await recursoDe("Luisa Duarte")
    const { final, ajustes } = await ajusteLuisa(luisa.id)
    const falla = (v: Parameters<typeof m.resolverRecurso>[0]) => m.resolverRecurso(v).catch((x) => x)
    expect(mensaje(await falla({ id: luisa.id, decision: "MODIFICA", motivacion: "Sin cambios.", ajustes: [{ valoracionId: final.id, competencias: [] }] }))).toMatch(
      /Confirma la evaluación/,
    )
    const sinSustento = [{ ...ajustes[0], competencias: [{ ...ajustes[0].competencias[0], sustento: "" }] }]
    expect(mensaje(await falla({ id: luisa.id, decision: "MODIFICA", motivacion: "Falta el sustento.", ajustes: sinSustento }))).toBe(
      "Escriba el sustento del ajuste de Trabajo en equipo.",
    )
    const fuera = [{ ...ajustes[0], competencias: [{ ...ajustes[0].competencias[0], puntaje: 101 }] }]
    expect(status(await falla({ id: luisa.id, decision: "MODIFICA", motivacion: "Fuera de rango.", ajustes: fuera }))).toBe(400)
    expect(status(await falla({ id: luisa.id, decision: "CONFIRMA", motivacion: "x".repeat(3001) }))).toBe(400)
    forzarFuncionMock("SUP")
    expect(status(await falla({ id: luisa.id, decision: "CONFIRMA", motivacion: "El superior no resuelve la reposición." }))).toBe(403)
    expect(buscarEvaluacion(EVALUACION.LUISA_DUARTE)!.estado).toBe("EN_RECURSO")
  })
})

describe("solicitudes sobre el evaluador (D.3.SOL.1 a 3)", () => {
  it("el superior ve y decide la recusación de Sandra Pineda; el evaluador la ve sin la columna Evaluador", async () => {
    forzarFuncionMock("SUP")
    expect(await solicitudes()).toMatchObject([
      { evaluado: "Sandra Pineda", evaluador: "Martha López", tipo: "RECUSACION", presentada: "2026-11-05T08:30", estado: "PRESENTADA", puedeDecidir: true },
    ])
    forzarFuncionMock("ADM")
    expect(await solicitudes()).toMatchObject([{ evaluado: "Sandra Pineda", evaluador: null, puedeDecidir: false }])
    forzarFuncionMock("ATE")
    expect((await solicitudes()).map((s) => [s.evaluado, s.evaluador, s.tipo, s.estado])).toEqual([
      ["Sandra Pineda", "Martha López", "RECUSACION", "PRESENTADA"],
      ["Hugo Prieto", "Jorge Salazar", "IMPEDIMENTO", "DECIDIDA"],
    ])
    expect((await q.fetchSolicitudes({ ...todasSolicitudes, tipo: "IMPEDIMENTO" })).rows.map((s) => s.evaluado)).toEqual(["Hugo Prieto"])
    expect((await q.fetchSolicitudes({ ...todasSolicitudes, buscar: "salazar" })).rows.map((s) => s.evaluado)).toEqual(["Hugo Prieto"])
  })

  it("el impedimento de Hugo Prieto: aceptado, con Pilar Quintero de sustituta", async () => {
    forzarFuncionMock("EVR")
    const [hugo] = await solicitudes()
    const d = await q.fetchSolicitud(hugo.id)
    expect(d).toMatchObject({ evaluado: "Hugo Prieto", tipo: "IMPEDIMENTO", presentadaPor: { nombre: "Jorge Salazar", funcion: "EVALUADOR" } })
    expect(d.decision).toMatchObject({ decision: "ACEPTADA", sustituto: "Pilar Quintero" })
  })

  it("Rechazada: la marca se quita y se desbloquea la valoración final de Sandra Pineda", async () => {
    const fila = async () => (await qe.fetchEvaluaciones({ buscar: "Sandra", ciclo: 2026, estado: "", tipoEvaluado: "", conPendientes: null, page: 0, pageSize: 50 })).rows[0]
    expect(await fila()).toMatchObject({ conSolicitud: true, puede: { registrarValoracion: false } })
    forzarFuncionMock("SUP")
    const [s] = await solicitudes()
    await m.decidirSolicitud({ id: s.id, decision: "RECHAZADA", sustitutoId: null, motivacion: "No se acredita el conflicto de intereses." })
    forzarFuncionMock("ADM")
    expect(await fila()).toMatchObject({ conSolicitud: false, puede: { registrarValoracion: true } })
    expect(buscarEvaluacion(EVALUACION.SANDRA_PINEDA)!.evaluador!.nombre).toBe("Martha López")
    const d = await q.fetchSolicitud(s.id)
    expect(d.decision).toMatchObject({ decision: "RECHAZADA", sustituto: null, por: "Raúl Méndez" })
  })

  it("Aceptada: el sustituto pasa a evaluar y el evaluador anterior pierde el acceso", async () => {
    forzarFuncionMock("SUP")
    const [s] = await solicitudes()
    const candidatos = await q.fetchSustitutos(s.id)
    expect(candidatos.map((c) => c.nombre)).toContain("Andrés Lozano")
    expect(candidatos.map((c) => c.nombre)).not.toContain("Martha López")
    expect(candidatos.map((c) => c.nombre)).not.toContain("Sandra Pineda")
    const falla = await m.decidirSolicitud({ id: s.id, decision: "ACEPTADA", sustitutoId: null, motivacion: "Sin sustituto." }).catch((x) => x)
    expect(mensaje(falla)).toBe("Elija el evaluador sustituto.")
    const andres = candidatos.find((c) => c.nombre === "Andrés Lozano")!
    expect(await m.decidirSolicitud({ id: s.id, decision: "ACEPTADA", sustitutoId: andres.id, motivacion: "Se acredita el proceso disciplinario previo." })).toMatchObject({
      evaluador: "Andrés Lozano",
    })
    const e = buscarEvaluacion(EVALUACION.SANDRA_PINEDA)!
    expect([e.conSolicitud, e.evaluador!.nombre]).toEqual([false, "Andrés Lozano"])
    forzarFuncionMock("ADM")
    expect(status(await qe.fetchFicha(EVALUACION.SANDRA_PINEDA).catch((x) => x))).toBe(404)
    // Sigue viendo la solicitud que la involucra, ya decidida: contra la decisión no hay recurso.
    expect(status(await m.decidirSolicitud({ id: s.id, decision: "RECHAZADA", sustitutoId: null, motivacion: "Otra vez." }).catch((x) => x))).toBe(409)
  })

  it("solo el superior decide", async () => {
    const [s] = await solicitudes()
    expect(status(await m.decidirSolicitud({ id: s.id, decision: "RECHAZADA", sustitutoId: null, motivacion: "No soy el superior." }).catch((x) => x))).toBe(403)
    expect(status(await q.fetchSustitutos(s.id).catch((x) => x))).toBe(403)
  })

  it("el evaluador presenta un impedimento: marca la evaluación y bloquea la valoración final", async () => {
    const lista = await q.fetchEvaluacionesImpedimento()
    expect(lista.map((x) => x.evaluado)).toEqual(expect.arrayContaining(["Juan Ramírez", "Sandra Pineda"]))
    expect(lista.every((x) => x.ciclo === 2026)).toBe(true)
    await m.presentarImpedimento({ evaluacionId: EVALUACION.JUAN_RAMIREZ, causal: "Tengo parentesco con el evaluado dentro del cuarto grado de consanguinidad.", soportes: [pdf()] })
    const juan = buscarEvaluacion(EVALUACION.JUAN_RAMIREZ)!
    expect(juan.conSolicitud).toBe(true)
    expect(juan.solicitudes!.at(-1)).toMatchObject({ tipo: "IMPEDIMENTO", estado: "PRESENTADA", presentadaPor: { nombre: "Martha López", funcion: "EVALUADOR" }, soportes: ["soporte.pdf"] })
    const fila = (await qe.fetchEvaluaciones({ buscar: "Juan Ramírez", ciclo: 2026, estado: "", tipoEvaluado: "", conPendientes: null, page: 0, pageSize: 50 })).rows[0]
    expect(fila.puede.registrarValoracion).toBe(false)
    expect((await q.fetchEvaluacionesImpedimento()).map((x) => x.id)).not.toContain(EVALUACION.JUAN_RAMIREZ)
    const otra = await m.presentarImpedimento({ evaluacionId: EVALUACION.JUAN_RAMIREZ, causal: "Otra vez.", soportes: [] }).catch((x) => x)
    expect(status(otra)).toBe(400)
    const larga = await m.presentarImpedimento({ evaluacionId: EVALUACION.ANDRES_LOZANO, causal: "x".repeat(1001), soportes: [] }).catch((x) => x)
    expect(status(larga)).toBe(400)
  })

  it("quien no evalúa no tiene evaluaciones para el impedimento", async () => {
    forzarFuncionMock("SUP")
    expect(await q.fetchEvaluacionesImpedimento()).toEqual([])
  })
})
