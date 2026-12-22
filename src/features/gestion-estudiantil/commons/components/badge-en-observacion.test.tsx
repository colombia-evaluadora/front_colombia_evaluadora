import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { Historial } from "@/features/gestion-estudiantil/prevencion/api/types"
import { ResumenHistorial } from "@/features/gestion-estudiantil/prevencion/components/historial/resumen-historial"
import { BadgeEnObservacion } from "./badge-en-observacion"

const historial = { planes: [], nivel_actual: null, fk_tprevencion_plan_abierto: null } as unknown as Historial

describe("BadgeEnObservacion (Regla 36)", () => {
  it("muestra la fecha de fin", () => {
    expect(renderToStaticMarkup(<BadgeEnObservacion hasta="2027-05-20" />)).toContain("En observación hasta 20/05/2027")
  })

  it("no pinta nada sin fecha (no está en observación o no ve lo sensible)", () => {
    expect(renderToStaticMarkup(<BadgeEnObservacion hasta={null} />)).toBe("")
    expect(renderToStaticMarkup(<BadgeEnObservacion hasta={undefined} />)).toBe("")
  })
})

describe("ResumenHistorial", () => {
  it("marca la matrícula en observación solo cuando llega la fecha", () => {
    expect(renderToStaticMarkup(<ResumenHistorial historial={{ ...historial, en_observacion_hasta: "2027-05-20" }} />)).toContain(
      "En observación hasta 20/05/2027",
    )
    expect(renderToStaticMarkup(<ResumenHistorial historial={historial} />)).not.toContain("Matrícula")
  })
})
