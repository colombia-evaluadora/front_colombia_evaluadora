import { describe, expect, it } from "vitest"

import { makeNotificarFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { NotificacionRegistrada } from "@/features/evaluacion-desempeno/api/types"
import { ayudaAsistio } from "@/features/evaluacion-desempeno/lib/notificacion"

const citacion = (p: Partial<NotificacionRegistrada> = {}) =>
  ({ id: 1, tipo: "PERSONAL", fechaHora: "2026-12-29T10:00", lugar: "Rectoría", asistio: null, ...p }) as NotificacionRegistrada

describe("ayuda de «Asistió»", () => {
  it("sin citación registrada pide notificar primero, también si hay un edicto", () => {
    expect(ayudaAsistio({ registrada: null, puedeRegistrarAsistencia: false }, false)).toBe("Primero registre la citación con «Notificar».")
    expect(ayudaAsistio({ registrada: citacion({ tipo: "EDICTO" }), puedeRegistrarAsistencia: false }, false)).toBe("Primero registre la citación con «Notificar».")
  })

  it("con la citación registrada dice desde cuándo se habilita", () => {
    expect(ayudaAsistio({ registrada: citacion(), puedeRegistrarAsistencia: false }, true)).toBe("Disponible desde el 29/12/2026 · 10:00.")
    expect(ayudaAsistio({ registrada: citacion(), puedeRegistrarAsistencia: true }, true)).toBe("Indique si asistió a la citación.")
    expect(ayudaAsistio({ registrada: citacion(), puedeRegistrarAsistencia: true }, false)).toBe("Cambió la citación: regístrela con «Notificar».")
    expect(ayudaAsistio({ registrada: citacion({ asistio: false }), puedeRegistrarAsistencia: false }, true)).toBe("Ya se registró que no asistió.")
  })
})

describe("fecha de la citación", () => {
  const esquema = makeNotificarFormSchema(() => "2026-12-28T15:00")
  const mensajes = (fechaHora: string) =>
    esquema.safeParse({ tipo: "PERSONAL", fechaHora, lugar: "Rectoría", fijacion: "" }).error?.issues.map((i) => i.message) ?? []

  it("rechaza la pasada y la de fin de semana; acepta la futura en día hábil", () => {
    expect(mensajes("2026-12-03T12:00")).toEqual(["La citación debe ser posterior a la fecha y hora actuales."])
    expect(mensajes("2026-12-28T15:00")).toEqual(["La citación debe ser posterior a la fecha y hora actuales."])
    expect(mensajes("2027-01-02T10:00")).toEqual(["La citación debe ser en día hábil."])
    expect(mensajes("2026-12-28T15:01")).toEqual([])
  })
})
