import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Recorre el contrato del Inicio (docs/inicio/contrato-back.md) contra su mock.
vi.mock("@/config/env", () => ({
  env: {
    API_URL: "http://localhost/api",
    ENABLE_API_MOCKING: true,
    APP_URL: "http://localhost",
    NAME: "TEST",
  },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { inicioHandlers } = await import("@/mocks/handlers/inicio")
const { reiniciarPreferencia, umbralesDb, indicadoresApagadosDb } = await import("@/mocks/db/inicio/inicio")
const { forzarRolMock } = await import("@/mocks/db/inicio/roles")
const { fetchComparacion } = await import("@/features/inicio/api/query/use-configuracion-query")
const { fetchContextoInicio, fetchTarjetasInicio, fetchAmpliarTarjeta, fetchListaTarjetasInicio, fetchTarjetaInicio } =
  await import("@/features/inicio/api/query/use-inicio-query")
const { fetchPersonalizacion } = await import("@/features/inicio/api/query/use-personalizacion-query")
const { fetchConfiguracionIndicador } = await import("@/features/inicio/api/query/use-configuracion-query")
const { fetchOpcionesDesglose, fetchDesglose } = await import("@/features/inicio/api/query/use-desglose-query")
const { fetchEstudiantesDesglose } = await import("@/features/inicio/api/query/use-estudiantes-desglose-query")
const { guardarPersonalizacion, restablecerPersonalizacion } = await import("@/features/inicio/api/mutations/personalizacion")
const { guardarConfiguracionIndicador } = await import("@/features/inicio/api/mutations/configuracion")
const { FILTROS_INICIO_VACIOS } = await import("@/features/inicio/api/types/inicio")

const server = setupServer(...inicioHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  forzarRolMock(null)
  reiniciarPreferencia()
  umbralesDb.clear()
  indicadoresApagadosDb.horas_efectivas = "N"
})

describe("Inicio: contexto y tarjetas", () => {
  it("trae el saludo y solo los filtros del alcance", async () => {
    const contexto = await fetchContextoInicio()
    expect(contexto.rol).toBe("Administrador del establecimiento")
    expect(contexto.filtros.establecimiento).toBeNull()
    expect(contexto.filtros.sede?.length).toBeGreaterThan(0)
  })

  it("dibuja las dos zonas con las cifras del prototipo (H.1.ADM.1)", async () => {
    const t = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(t.atencion.map((x) => x.codigo)).toContain("CO_INSCRIPCIONES_PENDIENTES")
    const riesgo = t.indicadores.find((x) => x.codigo === "GE_RIESGO_EXTRAEDAD")
    expect(riesgo?.cifras[0]?.valor).toBe(88.6)
    expect(riesgo?.nivel?.valor).toBe("MEDIO")
  })

  it("la lista trae las mismas tarjetas sin calcular y cada una se calcula aparte igual que en bloque", async () => {
    const [lista, todas] = await Promise.all([
      fetchListaTarjetasInicio(FILTROS_INICIO_VACIOS),
      fetchTarjetasInicio(FILTROS_INICIO_VACIOS),
    ])
    expect(lista.atencion.map((x) => x.codigo)).toEqual(todas.atencion.map((x) => x.codigo))
    expect(lista.indicadores.map((x) => x.codigo)).toEqual(todas.indicadores.map((x) => x.codigo))
    expect(lista.indicadores[0]?.titulo).toBe(todas.indicadores[0]?.titulo)
    const riesgo = await fetchTarjetaInicio("GE_RIESGO_EXTRAEDAD", FILTROS_INICIO_VACIOS)
    expect(riesgo).toEqual(todas.indicadores.find((x) => x.codigo === "GE_RIESGO_EXTRAEDAD"))
  })

  it("avisa el período que no existe en algún Período Académico (H.1.ADM.1j)", async () => {
    const t = await fetchTarjetasInicio({ ...FILTROS_INICIO_VACIOS, periodo: "PE2" })
    expect(t.indicadores.some((x) => x.avisoPeriodo?.includes("Segundo período"))).toBe(true)
  })

  it("con filtros sin datos marca la zona vacía (H.1.ADM.1h)", async () => {
    const t = await fetchTarjetasInicio({ ...FILTROS_INICIO_VACIOS, gradoGrupo: 71 })
    expect(t.sinResultadosFiltros).toBe(true)
    expect(t.indicadores).toHaveLength(0)
  })

  it("Ampliar trae la tabla con la fila Total y respeta Ordenar por", async () => {
    const porNombre = await fetchAmpliarTarjeta("CO_MATRICULA_SEDE_JORNADA", FILTROS_INICIO_VACIOS, "NOMBRE", false)
    const nombres = porNombre.tabla.filas.map((f) => String(f.nombre))
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b)))
    expect(porNombre.tabla.total?.total).toBe(2870)
  })
})

