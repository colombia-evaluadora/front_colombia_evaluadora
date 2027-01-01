import { describe, expect, it } from "vitest"

import type { PeriodoComite } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import type { CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"
import { actualizarCasoInput, desdeCaso } from "@/features/gestion-estudiantil/convivencia/utils/caso-form"
import { errorLugar, ocupaCargo, periodosCopiablesDe, rotuloPeriodo } from "@/features/gestion-estudiantil/convivencia/utils/comite"
import { datosPendientesCaso } from "@/features/gestion-estudiantil/convivencia/utils/datos-pendientes"
import { conDanosGuardados, conGuardado } from "@/features/gestion-estudiantil/convivencia/utils/detalle"
import { itemsResolucion } from "@/features/gestion-estudiantil/convivencia/utils/proceso-detalle"
import { fechaRecursoInicial, validarRecurso } from "@/features/gestion-estudiantil/convivencia/utils/proceso-etapas"
import { textoSinCasos } from "@/features/gestion-estudiantil/convivencia/utils/siuce"

const periodo = (fk_periodo: number, ee: number, fk_comite: number | null = 1) =>
  ({ fk_periodo, fk_establecimiento: ee, establecimiento: `EE ${ee}`, etiqueta: `P${fk_periodo}`, fk_comite }) as PeriodoComite

describe("documentos del proceso", () => {
  const base = { comunicacion_cargos: true, acta_descargos: true }

  it("ofrece la resolución de la decisión antes de registrarla", () => {
    expect(itemsResolucion({ ...base, resolucion: true })).toEqual([{ fkRecurso: null, etiqueta: "Generar resolución" }])
    expect(itemsResolucion({ ...base, resolucion: false })).toEqual([])
  })

  it("un ítem por acto, con el recurso sin resolver", () => {
    const items = itemsResolucion({
      ...base,
      resolucion: true,
      resoluciones: [
        { tipo: "DECISION", fk_recurso: null, etiqueta: "Decisión" },
        { tipo: "RECURSO", fk_recurso: 9, etiqueta: "Resolución de la apelación", resuelto: false },
      ],
    })
    expect(items.map((i) => i.fkRecurso)).toEqual([null, 9])
    expect(items[1].etiqueta).toBe("Generar resolución · Resolución de la apelación")
  })
})

describe("recurso con el plazo vencido", () => {
  const v = { tipo: "1", presentacion: "2", argumentos: "x".repeat(20), escrito: [new File(["a"], "a.pdf", { type: "application/pdf" })], instancia: "3" }

  it("no propone hoy y solo admite presentaciones dentro del plazo", () => {
    expect(fechaRecursoInicial("2026-05-20", "2026-05-10")).toBe("")
    expect(fechaRecursoInicial("2026-05-05", "2026-05-10")).toBe("2026-05-05")
    expect(validarRecurso({ ...v, fecha: "2026-05-08" }, "2026-05-20", "2026-05-03", "2026-05-10").fecha).toBeUndefined()
    expect(validarRecurso({ ...v, fecha: "2026-05-15" }, "2026-05-20", "2026-05-03", "2026-05-10").fecha).toBeDefined()
    expect(validarRecurso({ ...v, fecha: "2026-05-01" }, "2026-05-20", "2026-05-03", "2026-05-10").fecha).toBeDefined()
  })

  it("el aviso sin casos nombra la base de fecha", () => {
    expect(textoSinCasos(false, null, "CONOCIMIENTO")).toContain("fecha de conocimiento")
  })
})

describe("comité", () => {
  it("copia solo del mismo establecimiento y lo nombra si hay varios", () => {
    const todos = [periodo(1, 10), periodo(2, 10), periodo(3, 20), periodo(4, 10, null)]
    expect(periodosCopiablesDe(todos[0], todos).map((p) => p.fk_periodo)).toEqual([2])
    expect(rotuloPeriodo(todos[0], todos)).toBe("P1 · EE 10")
    expect(rotuloPeriodo(todos[0], [todos[0]])).toBe("P1")
  })

  it("el cargo queda libre el día de «hasta»", () => {
    expect(ocupaCargo(null, "2026-05-10")).toBe(true)
    expect(ocupaCargo("2026-05-11", "2026-05-10")).toBe(true)
    expect(ocupaCargo("2026-05-10", "2026-05-10")).toBe(false)
  })

  it("el lugar va de 3 a 150", () => {
    expect(errorLugar("ab")).toBeDefined()
    expect(errorLugar("abc")).toBeUndefined()
    expect(errorLugar("x".repeat(151))).toBeDefined()
  })
})

describe("caso", () => {
  const caso = {
    id: 40,
    fk_tlv_tipo: 1,
    fecha_conocimiento: "2026-01-10",
    fk_tlv_manifestacion: 1,
    fk_tlv_lugar: 2,
    descripcion: "Hechos",
    estudiantes: [{ id: 1, fk_matricula: 7, fk_tlv_rol: null, nombre: "Ana" }],
    otros_involucrados: [],
  } as unknown as CasoDetalle

  it("un rol nulo queda vacío y se lista como pendiente", () => {
    expect(desdeCaso(caso).estudiantes[0].rol).toBe("")
    expect(datosPendientesCaso(caso)).toContain("el rol de cada estudiante")
  })

  it("el reintento de Modificar no repite lo que ya quedó guardado", () => {
    const v = desdeCaso(caso)
    v.estudiantes = [{ ...v.estudiantes[0], rol: "9" }, { fk_matricula: 99, nombre: "Nuevo", grado: "", rol: "9" }]
    v.involucrados = [{ key: "n", tipo: "4", nombre: "Eva", tipoDoc: "", numDoc: "", rol: "9", fk_funcionario: null }]
    const recargado = {
      ...caso,
      estudiantes: [...(caso.estudiantes ?? []), { id: 2, fk_matricula: 99, fk_tlv_rol: 9, nombre: "Nuevo" }],
      otros_involucrados: [{ id: 5, fk_tlv_tipo_involucrado: 4, fk_funcionario: null, nombre: "Eva", numero_documento: null, fk_tlv_rol: 9 }],
    } as unknown as CasoDetalle
    const input = actualizarCasoInput(recargado, v, false, false)
    expect(input.estudiantesNuevos).toEqual([])
    expect(input.estudiantesQuitados).toEqual([])
    expect(input.involucradosNuevos).toEqual([])
    expect(input.involucradosQuitados).toEqual([])
    expect(input.rolesCambiados).toEqual([{ id: 1, fk_tlv_rol: 9 }])
  })

  it("quitar un involucrado y volver a agregarlo con otro rol sí se guarda", () => {
    const v = desdeCaso(caso)
    v.involucrados = [{ key: "n", tipo: "4", nombre: "Eva", tipoDoc: "", numDoc: "", rol: "8", fk_funcionario: null }]
    const guardado = {
      ...caso,
      otros_involucrados: [{ id: 5, fk_tlv_tipo_involucrado: 4, fk_funcionario: null, nombre: "Eva", numero_documento: null, fk_tlv_rol: 9 }],
    } as unknown as CasoDetalle
    const input = actualizarCasoInput(guardado, v, false, false)
    expect(input.involucradosNuevos).toHaveLength(1)
    expect(input.involucradosQuitados).toEqual([5])
  })

  it("el valor inactivo sigue como opción", () => {
    const catalogo = [{ value: "1", label: "Uno" }]
    expect(conGuardado(catalogo, 2, "Dos")).toHaveLength(2)
    expect(conGuardado(catalogo, 1, "Uno")).toHaveLength(1)
    expect(conDanosGuardados(catalogo, [1, 3], ["Tres", "Uno"])[1]).toEqual({ value: "3", label: "Tres" })
  })
})
