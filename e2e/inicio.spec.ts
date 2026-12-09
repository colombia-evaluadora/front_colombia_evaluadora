import { expect, test, type Page } from "@playwright/test"

/**
 * Inicio (Administración del Sistema, Sección 4.5; Guía, Sección 23) contra MSW: aterrizaje, Personalizar,
 * Ampliar, desglose y la configuración del Administrador territorial. El rol se elige con «Ver como» (solo mocks).
 */
async function entrar(page: Page, rol = "ADM") {
  await page.goto("/login")
  await page.evaluate((r) => localStorage.setItem("inicio-mock-rol", r), rol)
  await page.getByLabel("Correo o número de documento").fill("admin@example.com")
  await page.getByLabel("Contraseña", { exact: true }).fill("password")
  const ingresar = page.getByRole("button", { name: "Ingresar" })
  await expect(ingresar).toBeEnabled({ timeout: 30_000 })
  await ingresar.click()
  await page.waitForURL((url) => url.pathname === "/app/inicio")
  await expect(page.getByRole("heading", { name: "Indicadores y gráficas" })).toBeVisible({ timeout: 60_000 })
}

test("/app aterriza en el Inicio, con las dos zonas y los avisos", async ({ page }) => {
  await entrar(page)
  await expect(page.getByRole("heading", { name: "Requiere su atención" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Avisos", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Riesgo de extraedad intervenido antes de materializarse" })).toBeVisible()
})

test("Personalizar: quitar una tarjeta la saca del Inicio y Guardar arranca deshabilitado", async ({ page }) => {
  await entrar(page)
  await page.getByRole("button", { name: /Personalizar/ }).click()
  const panel = page.getByRole("dialog")
  await expect(panel.getByRole("button", { name: "Guardar" })).toBeDisabled()
  await panel.locator("li", { hasText: "Mapeo de población con BAP" }).getByRole("button", { name: "Quitar" }).click()
  await expect(panel.getByRole("button", { name: "Cancelar" })).toBeVisible()
  await panel.getByRole("button", { name: "Guardar" }).click()
  await expect(panel).toBeHidden()
  await expect(page.getByRole("heading", { name: "Mapeo de población con BAP" })).toHaveCount(0)
})

test("Ampliar abre la tabla con la fila Total y Ordenar por", async ({ page }) => {
  await entrar(page)
  await page.getByRole("button", { name: /^Ampliar Matrícula por sede y jornada/ }).click()
  const panel = page.getByRole("dialog")
  await expect(panel.getByRole("group", { name: "Ordenar por" })).toBeVisible()
  await expect(panel.locator("tfoot")).toContainText("Total")
})

test("Ver ↗ abre el desglose y la miga vuelve al Inicio", async ({ page }) => {
  await entrar(page)
  await page.getByLabel("Ver Desglose del indicador").first().click()
  await expect(page).toHaveURL(/\/app\/inicio\/desglose\//)
  await expect(page.getByRole("row", { name: /^Total/ })).toBeVisible()
  await page.getByRole("button", { name: "Inicio" }).first().click()
  await expect(page).toHaveURL(/\/app\/inicio$/)
})

test("Administrador territorial: Configurar indicador valida los niveles", async ({ page }) => {
  await entrar(page, "ATE")
  await expect(page.getByRole("heading", { name: "Configuración del inicio" })).toBeVisible()
  await page.getByRole("button", { name: "Configurar indicador" }).first().click()
  const modal = page.getByRole("dialog")
  await modal.getByLabel(/Nivel Medio desde/).fill("95")
  await modal.getByLabel(/Nivel Alto desde/).fill("90")
  await expect(modal.getByText("Nivel Medio desde debe ser menor que Nivel Alto desde")).toBeVisible()
})

test("Supervisor territorial: el engranaje solo consulta", async ({ page }) => {
  await entrar(page, "STE")
  await page.getByRole("button", { name: "Ver configuración" }).first().click()
  const modal = page.getByRole("dialog")
  await expect(modal.getByRole("heading", { name: /^Ver configuración/ })).toBeVisible()
  await expect(modal.getByRole("button", { name: "Guardar" })).toHaveCount(0)
})

test("Desglose del cupo contratado: el ojo de la fila abre los estudiantes y la miga vuelve al desglose", async ({ page }) => {
  await entrar(page, "ATE")
  await page.goto("/app/inicio/desglose/CO_CUPO_INGRESO?agrupar=OFERENTE")
  const fila = page.getByRole("row", { name: /Fundación Educativa del Caribe/ })
  await fila.hover()
  await fila.getByRole("button", { name: /Ver estudiantes/ }).click()
  await expect(page).toHaveURL(/\/desglose\/CO_CUPO_INGRESO\/estudiantes/)
  await expect(page.getByText("58 estudiantes", { exact: false })).toBeVisible()
  await expect(page.getByRole("columnheader", { name: "Estado de la reserva" })).toBeVisible()
  await page.getByRole("button", { name: "Desglose" }).first().click()
  await expect(page).toHaveURL(/\/desglose\/CO_CUPO_INGRESO\?.*agrupar=OFERENTE/)
})
