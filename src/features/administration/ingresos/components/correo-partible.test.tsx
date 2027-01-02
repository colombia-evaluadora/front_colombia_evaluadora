import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { CorreoPartible } from "@/features/administration/ingresos/components/correo-partible"

describe("CorreoPartible", () => {
  it("puede partirse en los puntos del usuario y en la arroba, sin cambiar el correo", () => {
    expect(renderToStaticMarkup(<CorreoPartible valor="ana.maria.perez@ejemplo.edu.co" />)).toBe(
      "<span>ana<wbr/>.maria<wbr/>.perez<wbr/>@ejemplo.edu.co</span>",
    )
  })

  it("sin correo muestra una raya", () => {
    expect(renderToStaticMarkup(<CorreoPartible valor={null} />)).toBe("<span>—</span>")
  })
})
