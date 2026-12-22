import { describe, expect, it } from "vitest"

import type { OpcionSancion } from "@/features/gestion-estudiantil/convivencia/api/procesos-etapas-types"
import { sancionesBody, validarSanciones } from "@/features/gestion-estudiantil/convivencia/utils/proceso-etapas"

const opcion = (id: number, tiene_duracion: boolean): OpcionSancion => ({
  id,
  nombre: `Sanción ${id}`,
  descripcion: null,
  tiene_duracion,
  efecto: { codigo: "NINGUNO", nombre: "Ninguno" },
})
const catalogo = [opcion(1, true), opcion(2, false)]
const limites = { inicio_minimo: "2026-03-10", fin_maximo: "2026-11-30", dias_recursos: 5 }
const fila = (sancion: string, inicio = "", fin = "") => ({ key: "a", sancion, inicio, fin, detalle: "" })

describe("fechas de una sanción en la decisión", () => {
  it("son obligatorias si la sanción tiene duración", () => {
    expect(Object.keys(validarSanciones([fila("1")], catalogo, limites, true))).toEqual(["sancion:a:inicio", "sancion:a:fin"])
    expect(validarSanciones([fila("1", "2026-03-11", "2026-03-13")], catalogo, limites, true)).toEqual({})
  })
  it("no se piden ni viajan si no la tiene", () => {
    expect(validarSanciones([fila("2")], catalogo, limites, true)).toEqual({})
    expect(sancionesBody([fila("2", "2026-03-11", "2026-03-13")], catalogo)[0]).toMatchObject({ fecha_inicio: null, fecha_fin: null })
    expect(sancionesBody([fila("1", "2026-03-11", "2026-03-13")], catalogo)[0]).toMatchObject({
      fecha_inicio: "2026-03-11",
      fecha_fin: "2026-03-13",
    })
  })
})
