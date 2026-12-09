import { afterEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"

import { completarAmpliarBitacora, completarBitacora } from "@/features/inicio/api/bitacora"
import type { TarjetaRow } from "@/features/inicio/api/rows"

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn() } }))

const base = (codigo: string, patron: TarjetaRow["patron"]): TarjetaRow => ({
  codigo,
  titulo: codigo,
  patron,
  ficha: null,
  ver: null,
  ampliar: true,
  engranaje: null,
  linea_grupo: null,
  estado: "CON_DATOS",
  estado_mensaje: null,
  estado_accion: null,
  aviso_periodo: null,
  aviso_escalas: false,
  marca: null,
  cifras: [{ valor: null, unidad: "CANTIDAD", texto: null, estilo: "GRANDE", mensaje: "descargas y exportaciones de la instalación" }],
  variacion: null,
  nivel: null,
  grafica: null,
  lista: null,
})

describe("completarBitacora", () => {
  afterEach(() => vi.mocked(api.get).mockReset())

  it("arma la cifra y las barras de Descargas desde audit-cval", async () => {
    vi.mocked(api.get).mockResolvedValue({ rows: [{ modulo: "COBERTURA", eventos: 142 }, { modulo: "GESTION_ACADEMICA", eventos: 96 }] })
    const [t] = await completarBitacora([base("AS_DESCARGAS_INSTALACION", "CIFRA_BARRAS")], null)
    expect(api.get).toHaveBeenCalledWith("/audit-cval/inicio/bitacora/exportaciones")
    expect(t.cifras[0].valor).toBe(238)
    expect(t.grafica?.categorias).toEqual(["Cobertura", "Gestion academica"])
    expect(t.grafica?.valores).toEqual([[142], [96]])
  })

  it("no toca las tarjetas que ya traen gráfica ni las que no son de la Bitácora", async () => {
    const otra = base("AS_FUNCIONARIOS_POR_ROL", "CIFRA_BARRAS")
    const [t] = await completarBitacora([otra], null)
    expect(t).toBe(otra)
    expect(api.get).not.toHaveBeenCalled()
  })

  it("si ClickHouse falla, la tarjeta queda sin datos y el Inicio sigue", async () => {
    vi.mocked(api.get).mockRejectedValue(new Error("403"))
    const [t] = await completarBitacora([base("AS_RESTAURACIONES", "CIFRA_TENDENCIA")], null)
    expect(t.estado).toBe("SIN_DATOS_PERIODO")
  })

  it("Ampliar arma la tabla con total a partir de las barras", async () => {
    vi.mocked(api.get).mockResolvedValue({ rows: [{ modulo: "COBERTURA", eventos: 2 }, { modulo: "ESTABLECIMIENTO", eventos: 5 }] })
    const r = await completarAmpliarBitacora(
      { tarjeta: base("AS_DESCARGAS_INSTALACION", "CIFRA_BARRAS"), tabla: { columnas: [], filas: [], total: null } },
      null,
      "VALOR",
      false,
    )
    expect(r.tabla.filas.map((f) => f.nombre)).toEqual(["Establecimiento", "Cobertura"])
    expect(r.tabla.total).toEqual({ nombre: "Total", s0: 7 })
  })
})
