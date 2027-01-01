import { expect, it } from "vitest"

import { valorDeOp } from "@/features/offline/components/conflict-dialog"
import "@/features/planeador/api/mutations/use-calificar-celda"
import { getQueueBanner } from "@/lib/offline/banner-message"
import { getOutboxHandler } from "@/lib/offline/outbox/registry"
import type { OutboxOp } from "@/lib/offline/outbox/types"

const payload = {
  pkTactividadEstudiante: 7,
  actividadId: 602,
  CALIFICACION: '{"porcentaje":60}',
  FECHA: "2027-05-18",
  input: { pkTactividadEstudiante: 7, fecha: "2027-05-18", tipo: "OTRO_PORCENTAJE", porcentaje: 60, etiqueta: "Ana Ruiz · Taller 2" },
}

it("una nota en conflicto se lee sin datos técnicos", () => {
  expect(valorDeOp({ kind: "planilla.calificar", payload } as unknown as OutboxOp)).toBe("Nota 60")
  expect(getOutboxHandler("planilla.calificar")?.describe(payload as never).detalle).toContain("Ana Ruiz · Taller 2")
})

it("el aviso de conflictos concuerda en singular", () => {
  const cola = { needsLogin: false, total: 1, rejected: 0, blocked: 0, conflict: 1, syncing: false, batchTotal: 0, batchDone: 0 }
  expect(getQueueBanner(cola as Parameters<typeof getQueueBanner>[0]).high?.text).toMatch(/^1 cambio choca /)
})
