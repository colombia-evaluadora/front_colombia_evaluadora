import { expect, test, type Page } from "@playwright/test"

// Portal del acudiente › Prematrícula (W.5) con MSW: confirmar la reserva de Reservar cupos, cancelarla, el
// traslado Pendiente con el hermano verificado y la No renovación del cupo. Las capturas quedan en test-results.
test.setTimeout(300_000)
const PREMATRICULA = "/app/portal/prematricula"

// El primer ingreso tras arrancar MSW a veces rebota al login: se espera al service worker y se reintenta.
async function login(page: Page) {
  await page.goto(`/login?redirectTo=${encodeURIComponent(PREMATRICULA)}`)
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 60_000 })
  for (let intento = 0; intento < 2; intento++) {
    if (!new URL(page.url()).pathname.startsWith("/login")) break
    await page.getByLabel("Correo o número de documento").fill("acudiente@example.com")
    await page.getByLabel("Contraseña", { exact: true }).fill("password")
    const compartido = page.getByRole("checkbox", { name: "Este es un equipo compartido" })
    if ((await compartido.count()) && (await compartido.isChecked()) && (await compartido.isEnabled())) {
      await compartido.click()
    }
    await page.getByRole("button", { name: "Ingresar" }).click()
    await page.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 30_000 })
    await page.waitForTimeout(1_500)
  }
  if (!page.url().includes(PREMATRICULA)) await page.goto(PREMATRICULA)
  await page.getByText("¿Qué hará el próximo año?").waitFor({ timeout: 150_000 })
}

test("confirmar, cancelar y pedir traslado desde el portal", async ({ page }, info) => {
  await login(page)
  const foto = async (nombre: string) =>
    page.screenshot({ path: info.outputPath(`${nombre}.png`), fullPage: true })

  // W.5.PRE.1a: la reserva de Reservar cupos abre con Continúa marcado.
  await expect(page.getByRole("radio", { name: "Continúa" })).toBeChecked()
  await expect(page.getByText("Por confirmar")).toBeVisible()
  await foto("01-continua")
  await page.getByRole("button", { name: "Confirmar" }).click()

  // W.5.PRE.2: confirmada, con Cambiar y Cancelar.
  await expect(page.getByText(/Prematrícula confirmada el/)).toBeVisible()
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible()
  await foto("02-confirmada")

  // W.5.PRE.2a: cancelar libera el cupo y vuelve al formulario.
  await page.getByRole("button", { name: "Cancelar prematrícula" }).click()
  await expect(page.getByText(/Se liberará el cupo/)).toBeVisible()
  await foto("03-confirmar-cancelacion")
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancelar prematrícula" }).click()
  await expect(page.getByText(/Canceló la prematrícula el/)).toBeVisible()

  // W.5.RET.1: Se retira pide el motivo, sin Traslado a otro establecimiento.
  await page.getByRole("radio", { name: "Se retira" }).click()
  await expect(page.getByText("¿Se va a otro colegio? Elija Solicita traslado.")).toBeVisible()
  await foto("04-se-retira")

  // Otro estudiante: No renovación del cupo (W.5.EXC.1) y traslado con hermano (W.5.EXC.2, W.5.TRA.1).
  await page.getByRole("combobox", { name: "Estudiante" }).click()
  await page.getByRole("option", { name: /Luis Felipe/ }).click()
  await expect(page.getByText(/no tiene renovación del cupo/)).toBeVisible()
  await expect(page.getByRole("radio", { name: "Continúa" })).toBeDisabled()
  await foto("05-no-renovacion")

  await page.getByRole("radio", { name: "Solicita traslado" }).click()
  await page.getByRole("combobox", { name: /Establecimiento de destino/ }).click()
  await page.getByRole("option", { name: "IE Norte" }).click()
  await page.getByRole("combobox", { name: /Motivo del traslado/ }).click()
  await page.getByRole("option", { name: "Cambio de domicilio" }).click()
  await page.getByRole("switch", { name: /Tiene hermano/ }).click()
  await page.getByLabel(/Documento del hermano/).fill("1098000111")
  await expect(page.getByText(/no corresponde a un estudiante con matrícula vigente en IE Norte/)).toBeVisible({
    timeout: 10_000,
  })
  await expect(page.getByRole("button", { name: "Confirmar" })).toBeDisabled()
  await foto("06-hermano-invalido")

  await page.getByLabel(/Documento del hermano/).fill("1098000222")
  await expect(page.getByText(/no corresponde a un estudiante/)).toBeHidden({ timeout: 10_000 })
  await page.getByRole("checkbox", { name: /Autorizo el tratamiento de datos/ }).click()
  await foto("07-traslado")
  await page.getByRole("button", { name: "Confirmar" }).click()

  await expect(page.getByText("Traslado pendiente hacia IE Norte")).toBeVisible()
  await foto("08-traslado-pendiente")
  await page.getByRole("button", { name: "Cancelar traslado" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancelar traslado" }).click()
  await expect(page.getByText(/Se canceló el traslado/)).toBeVisible()
  await foto("09-traslado-cancelado")
})
