import { describe, expect, it } from "vitest"

import { FILTROS_INICIO_VACIOS } from "@/features/inicio/api/types/inicio"
import { bitacoraSearchSchema } from "@/features/bitacora/api/schema"
import { conservacionSearchSchema } from "@/features/administration/conservacion-datos/api/schema"
import { inscripcionReservasSearchSchema } from "@/features/coverage/inscripcion-reservas/api/schema"
import { searchDeVer } from "@/features/inicio/lib/ver"

const conEstablecimiento = { ...FILTROS_INICIO_VACIOS, establecimiento: 7 }
const ver = (ruta: string, filtros: Record<string, unknown> = {}) => ({ ruta, destino: "x", filtros })

describe("searchDeVer", () => {
  it("lleva a la Bitácora los filtros de la tarjeta y el establecimiento como texto", () => {
    const s = searchDeVer(ver("/app/registro-de-actividad/bitacora", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }), conEstablecimiento)
    expect(bitacoraSearchSchema.parse(s)).toMatchObject({ establecimiento: "7", modulo: "ADMINISTRACION", accion: ["ACCESO"] })
  })

  it("abre Conservación de datos en Vencidos con el establecimiento elegido", () => {
    const s = searchDeVer(ver("/app/administracion/conservacion-datos", { tab: "vencidos" }), conEstablecimiento)
    expect(conservacionSearchSchema.parse(s)).toMatchObject({ tab: "vencidos", establecimiento: 7 })
  })

  it("abre Reservas con su estado y la sede como texto", () => {
    const s = searchDeVer(ver("/app/cobertura/inscritos", { tab: "reservas", estado: "RESERVADA", porConfirmar: true }), {
      ...FILTROS_INICIO_VACIOS,
      sede: 4,
    })
    expect(inscripcionReservasSearchSchema.parse(s)).toMatchObject({ tab: "reservas", estado: "RESERVADA", porConfirmar: true, sede: "4" })
  })

  it("el filtro de la tarjeta gana al de la cabecera y lo vacío no viaja", () => {
    expect(searchDeVer(ver("/app/asistencia", { grupo: 3 }), { ...FILTROS_INICIO_VACIOS, gradoGrupo: 9 })).toEqual({ grupo: 3 })
    expect(searchDeVer(ver("/app/administracion/listas-valor"), conEstablecimiento)).toEqual({})
  })

  it("Deserción escolar abre Fuera de matrícula por Establecimiento", () => {
    expect(searchDeVer(ver("/app/cobertura/informes-reportes"), conEstablecimiento, "CO_DESERCION")).toEqual({
      informe: "fuera-matricula",
      agruparFuera: "ESTABLECIMIENTO",
    })
  })
})
