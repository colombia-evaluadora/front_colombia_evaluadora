import { describe, expect, it } from "vitest"

import { noteServerMessage, resolveSuccessMessage, takeServerMessage, usaTextoDeLaPantalla } from "@/lib/server-message"

describe("server-message (header X-Mensaje)", () => {
  it("usa el mensaje del servidor una sola vez y cae al texto local", () => {
    noteServerMessage(encodeURIComponent("Creación de la sede Norte"))
    expect(resolveSuccessMessage("Sede creada.", "success")).toBe("Creación de la sede Norte")
    expect(resolveSuccessMessage("Sede creada.", "success")).toBe("Sede creada.")
  })

  it("no reemplaza errores ni avisos", () => {
    noteServerMessage("Etiqueta")
    expect(resolveSuccessMessage("Falló", "error")).toBe("Falló")
    takeServerMessage()
  })

  it("en Gestión Estudiantil gana el texto de la pantalla", () => {
    expect(usaTextoDeLaPantalla("/eval-col/gestion-estudiantil/prevencion/gestion-alertas/7/contactos")).toBe(true)
    expect(usaTextoDeLaPantalla("/files/eval-col/gestion-estudiantil/actividades/soporte")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/evaluacion-desempeno/ciclos-rectores/7/evaluadores")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/matricula/7/soportes/3/quitar")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/matricula/7/asignaturas")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/matricula/lote/retirar")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/matricula/lote/cambiar-grupo")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/actualizacion-datos/configuracion")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/informes-reportes/c600/generar")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/matricula-complementaria/postulaciones")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/cobertura-academica/matricula/7/solicitud-retiro/retirar")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/sedes")).toBe(false)
    expect(usaTextoDeLaPantalla(undefined)).toBe(false)
  })

  it("en Referentes curriculares y su Gestor de contenido gana el texto de la pantalla", () => {
    expect(usaTextoDeLaPantalla("/eval-col/referentes-curriculares")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/referentes-curriculares/7")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/referentes-curriculares/7/enunciados")).toBe(true)
    expect(usaTextoDeLaPantalla("/eval-col/referentes-curriculares/enunciados/3/eliminar")).toBe(true)
  })

  it("con varios mensajes distintos (borrado múltiple) usa el texto local", () => {
    noteServerMessage("Eliminación del área A")
    noteServerMessage("Eliminación del área B")
    expect(resolveSuccessMessage("2 áreas eliminadas.", undefined)).toBe("2 áreas eliminadas.")
  })
})
