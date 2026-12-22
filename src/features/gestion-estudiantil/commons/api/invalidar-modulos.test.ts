import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"

import { invalidarModulos } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"
import { convivenciaKeys } from "@/features/gestion-estudiantil/convivencia/api/query-keys"
import { historiaKeys } from "@/features/gestion-estudiantil/inclusion/historia/api/use-historia-query"
import { orientacionKeys } from "@/features/gestion-estudiantil/inclusion/orientacion/api/query-keys"
import { reconocimientosKeys } from "@/features/gestion-estudiantil/reconocimientos/api/query-keys"

const invalidadas = (modulo: Parameters<typeof invalidarModulos>[1], ...claves: (readonly unknown[])[]) => {
  const qc = new QueryClient()
  for (const k of claves) qc.setQueryData(k, [])
  invalidarModulos(qc, modulo)
  return claves.map((k) => qc.getQueryState(k)?.isInvalidated)
}

describe("invalidarModulos", () => {
  it("un reporte de consumo refresca «Mis reportes y remisiones» del Observador, no lo ajeno", () => {
    expect(invalidadas("prevencion", orientacionKeys.lista("mis-remisiones", {}), reconocimientosKeys.lista({}))).toEqual([true, false])
  })

  it("una anotación refresca Convivencia, donde puede abrir un caso", () => {
    expect(invalidadas("observador", convivenciaKeys.lista({}))).toEqual([true])
  })

  it("la clave de Historia escolar coincide con la de su módulo", () => {
    expect(invalidadas("piar", historiaKeys.lista({}))).toEqual([true])
  })
})
