import { delay, http, HttpResponse } from "msw"

import { ayudaActualizadaMock, manualesAyudaMock } from "@/mocks/db/ayuda"

export const ayudaHandlers = [
  http.get("*/api/eval-col/ayuda/manuales", async () => {
    await delay(150)
    return HttpResponse.json({
      rows: [{ resultado: { manuales: manualesAyudaMock, actualizada: ayudaActualizadaMock } }],
    })
  }),
]
