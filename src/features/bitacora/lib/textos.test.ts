import { describe, expect, it } from "vitest"

import type { BitacoraAccion, BitacoraCambio, BitacoraEvento } from "@/features/bitacora/api/types/bitacora"
import { autorReporte, enMinuscula, fechaHora, lineaEvento, resumenCambio, tituloDetalle } from "@/features/bitacora/lib/textos"

const evento = (accion: BitacoraAccion, extra: Partial<BitacoraEvento> = {}) =>
  ({ entidad: "Sede", registro: "Sede 2", accion, descripcion: null, reservado: false, ...extra }) as BitacoraEvento
const cambio = (campo: string, anterior: string | null, nuevo: string | null): BitacoraCambio => ({ campo, anterior, nuevo })

describe("textos de la Bitácora (B.1)", () => {
  it("resume el primer campo y cuenta los demás", () => {
    const telefono = cambio("Teléfono", "607 634 5210", "607 634 5299")
    expect(resumenCambio(evento("MODIFICAR"), [telefono])).toBe("Teléfono: 607 634 5210 → 607 634 5299")
    expect(resumenCambio(evento("MODIFICAR"), [telefono, cambio("Correo", "a", "b")])).toBe(
      "Teléfono: 607 634 5210 → 607 634 5299 · y 1 campo más",
    )
    expect(resumenCambio(evento("CREAR"), [cambio("Rol", null, "Docente")])).toBe("Rol: Docente")
    expect(resumenCambio(evento("ELIMINAR"), [cambio("Nombre", "Comercial", null)])).toBe("Registro eliminado (copia guardada)")
  })

  it("una suspensión no repite la persona", () => {
    const cambios = [cambio("Persona", null, "Pedro Gil"), cambio("Sedes", null, "Norte"), cambio("Motivo", null, "Ofensas.")]
    expect(resumenCambio(evento("SUSPENDER"), cambios)).toBe("Sedes: Norte · Motivo: Ofensas.")
  })

  it("sin campos usa la descripción", () => {
    expect(resumenCambio(evento("EXPORTAR", { descripcion: "Exportó a PDF 214 registros" }), [])).toBe("Exportó a PDF 214 registros")
  })

  it("titula el detalle", () => {
    expect(tituloDetalle(evento("MODIFICAR"))).toBe("Detalle del evento · Sede «Sede 2» · Modificar")
    expect(tituloDetalle(evento("SUSPENDER", { entidad: "Mensajería interna" }))).toBe("Detalle del evento · Mensajería interna · Suspender")
    expect(tituloDetalle(evento("MODIFICAR", { entidad: "Evaluación", reservado: true, descripcion: "Registrar valoración final" }))).toBe(
      "Detalle del evento · Evaluación · Registrar valoración final",
    )
    expect(tituloDetalle(evento("MODIFICAR", { entidad: "Observador", reservado: true }))).toBe("Detalle del evento · Observador · Modificar")
  })

  it("describe el evento en una línea", () => {
    expect(
      lineaEvento({
        fecha: new Date(2026, 8, 28, 16, 5),
        usuario: "Martha López",
        rol: "Administrador del establecimiento",
        donde: ["Sede 2"],
        accion: "MODIFICAR",
      }),
    ).toBe("28/09/2026 16:05 · Martha López (Administrador del establecimiento) · Sede 2 · Modificar")
    expect(fechaHora("no es fecha")).toBe("no es fecha")
    expect(enMinuscula("Es un cambio.")).toBe("es un cambio.")
  })
})

describe("autorReporte", () => {
  it("nombre y rol legible para el «por …» del PDF", () => {
    expect(autorReporte({ name: "Laura Méndez Ortiz", roles: ["CEVAL-SUPER_ADMINISTRADOR"] })).toBe(
      "Laura Méndez Ortiz (Superadministrador)",
    )
    expect(autorReporte({ name: "Ana", roles: ["CEVAL-JEFE_DE_AREA"] })).toBe("Ana (Jefe de area)")
    expect(autorReporte({ name: "Ana", roles: [] })).toBe("Ana")
    expect(autorReporte(null)).toBeUndefined()
  })
})
