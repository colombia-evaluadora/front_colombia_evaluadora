import { describe, expect, it } from "vitest"

import { lineasAviso } from "@/features/notificaciones/lib/lineas-aviso"
import { tituloNotificacion } from "@/features/notificaciones/lib/deep-link"

describe("lineasAviso", () => {
  it("separa el cuerpo de un informe desactualizado en título y bajada", () => {
    expect(
      lineasAviso({
        tipo: "INFORME_DESACTUALIZADO",
        cuerpo: "Se aprobó la recuperación de Luis: 2 informes quedaron desactualizados\nInforme de período PE1 · Consolidado del grupo 6°A",
      }),
    ).toEqual({
      titulo: "Se aprobó la recuperación de Luis: 2 informes quedaron desactualizados",
      bajada: "Informe de período PE1 · Consolidado del grupo 6°A",
    })
  })

  it("un cuerpo de una línea (aviso viejo) se pinta como hoy", () => {
    expect(lineasAviso({ tipo: "INFORME_DESACTUALIZADO", cuerpo: "Quedó desactualizado el informe del periodo." })).toBeNull()
  })

  it("otros tipos no se parten aunque traigan saltos de línea", () => {
    expect(lineasAviso({ tipo: "CIERRE_ACADEMICO", cuerpo: "a\nb" })).toBeNull()
  })

  it("sin cuerpo no hay líneas", () => {
    expect(lineasAviso({ tipo: "INFORME_DESACTUALIZADO", cuerpo: null })).toBeNull()
  })
})

describe("tituloNotificacion", () => {
  const aviso = { titulo: "Informe desactualizado", actores: ["Marcela López"], conteo: 1 }

  it("los avisos del sistema no llevan el nombre del actor", () => {
    expect(tituloNotificacion({ ...aviso, tipo: "INFORME_DESACTUALIZADO" })).toBe("Informe desactualizado")
    expect(tituloNotificacion({ ...aviso, tipo: "CIERRE_ACADEMICO" })).toBe("Informe desactualizado")
  })

  it("los demás conservan el prefijo", () => {
    expect(tituloNotificacion({ ...aviso, tipo: "FORO" })).toBe("Marcela López: Informe desactualizado")
  })
})
