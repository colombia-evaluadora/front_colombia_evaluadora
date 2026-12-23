import { describe, expect, it } from "vitest"

import { agruparListas } from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"
import {
  bannerFamilia,
  errorServidorFamilia,
  contextoDe,
  datosParaGuardar,
  derivarRespuestas,
  formularioDeFamilia,
  hayCambios,
  resumenIntegrante,
  validarFamilia,
} from "@/features/portal/seguimiento/familia/utils/familia"
import { familiaMock, opcionesFamiliaMock } from "@/mocks/db/portal/familia"

const listas = agruparListas(opcionesFamiliaMock)
const id = (lista: string, valor: string) =>
  String(opcionesFamiliaMock.find((o) => o.lista === lista && o.valor === valor)?.id)

const datos = (parche: Partial<DatosFamilia> = {}) => ({ ...familiaMock(7001, "por-confirmar"), ...parche })

describe("derivarRespuestas", () => {
  it("sin casillas: No dispone, sin internet y sin programas", () => {
    const r = derivarRespuestas({ servicios: [], programas: [] }, listas)
    expect(r).toEqual({
      infoServicios: id("INFO_SERVICIOS_VIVIENDA", "NO_DISPONE"),
      internetHogar: id("RESPUESTA_DISPONIBILIDAD", "NO"),
      internetEstudiar: id("RESPUESTA_DISPONIBILIDAD", "NO"),
      infoProgramas: id("INFO_PROGRAMAS_SOCIALES", "NINGUNO"),
    })
  })

  it("con servicios, internet y programas marcados", () => {
    const r = derivarRespuestas(
      { servicios: [id("SERVICIO_BASICO_VIVIENDA", "ACUEDUCTO"), id("SERVICIO_BASICO_VIVIENDA", "INTERNET")], programas: ["1"] },
      listas,
    )
    expect(r.infoServicios).toBe(id("INFO_SERVICIOS_VIVIENDA", "SERVICIOS_IDENTIFICADOS"))
    expect(r.internetHogar).toBe(id("RESPUESTA_DISPONIBILIDAD", "SI"))
    expect(r.internetEstudiar).toBe(r.internetHogar)
    expect(r.infoProgramas).toBe(id("INFO_PROGRAMAS_SOCIALES", "RECIBE_PROGRAMAS"))
  })
})

describe("formulario y guardado", () => {
  const base = datos()
  const si = opcionesFamiliaMock.find((o) => o.lista === "RESPUESTA_DISPONIBILIDAD" && o.valor === "SI")!
  const d = {
    ...base,
    vivienda: { ...base.vivienda, internet_hogar: { id: si.id, valor: si.valor, nombre: si.nombre } },
  }
  const v = formularioDeFamilia(d, listas)
  const contexto = contextoDe(d, listas)

  it("marca Internet al leer si el hogar tiene internet", () => {
    expect(v.servicios).toContain(id("SERVICIO_BASICO_VIVIENDA", "INTERNET"))
  })

  it("el acudiente derivado no entra al formulario ni se manda", () => {
    expect(v.integrantes).toHaveLength(3)
    const body = datosParaGuardar(v, contexto)
    expect((body.integrantes as unknown[]).length).toBe(3)
  })

  it("manda las respuestas derivadas y servicios sin Internet", () => {
    const body = datosParaGuardar(v, contexto)
    expect(body.fk_internet_hogar).toBe(Number(id("RESPUESTA_DISPONIBILIDAD", "SI")))
    expect(body.fk_internet_estudiar).toBe(body.fk_internet_hogar)
    expect(body.fk_info_servicios).toBe(Number(id("INFO_SERVICIOS_VIVIENDA", "SERVICIOS_IDENTIFICADOS")))
    expect(body.servicios).not.toContain(Number(id("SERVICIO_BASICO_VIVIENDA", "INTERNET")))
  })

  it("no manda lo que el prototipo no dibuja", () => {
    const body = datosParaGuardar(v, contexto)
    for (const clave of ["fk_asistencia_acudiente", "trayectoria_fuente", "dificultades_fecha", "otra_informacion"]) {
      expect(body).not.toHaveProperty(clave)
    }
  })

  it("el formulario leído del back no tiene errores", () => {
    expect(validarFamilia(v, contexto)).toEqual({})
  })

  it("detecta cambios sin contar las claves de las filas", () => {
    expect(hayCambios(v, formularioDeFamilia(d, listas))).toBe(false)
    expect(hayCambios({ ...v, personas: "9" }, v)).toBe(true)
  })

  it("pide personas en el hogar", () => {
    expect(validarFamilia({ ...v, personas: "" }, contexto)["hogar-personas"]).toBeTruthy()
  })
})

describe("resumenIntegrante", () => {
  it("une lo que hay", () => {
    const [primero] = formularioDeFamilia(datos(), listas).integrantes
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
