import { describe, expect, it } from "vitest"

import { agruparListas, formDesdeDetalle } from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"
import {
  bannerFamilia,
  errorServidorFamilia,
  contextoDe,
  datosParaGuardar,
  hayCambios,
  resumenIntegrante,
  validarFamilia,
} from "@/features/portal/seguimiento/familia/utils/familia"
import { familiaMock, opcionesFamiliaMock } from "@/mocks/db/portal/familia"

const listas = agruparListas(opcionesFamiliaMock)
const id = (lista: string, valor: string) =>
  String(opcionesFamiliaMock.find((o) => o.lista === lista && o.valor === valor)?.id)

const datos = (parche: Partial<DatosFamilia> = {}) => ({ ...familiaMock(7001, "por-confirmar"), ...parche })

describe("formulario y guardado", () => {
  const d = datos()
  const v = formDesdeDetalle(d)
  const contexto = contextoDe(d, listas)

  it("el acudiente derivado no entra al formulario ni se manda", () => {
    expect(v.integrantes).toHaveLength(3)
    const body = datosParaGuardar(v, contexto)
    expect((body.integrantes as unknown[]).length).toBe(3)
  })

  it("manda las cuatro respuestas como se capturaron, sin derivarlas", () => {
    const body = datosParaGuardar({ ...v, internetHogar: id("RESPUESTA_DISPONIBILIDAD", "NO"), internetEstudiar: "" }, contexto)
    expect(body.fk_internet_hogar).toBe(Number(id("RESPUESTA_DISPONIBILIDAD", "NO")))
    expect(body.fk_internet_estudiar).toBeNull()
  })

  it("no pone valores por defecto", () => {
    const vacio = { ...v, infoServicios: "", internetHogar: "", internetEstudiar: "", infoProgramas: "" }
    expect(Object.keys(validarFamilia(vacio, contexto))).toEqual(
      expect.arrayContaining(["vivienda-info-servicios", "internet-hogar", "internet-estudiar", "socio-info-programas"]),
    )
  })

  it("exige la frecuencia de cambio de domicilio", () => {
    expect(validarFamilia({ ...v, frecuenciaDomicilio: "" }, contexto)["vivienda-frecuencia-domicilio"]).toBeTruthy()
  })

  it("manda todo lo del formulario menos la asistencia del acudiente", () => {
    const body = datosParaGuardar({ ...v, otraInfo: "Dato", aportantesExt: "1" }, contexto)
    expect(body).not.toHaveProperty("fk_asistencia_acudiente")
    expect(body).toMatchObject({ otra_informacion: "Dato", aportantes_externos: 1 })
    expect(body).toHaveProperty("trayectoria_fuente")
    expect(body).toHaveProperty("dificultades_fecha")
  })

  it("detecta cambios sin contar las claves de las filas", () => {
    expect(hayCambios(v, formDesdeDetalle(d))).toBe(false)
    expect(hayCambios({ ...v, personas: "9" }, v)).toBe(true)
  })

  it("pide personas en el hogar", () => {
    expect(validarFamilia({ ...v, personas: "" }, contexto)["hogar-personas"]).toBeTruthy()
  })
})

describe("resumenIntegrante", () => {
  it("une lo que hay", () => {
    const [primero] = formDesdeDetalle(datos()).integrantes
    expect(resumenIntegrante(primero, listas)).toContain("Vive con el estudiante")
  })
})

describe("errorServidorFamilia", () => {
  it("ubica el motivo del back junto a su campo", () => {
    const e = errorServidorFamilia("Indique por qué no vive con sus padres (puede escribir Sin información)")
    expect(e.clave).toBe("hogar-motivo-no-vive")
  })
  it("otro mensaje queda solo en el banner", () => {
    expect(errorServidorFamilia("Seleccione el parentesco de cada integrante").clave).toBeNull()
  })
})

describe("bannerFamilia", () => {
  it("copia del año pasado", () => {
    const b = bannerFamilia(datos())
    expect(b?.titulo).toBe("Confirme los datos de su familia para " + datos().anio)
    expect(b?.texto).toContain("Copiamos los del año pasado")
  })

  it("sin permiso de modificar, informa que es de consulta", () => {
    expect(bannerFamilia(datos({ puede_modificar: false }))?.titulo).toBe("Datos solo de consulta")
  })

  it("confirmada", () => {
    const b = bannerFamilia(datos({ estado: "CONFIRMADA", fecha_confirmacion: "2027-03-05", confirmada_por: "Acudiente" }))
    expect(b?.texto).toContain("05/03/2027")
  })
})
