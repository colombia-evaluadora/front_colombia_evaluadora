import { expect, test, type Page } from "@playwright/test"

// Evaluación del Desempeño (módulo D) contra el dev server con MSW (`playwright.config.ts`). Recorre lo principal de
// cada vista con la función de «Ver como» que le toca: la función se elige en `localStorage["desempeno-mock-funcion"]`
// antes de entrar y el mock responde según ella (lo que cada persona ve lo decide el back). Hoy, para los datos de
// prueba, es 04/12/2026. Cada prueba recarga la app, así que el mock en memoria arranca limpio.

test.describe.configure({ timeout: 180_000 })

async function entrar(page: Page, funcion: string, ruta: string) {
  // Solo en la primera carga: después la prueba puede cambiar la función y recargar.
  await page.addInitScript((f) => {
    if (sessionStorage.getItem("e2e-funcion-fijada")) return
    localStorage.setItem("desempeno-mock-funcion", f)
    sessionStorage.setItem("e2e-funcion-fijada", "1")
  }, funcion)
  await page.goto(`/login?redirectTo=${encodeURIComponent(ruta)}`)
  await page.getByLabel("Correo o número de documento").fill("admin@example.com")
  await page.getByLabel("Contraseña", { exact: true }).fill("password")
  await page.getByRole("button", { name: "Ingresar" }).click()
  await page.waitForURL((url) => url.pathname.startsWith("/app/"), { timeout: 90_000 })
  if (!page.url().includes(ruta.split("?")[0])) await page.goto(ruta)
}

/** Botón de una acción de fila (`AccionesFila`): aparece al pasar el mouse por la fila. */
async function accionDeFila(page: Page, fila: RegExp | string, accion: string) {
  const row = page.getByRole("row", { name: fila }).first()
  await row.hover()
  await row.getByRole("button", { name: accion }).click()
}

test("Configuración: el Administrador territorial guarda los parámetros", async ({ page }) => {
  await entrar(page, "ATE", "/app/evaluacion-desempeno/configuracion?pestana=parametros")
  const grupo = page.getByLabel(/Grupo mínimo para mostrar resultados/)
  await expect(grupo).toHaveValue("5", { timeout: 60_000 })
  const guardar = page.getByRole("button", { name: "Guardar", exact: true })
  await expect(guardar).toBeDisabled()
  await grupo.fill("6")
  await guardar.click()
  await expect(page.getByText("Parámetros guardados.")).toBeVisible()
})

test("Ciclos: el Administrador del establecimiento abre el detalle del ciclo 2026 y ve los participantes", async ({ page }) => {
  await entrar(page, "ADM", "/app/evaluacion-desempeno/ciclos")
  await accionDeFila(page, /2026/, "Ver detalle")
  await expect(page).toHaveURL(/\/ciclos\/detalle\/1/)
  await page.getByRole("tab", { name: "Participantes" }).click()
  await expect(page.getByText("Juan Ramírez").first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText("Pedro Gómez").first()).toBeVisible()
})

test("Evaluaciones: el evaluador abre la ficha de Juan Ramírez y propone un compromiso", async ({ page }) => {
  await entrar(page, "ADM", "/app/evaluacion-desempeno/evaluaciones")
  await accionDeFila(page, /Juan Ramírez/, "Abrir ficha")
  await expect(page).toHaveURL(/\/evaluaciones\/detalle\/501/)
  await page.getByRole("tab", { name: "Compromisos" }).click()
  await page.getByRole("button", { name: "Proponer compromiso" }).click()
  const dialogo = page.getByRole("dialog", { name: "Proponer compromiso" })
  await dialogo.getByRole("combobox", { name: /Competencia/ }).click()
  await page.getByRole("option", { name: "Liderazgo" }).click()
  await dialogo.getByLabel(/^Compromiso/).fill("Liderar la jornada de planeación del área en el segundo semestre.")
  await dialogo.getByLabel(/Evidencia esperada/).fill("Acta de la jornada")
  await dialogo.getByRole("button", { name: "Proponer" }).click()
  await expect(page.getByText(/Compromiso propuesto/)).toBeVisible()
  await expect(page.getByText("Liderar la jornada de planeación del área en el segundo semestre.")).toBeVisible()
})

test("Mi evaluación: el evaluado con la evaluación notificada presenta un recurso de reposición", async ({ page }) => {
  await entrar(page, "EVALUADO_NOTIFICADO", "/app/evaluacion-desempeno/mi-evaluacion")
  await page.getByRole("button", { name: "Presentar recurso" }).first().click()
  const dialogo = page.getByRole("dialog", { name: "Presentar recurso" })
  await dialogo.getByRole("combobox", { name: /Tipo de recurso/ }).click()
  await page.getByRole("option", { name: "Reposición" }).click()
  await dialogo.getByLabel(/^Motivos/).fill("La valoración de Comunicación no tuvo en cuenta las actas de las reuniones con familias.")
  await dialogo.getByRole("button", { name: "Presentar recurso" }).click()
  await expect(page.getByText(/Recurso presentado: la evaluación quedó En recurso/)).toBeVisible()
})

test("Recursos: el evaluador resuelve la reposición de Luisa Duarte con «Confirma la evaluación»", async ({ page }) => {
  await entrar(page, "ADM", "/app/evaluacion-desempeno/recursos-solicitudes")
  await accionDeFila(page, /Luisa Duarte/, "Resolver recurso")
  const dialogo = page.getByRole("dialog", { name: /Resolver el recurso de Luisa Duarte/ })
  const resolver = dialogo.getByRole("button", { name: "Resolver recurso" })
  await expect(resolver).toBeDisabled()
  await dialogo.getByText("Confirma la evaluación").click()
  await dialogo.getByLabel(/Motivación de la decisión/).fill("Los soportes no desvirtúan las evidencias de la carpeta: se confirma la valoración.")
  await resolver.click()
  await expect(page.getByText(/Recurso resuelto: se confirmó la evaluación de Luisa Duarte/)).toBeVisible()
})

test("Consolidado: el avance no lleva nombres y los resultados agregados reservan celdas", async ({ page }) => {
  await entrar(page, "ATE", "/app/evaluacion-desempeno/consolidado")
  await expect(page.getByRole("row", { name: /IE Central/ }).first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText("Juan Ramírez")).toHaveCount(0)
  await page.getByRole("tab", { name: "Resultados agregados" }).click()
  await expect(page.getByRole("columnheader", { name: "Evaluaciones en firme" })).toBeVisible()
  const reservado = page.getByRole("button", { name: "Qué es Reservado" }).first()
  await expect(reservado).toBeVisible()
  await reservado.hover()
  await expect(page.getByText(/Reservado: la celda tiene menos de 5 evaluaciones en firme/)).toBeVisible()
})

test("Consolidado: el Administrador del establecimiento solo ve el suyo y el evaluado no lo consulta", async ({ page }) => {
  await entrar(page, "ADM", "/app/evaluacion-desempeno/consolidado")
  await expect(page.getByRole("row", { name: /IE Central/ }).first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole("row", { name: /IE Los Pinos/ })).toHaveCount(0)
  await page.evaluate(() => localStorage.setItem("desempeno-mock-funcion", "EVALUADO"))
  await page.reload()
  await expect(page.getByText("El consolidado lo consultan el Administrador del establecimiento y los roles territoriales.")).toBeVisible({
    timeout: 60_000,
  })
})
