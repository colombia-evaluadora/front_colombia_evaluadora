import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/config/env", () => ({ env: { ENABLE_API_MOCKING: false, API_URL: "/api" } }))
vi.mock("@/lib/api-client", () => ({ api: { query: vi.fn(), post: vi.fn(), get: vi.fn() } }))
vi.mock("@/lib/report-client", () => ({ downloadReport: vi.fn() }))

import { exportarBitacora, exportarResumen } from "@/features/bitacora/api/mutations/exportar-bitacora"
import { fetchEstado } from "@/features/bitacora/api/query/use-bitacora-estado-query"
import { filtrosVacios } from "@/features/bitacora/lib/filtros-por-defecto"
import { api } from "@/lib/api-client"
import { downloadReport } from "@/lib/report-client"

beforeEach(() => vi.clearAllMocks())

describe("estado de los eventos", () => {
  it("trae los datos del acceso y el evento original", async () => {
    const original = { fecha: "2026-09-28T16:05:00-05:00", usuario: "Martha", rol: null, sede: "Sede 2", accion: "MODIFICAR" }
    vi.mocked(api.query).mockResolvedValue({
      rows: [
        {
          pk_tbitacora: "1-1",
          cambios: null,
          vista: null,
          restauracion: null,
          acceso: { documento: "CC 1", tipo_cuenta: "Acudiente", evento: "Cuenta bloqueada", ip: "1.1.1.1", navegador: null },
          evento_original: original,
        },
      ],
    })
    const [estado] = await fetchEstado(["1-1"], "")
    expect(estado).toMatchObject({
      cambios: [],
      puede: false,
      registro: null,
      eventoOriginal: original,
      acceso: { tipoCuenta: "Acudiente", evento: "Cuenta bloqueada" },
    })
  })
})

describe("validaciones previas de Recuperar", () => {
  it("separa dependencias y reglas vigentes", async () => {
    vi.mocked(api.query).mockResolvedValue({
      rows: [
        {
          pk_tbitacora: "2-1",
          cambios: [],
          vista: null,
          restauracion: {
            puede: "S",
            motivo_bloqueo: null,
            validaciones: {
              dependencias: { ok: "S", mensaje: "Sus dependencias siguen existiendo (la Sede IE Central)." },
              reglas: { ok: "N", motivo: "El valor Comercial de la lista Especialidad está inactivo." },
            },
          },
        },
      ],
    })
    const [estado] = await fetchEstado(["2-1"], "")
    expect(estado!.validaciones).toEqual({
      dependencias: { ok: true, mensaje: "Sus dependencias siguen existiendo (la Sede IE Central)." },
      reglas: { ok: false, motivo: "El valor Comercial de la lista Especialidad está inactivo." },
    })
  })
})

describe("exportar", () => {
  it("pide las columnas del reporte con los filtros escritos y deja constancia", async () => {
    vi.mocked(downloadReport).mockResolvedValue({ status: "ok", message: "", filas: 214 })
    vi.mocked(api.post).mockResolvedValue(undefined)
    const filters = { ...filtrosVacios(), modulo: "COMUNICACIONES" as const }
    await exportarBitacora("pdf", { filters, sorting: [] }, "Desde 01/09/2026")
    const [clave, pedido] = vi.mocked(downloadReport).mock.calls[0]!
    expect(clave).toBe("bitacora")
    // El módulo va en el título del PDF («Bitácora · Comunicaciones»), no en la línea de filtros.
    expect(pedido.filtersLabel).toBe("Desde 01/09/2026")
    expect(pedido.filters).toMatchObject({ MODULO: "COMUNICACIONES" })
    expect(pedido.columns).toEqual(["fecha_texto", "usuario_rol_texto", "entidad_registro_texto", "accion_nombre", "cambio"])
    expect(api.post).toHaveBeenCalledWith(
      "/audit-cval/bitacora/exportaciones",
      expect.objectContaining({ MODULO: "COMUNICACIONES", FORMATO: "PDF", FILAS: "214" }),
    )
  })

  it("el resumen no lleva módulo", async () => {
    vi.mocked(downloadReport).mockResolvedValue({ status: "error", message: "" })
    await exportarResumen("excel", filtrosVacios(), "x")
    const [clave, pedido] = vi.mocked(downloadReport).mock.calls[0]!
    expect(clave).toBe("bitacora-resumen")
    expect(pedido.filters).not.toHaveProperty("MODULO")
    expect(api.post).not.toHaveBeenCalled()
  })
})