describe("Inicio: Personalizar (Reglas 49 y 50)", () => {
  it("quita una tarjeta, la vuelve a agregar y anuncia las nuevas", async () => {
    const antes = await fetchPersonalizacion()
    expect(antes.some((t) => t.nueva)).toBe(true)
    const tarjetas = antes.map((t, i) => ({
      codigo: t.codigo,
      visible: t.codigo === "GE_MAPEO_BAP" ? false : t.visible,
      posicion: i + 1,
    }))
    await guardarPersonalizacion({ tarjetas, descartadas: antes.filter((t) => t.nueva).map((t) => t.codigo) })

    const despues = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(despues.indicadores.some((t) => t.codigo === "GE_MAPEO_BAP")).toBe(false)
    expect(despues.hayTarjetasNuevas).toBe(false)

    await restablecerPersonalizacion()
    const restablecido = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(restablecido.indicadores.some((t) => t.codigo === "GE_MAPEO_BAP")).toBe(true)
  })
})

describe("Inicio: configurar indicador (H.1.IND.CNF.3*)", () => {
  it("el plazo lo fija la entidad territorial y los umbrales se editan", async () => {
    const config = await fetchConfiguracionIndicador("GE_ALERTAS_EXTRAEDAD")
    expect(config?.plazo?.editable).toBe(false)
    expect(config?.plazo?.nota).toBe("Lo fija la entidad territorial")
    expect(config?.modo).toBe("EDITAR")
  })

  it("rechaza Medio mayor o igual que Alto y, sin umbrales, la tarjeta pierde el nivel (Regla 47)", async () => {
    await expect(
      guardarConfiguracionIndicador({ codigo: "GE_ALERTAS_EXTRAEDAD", plazo: null, umbralMedio: 90, umbralAlto: 80 }),
    ).rejects.toBeTruthy()

    await guardarConfiguracionIndicador({ codigo: "GE_ALERTAS_EXTRAEDAD", plazo: null, umbralMedio: null, umbralAlto: null })
    const t = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(t.indicadores.find((x) => x.codigo === "GE_ALERTAS_EXTRAEDAD")?.nivel).toBeNull()
  })
})

