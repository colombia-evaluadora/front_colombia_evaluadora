import { delay, http, HttpResponse } from "msw"

// U.5.ACE.1. Por defecto no hay política pendiente (no estorba el login de prueba). Para forzarla,
// en la consola del navegador: localStorage.setItem("politica-datos-mock", "primer-ingreso" | "nueva-version")
// y recargar; se limpia con localStorage.removeItem("politica-datos-mock") o al aceptar.

const CLAVE = "politica-datos-mock"

function pendienteMock() {
  const modo = typeof localStorage === "undefined" ? null : localStorage.getItem(CLAVE)
  if (modo !== "primer-ingreso" && modo !== "nueva-version") {
    return { pendiente: false, primerIngreso: false, version: null, vigenteDesde: null, resumen: null }
  }
  return {
    pendiente: true,
    primerIngreso: modo === "primer-ingreso",
    version: 3,
    vigenteDesde: "2026-12-01",
    resumen:
      modo === "nueva-version"
        ? "Se precisa por cuánto tiempo conservamos los datos de los estudiantes retirados y cómo pedir su supresión."
        : null,
  }
}

export const politicaDatosHandlers = [
  http.get("*/api/eval-col/politica-datos/pendiente", async () => {
    await delay(150)
    return HttpResponse.json({ rows: [{ resultado: pendienteMock() }] })
  }),
  http.post("*/api/eval-col/politica-datos/aceptacion", async () => {
    await delay(250)
    localStorage.removeItem(CLAVE)
    return HttpResponse.json({ rows: [{ resultado: { aceptada: true } }] })
  }),
]
