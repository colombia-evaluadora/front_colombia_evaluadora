// @vitest-environment jsdom
import { describe, expect, it } from "vitest"

import type { CampoDocumento } from "@/features/configuracion-reportes/api/types"
import {
  construirContenido,
  crearEtiqueta,
  insertarEnRango,
  quitarEtiquetaDelClic,
  serializar,
} from "@/features/configuracion-reportes/lib/editor-campos-dom"

const campos: CampoDocumento[] = [
  { etiqueta: "Estudiante", obligatorio: true },
  { etiqueta: "Grado", obligatorio: false },
]

const editor = (texto: string) => {
  const raiz = document.createElement("div")
  raiz.append(construirContenido(document, texto, campos))
  document.body.append(raiz)
  return raiz
}

describe("editor del texto con etiquetas", () => {
  it("las etiquetas conocidas se dibujan como elementos que no se editan por dentro", () => {
    const raiz = editor("Hola [Estudiante], grado [Grado] y [Otro].")
    const etiquetas = [...raiz.querySelectorAll("[data-campo]")]
    expect(etiquetas.map((e) => e.getAttribute("data-campo"))).toEqual(["Estudiante", "Grado"])
    expect(etiquetas.every((e) => (e as HTMLElement).contentEditable === "false")).toBe(true)
    // El nombre es el primer nodo; después va la «×» para quitarla.
    expect(etiquetas[0].firstChild?.textContent).toBe("Estudiante")
  })

  it("serializar devuelve el texto con [Campo]: lo que se carga es lo que se guarda", () => {
    const original = "Hola [Estudiante], grado [Grado] y [Otro].\nSegunda línea."
    expect(serializar(editor(original))).toBe(original)
    expect(serializar(editor(""))).toBe("")
  })

  it("ignora el <br> del navegador y convierte los espacios duros", () => {
    const raiz = editor("a b")
    raiz.append(document.createElement("br"))
    expect(serializar(raiz)).toBe("a b")
  })

  it("insertar una etiqueta en el rango la deja entre el texto y reaparece en el texto serializado", () => {
    const raiz = editor("Hola , bienvenido")
    // El primer nodo es el texto vacío que deja el cursor donde caer; el segundo, el texto.
    const rango = document.createRange()
    rango.setStart(raiz.childNodes[1], 5)
    rango.collapse(true)
    insertarEnRango(raiz, construirContenido(document, "[Estudiante]", campos), rango)
    expect(serializar(raiz)).toBe("Hola [Estudiante], bienvenido")
  })

  it("sin rango inserta al final", () => {
    const raiz = editor("Grado: ")
    insertarEnRango(raiz, crearEtiqueta(document, "Grado"), null)
    expect(serializar(raiz)).toBe("Grado: [Grado]")
  })

  it("la «×» de una etiqueta la quita con un clic; el texto alrededor queda igual", () => {
    const raiz = editor("Hola [Estudiante], de [Grado].")
    const quitar = raiz.querySelector('[data-campo="Estudiante"] button')
    expect(quitar?.getAttribute("aria-label")).toBe("Quitar Estudiante")
    expect(quitarEtiquetaDelClic(raiz, quitar)).toBe(true)
    expect(serializar(raiz)).toBe("Hola , de [Grado].")
  })

  it("en solo lectura o fuera de una «×» el clic no quita nada", () => {
    const raiz = editor("Hola [Estudiante]")
    expect(quitarEtiquetaDelClic(raiz, raiz.querySelector("[data-campo]"))).toBe(false)
    raiz.setAttribute("aria-readonly", "true")
    expect(quitarEtiquetaDelClic(raiz, raiz.querySelector("[data-campo] button"))).toBe(false)
    expect(serializar(raiz)).toBe("Hola [Estudiante]")
  })
})