describe("Inicio: desglose (H.1.IND.2)", () => {
  it("agrupa por Sede y Jornada con las columnas y cifras del prototipo", async () => {
    const opciones = await fetchOpcionesDesglose("GE_RIESGO_EXTRAEDAD")
    expect(opciones.agruparInicial).toBe("SEDE_JORNADA")
    const d = await fetchDesglose("GE_RIESGO_EXTRAEDAD", {
      filtros: {},
      agruparPor: "SEDE_JORNADA",
      mostrar: "RESULTADO",
      page: 0,
      pageSize: 50,
    })
    expect(d.columnas.map((c) => c.rotulo)).toContain("Intervenidos a tiempo")
    const suma = d.filas.reduce((a, f) => a + Number(f.c1), 0)
    expect(d.total?.c1).toBe(suma)
  })

  it("en otra agrupación reparte el Total del prototipo entre los grupos", async () => {
    const d = await fetchDesglose("GE_RIESGO_EXTRAEDAD", { filtros: {}, agruparPor: "GRADO", mostrar: "RESULTADO", page: 0, pageSize: 50 })
    expect(d.columnas[0].rotulo).toBe("Grado")
    expect(d.total?.c1).toBe(d.filas.reduce((a, f) => a + Number(f.c1), 0))
  })

  it("un filtro de la misma dimensión deja solo las filas elegidas y el Total las suma", async () => {
    const d = await fetchDesglose("GE_RIESGO_EXTRAEDAD", {
      filtros: { SEDE_JORNADA: [1, 3] },
      agruparPor: "SEDE_JORNADA",
      mostrar: "RESULTADO",
      page: 0,
      pageSize: 50,
    })
    expect(d.filas.map((f) => f.grupo)).toEqual(["Sede Principal · Mañana", "Sede Norte · Mañana"])
    expect(d.total?.c1).toBe(d.filas.reduce((a, f) => a + Number(f.c1), 0))
  })

  it("Alternativas educativas ofrece Mostrar: Excluidos y sus motivos (H.1.IND.16a)", async () => {
    const opciones = await fetchOpcionesDesglose("GE_ALTERNATIVAS")
    expect(opciones.mostrar).toBe(true)
    const d = await fetchDesglose("GE_ALTERNATIVAS", { filtros: {}, agruparPor: "SEDE_JORNADA", mostrar: "EXCLUIDOS", page: 0, pageSize: 50 })
    expect(d.columnas.map((c) => c.rotulo)).toContain("Estudiante retirado")
  })

  it("PIAR y Apoyos ofrecen sus excluidos con sus propios motivos (H.1.IND.18a y 19a)", async () => {
    for (const [codigo, motivo] of [
      ["GE_PIAR_ELABORADOS", "Condición especial retirada"],
      ["GE_APOYOS_AJUSTES", "PIAR cerrado antes del fin del período"],
    ]) {
      expect((await fetchOpcionesDesglose(codigo)).mostrar).toBe(true)
      const d = await fetchDesglose(codigo, { filtros: {}, agruparPor: null, mostrar: "EXCLUIDOS", page: 0, pageSize: 50 })
      expect(d.columnas.map((c) => c.rotulo)).toContain(motivo)
    }
  })

  it("Cupo contratado: Faltan por matricular abre la lista de estudiantes del oferente (H.1.IND.1 y 3)", async () => {
    forzarRolMock("ATE")
    const d = await fetchDesglose("CO_CUPO_INGRESO", { filtros: {}, agruparPor: null, mostrar: "RESULTADO", page: 0, pageSize: 50 })
    const columna = d.columnas.find((c) => c.enlace === "ESTUDIANTES")
    expect(columna?.rotulo).toBe("Faltan por matricular")
    const fila = d.filas.find((f) => f.grupo === "Fundación Educativa del Caribe")!
    const lista = await fetchEstudiantesDesglose("CO_CUPO_INGRESO", { clave: Number(fila.clave), page: 0, pageSize: 50 })
    expect(lista.totalCount).toBe(58)
    expect(lista.filas).toHaveLength(50)
    expect(lista.columnas.map((c) => c.rotulo)).toEqual(["Documento", "Estudiante", "Sede y grado", "Estado de la reserva", "Días desde la asignación"])
    expect(lista.titulo).toBe("Faltan por matricular · Fundación Educativa del Caribe")
  })

  it("la lista de estudiantes filtra por Sede y Grado de la celda (H.1.IND.3)", async () => {
    forzarRolMock("ATE")
    const d = await fetchDesglose("CO_CUPO_INGRESO", { filtros: {}, agruparPor: null, mostrar: "RESULTADO", page: 0, pageSize: 50 })
    const clave = Number(d.filas.find((f) => f.grupo === "Fundación Educativa del Caribe")!.clave)
    const todos = await fetchEstudiantesDesglose("CO_CUPO_INGRESO", { clave, page: 0, pageSize: 50 })
    const sede = todos.sedes.find((o) => o.nombre === "Sede 2")!
    const grado = todos.grados.find((o) => o.nombre === "6°")!
    const filtrada = await fetchEstudiantesDesglose("CO_CUPO_INGRESO", { clave, sede: sede.id, grado: grado.id, page: 0, pageSize: 50 })
    expect(filtrada.totalCount).toBeGreaterThan(0)
    expect(filtrada.totalCount).toBeLessThan(todos.totalCount)
    expect(filtrada.filas.every((f) => f.c2 === "Sede 2 · 6°")).toBe(true)
  })

  it("Matrícula duplicada es una lista sin agrupación con su nota (H.1.IND.4)", async () => {
    forzarRolMock("ATE")
    const opciones = await fetchOpcionesDesglose("CO_MATRICULA_DUPLICADA")
    expect(opciones.agruparPor).toEqual([])
    expect(opciones.descripcion).toBe("14 estudiantes · hoy")
    const d = await fetchDesglose("CO_MATRICULA_DUPLICADA", { filtros: {}, agruparPor: null, mostrar: "RESULTADO", page: 0, pageSize: 50 })
    expect(d.filas).toHaveLength(14)
    expect(d.columnas.map((c) => c.rotulo)).toContain("Dónde está la otra matrícula")
  })

  it("Condición especial con orientación no ofrece Agrupar por ni corte (H.1.IND.20)", async () => {
    const opciones = await fetchOpcionesDesglose("GE_CONDICION_ORIENTACION")
    expect(opciones.agruparPor).toEqual([])
    expect(opciones.corte).toBeNull()
  })

  it("Estudiantes por profesional agrupa por profesional o por Sede y Jornada, a la fecha de hoy (H.1.IND.22)", async () => {
    const opciones = await fetchOpcionesDesglose("GE_ESTUDIANTES_POR_PROFESIONAL")
    expect(opciones.agruparPor).toEqual(["PROFESIONAL", "SEDE_JORNADA"])
    expect(opciones.agruparInicial).toBe("PROFESIONAL")
    expect(opciones.corte).toBe("HOY")
  })

  it("el desglose del establecimiento elige el ciclo; el territorial lo muestra fijo (H.1.IND.30 y 31)", async () => {
    forzarRolMock("ADM")
    const adm = await fetchOpcionesDesglose("ED_AVANCE_EVALUACION")
    expect(adm.ciclo).toBeNull()
    expect(adm.ciclos?.map((c) => c.nombre)).toEqual(["Ciclo 2026", "Ciclo 2025", "Ciclo 2024"])
    const anterior = await fetchDesglose("ED_AVANCE_EVALUACION", { filtros: {}, agruparPor: null, mostrar: "RESULTADO", ciclo: adm.ciclos![1].id, page: 0, pageSize: 50 })
    expect(anterior.total?.c7).toBe(100)
    forzarRolMock("ATE")
    const ate = await fetchOpcionesDesglose("ED_AVANCE_EVALUACION")
    expect(ate.ciclo).toBe("Ciclo 2026 de los establecimientos")
    expect(ate.ciclos).toBeNull()
  })
})

