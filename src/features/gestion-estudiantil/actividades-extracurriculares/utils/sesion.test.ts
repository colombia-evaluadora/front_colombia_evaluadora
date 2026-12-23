import { describe, expect, it } from "vitest"

import { horasPropias, participantesDeSesion } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/sesion"

const participante = (id: number, estado_valor: string) => ({
  id,
  estudiante_nombre: `Estudiante ${id}`,
  grado_grupo: "6°A",
  estado_valor,
})
const asistente = (participante: number, horas = 2) => ({
  participante,
  fk_tmatricula: participante,
  estudiante: `Estudiante ${participante}`,
  estudiante_documento: null,
  horas,
})

describe("participantesDeSesion", () => {
  it("al registrar ofrece a los inscritos, también cuando la actividad terminó, y no a los retirados", () => {
    const lista = participantesDeSesion([participante(1, "INSCRITO"), participante(2, "FINALIZO"), participante(3, "RETIRADO")])
    expect(lista.map((p) => p.id)).toEqual([1, 2])
  })

  it("al corregir conserva a quien ya figuraba aunque se haya retirado", () => {
    const lista = participantesDeSesion([participante(1, "INSCRITO"), participante(3, "RETIRADO")], [asistente(3), asistente(9)])
    expect(lista).toEqual([
      expect.objectContaining({ id: 1, retirado: false }),
      expect.objectContaining({ id: 3, retirado: true }),
      expect.objectContaining({ id: 9, retirado: true }),
    ])
  })
})

describe("horasPropias", () => {
  it("solo guarda las horas que difieren de la duración", () => {
    expect(horasPropias({ duracion_horas: 3, asistentes: [asistente(1, 3), asistente(2, 1.5)] })).toEqual({ 2: "1,5" })
  })
})