describe("Inicio: configuración por rol (Fase 5)", () => {
  it("el Administrador territorial edita el plazo; el del establecimiento lo ve fijado por la entidad", async () => {
    forzarRolMock("ATE")
    const ate = await fetchConfiguracionIndicador("GE_ALERTAS_EXTRAEDAD")
    expect(ate?.modo).toBe("EDITAR")
    expect(ate?.plazo?.editable).toBe(true)
    forzarRolMock("ADM")
    const adm = await fetchConfiguracionIndicador("GE_ALERTAS_EXTRAEDAD")
    expect(adm?.plazo?.editable).toBe(false)
    expect(adm?.plazo?.nota).toBe("Lo fija la entidad territorial")
  })

  it("el Supervisor territorial solo consulta la configuración y la comparación", async () => {
    forzarRolMock("STE")
    expect((await fetchConfiguracionIndicador("GE_ALERTAS_EXTRAEDAD"))?.modo).toBe("CONSULTAR")
    expect((await fetchComparacion("CO_DEMANDA_NO_ATENDIDA"))?.modo).toBe("CONSULTAR")
  })

  it("Horas efectivas solo aparece cuando la entidad territorial la enciende (Regla 43)", async () => {
    const antes = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(antes.indicadores.some((t) => t.codigo === "GA_HORAS_EFECTIVAS")).toBe(false)
    indicadoresApagadosDb.horas_efectivas = "S"
    const despues = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(despues.indicadores.some((t) => t.codigo === "GA_HORAS_EFECTIVAS")).toBe(true)
  })

  it("el desglose territorial se agrupa por Establecimiento, y la matrícula contratada por Oferente con excluidos", async () => {
    forzarRolMock("ATE")
    expect((await fetchOpcionesDesglose("GE_RIESGO_EXTRAEDAD")).agruparInicial).toBe("ESTABLECIMIENTO")
    const cupo = await fetchOpcionesDesglose("CO_CUPO_INGRESO")
    expect(cupo.agruparInicial).toBe("OFERENTE")
    expect(cupo.mostrar).toBe(true)
  })
})
