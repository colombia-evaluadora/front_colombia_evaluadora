import { expect, test, type Locator, type Page } from "@playwright/test"
import { crearPin, usarComoEquipoPersonal } from "./support/equipo-personal"

// "Preparar sin conexión" como trabajo en SEGUNDO PLANO: se arranca, el
// diálogo se cierra enseguida, el docente sigue navegando (las pantallas
// responden) y el progreso vive en el header hasta el toast de "Listo".
// También: el diálogo no tiene scroll horizontal en 360/768/desktop, y para un
// rol sin grupos (super admin) no muestra selectores vacíos.

const SHOTS = process.env.E2E_SHOTS_DIR

async function shot(page: Page, name: string) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` })
}

async function login(page: Page, email: string) {
  await page.goto("/login")
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        localStorage.clear()
        sessionStorage.clear()
        // Sin PIN, la app abre sola el diálogo a los 4 s: aquí lo abre cada prueba.
        sessionStorage.setItem("ce-pin-invitado", "1")
        const req = indexedDB.deleteDatabase("ce-offline")
        req.onsuccess = req.onerror = req.onblocked = () => resolve()
      }),
  )
  await page.reload()
  await page.getByLabel("Número de documento").fill(email)
  await page.getByLabel("Contraseña", { exact: true }).fill("password")
  await usarComoEquipoPersonal(page)
  await page.getByRole("button", { name: "Ingresar" }).click()
  await page.waitForURL((url) => url.pathname.startsWith("/app/"))
  await page.waitForLoadState("networkidle")
}

async function openPrepareDialog(page: Page) {
  await page.getByRole("button", { name: "Cuenta de usuario" }).click()
  await page.getByRole("menuitem", { name: "Preparar para usar sin conexión" }).click()
  const dialog = page.getByRole("dialog", { name: "Preparar para usar sin conexión" })
  await expect(dialog).toBeVisible()
  return dialog
}

/** Con PIN creado y sin corrida: el diálogo muestra el alcance y las opciones. */
async function crearPinYCancelar(page: Page, dialog: Locator) {
  await crearPin(dialog)
  await expect(dialog).toBeHidden({ timeout: 15_000 })
  const chip = page.locator('[data-slot="offline-data-status"]')
  await expect(chip).toHaveAttribute("data-estado", /^Preparando/, { timeout: 15_000 })
  await chip.click()
  await page
    .locator('[data-slot="prepare-popover"]')
    .getByRole("button", { name: "Cancelar" })
    .click()
  await expect(chip).not.toHaveAttribute("data-estado", /^Preparando/, { timeout: 15_000 })
}

/** Navegación SPA (como un clic en el menú) y espera a que el router termine. */
async function ir(page: Page, path: string) {
  await page.evaluate((p) => {
    history.pushState({}, "", p)
    dispatchEvent(new PopStateEvent("popstate"))
  }, path)
  await page.waitForFunction(
    () => {
      const router = (
        window as unknown as {
          __ceRouter?: {
            state: {
              status: string
              location: { href: string }
              resolvedLocation?: { href: string }
            }
          }
        }
      ).__ceRouter
      if (!router) return true
      return (
        router.state.status === "idle" &&
        router.state.resolvedLocation?.href === router.state.location.href
      )
    },
    undefined,
    { timeout: 60_000 },
  )
}

/** La pantalla responde: abrir y cerrar el menú de la cuenta tarda poco. */
async function expectInteractive(page: Page) {
  const t0 = Date.now()
  await page.getByRole("button", { name: "Cuenta de usuario" }).click({ timeout: 5_000 })
  await expect(page.getByRole("menuitem", { name: "Preparar para usar sin conexión" })).toBeVisible(
    { timeout: 5_000 },
  )
  await page.keyboard.press("Escape")
  expect(Date.now() - t0).toBeLessThan(5_000)
}

/** Sin scroll horizontal dentro del diálogo ni en la página. */
async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const popup = document.querySelector('[data-slot="dialog-content"]') as HTMLElement | null
    // El diálogo entra entero en la pantalla y el header no ensancha la
    // página (a 360 px los íconos la ensanchaban ~100 px). El contenido de
    // cada pantalla detrás del diálogo no se mide acá.
    const rect = popup?.getBoundingClientRect()
    const header = document.querySelector("header")
    const headerRight = Math.max(
      0,
      ...[...(header?.querySelectorAll("*") ?? [])].map((el) => el.getBoundingClientRect().right),
    )
    return {
      dialog: popup ? popup.scrollWidth - popup.clientWidth : 0,
      page: Math.max(
        0,
        (rect?.right ?? 0) - window.innerWidth,
        rect ? -rect.left : 0,
        headerRight - window.innerWidth,
      ),
    }
  })
  expect(overflow.dialog).toBeLessThanOrEqual(1)
  expect(overflow.page).toBeLessThanOrEqual(1)
}

test("Preparar corre en segundo plano: se cierra el diálogo, se navega y el header muestra el progreso", async ({
  page,
}) => {
  test.setTimeout(480_000)
  await login(page, "docente@example.com")
  const dialog = await openPrepareDialog(page)
  // Al repetir el PIN (obligatorio) la preparación arranca sola y el diálogo
  // se cierra: no bloquea nada.
  await crearPin(dialog)
  await expect(dialog).toBeHidden({ timeout: 15_000 })

  const chip = page.locator('[data-slot="offline-data-status"]')
  await expect(chip).toHaveAttribute("data-estado", /^Preparando… \d+ %$/, { timeout: 15_000 })
  await shot(page, "bg-a-header-preparando")

  // Popover con detalle y Cancelar.
  await chip.click()
  const popover = page.locator('[data-slot="prepare-popover"]')
  await expect(popover.getByText("Preparando sin conexión")).toBeVisible()
  await expect(popover.getByRole("button", { name: "Cancelar" })).toBeVisible()
  await shot(page, "bg-b-popover")
  await page.keyboard.press("Escape")

  // El aviso no se cierra con el ratón encima y tapa el menú de la cuenta.
  await page.mouse.move(0, 0)
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 15_000 })

  // Mientras corre, el docente usa otras pantallas.
  let vistasDuranteLaCorrida = 0
  for (const ruta of [
    "/app/planeador/actividades",
    "/app/asistencia",
    "/app/gestion-academica/informes",
  ]) {
    await ir(page, ruta)
    await expect(page.locator("main")).toBeVisible()
    await expectInteractive(page)
    if (/^Preparando/.test((await chip.getAttribute("data-estado")) ?? "")) vistasDuranteLaCorrida++
  }
  expect(vistasDuranteLaCorrida).toBeGreaterThan(0)

  // Reabrir el diálogo muestra el progreso (si todavía corre).
  const otra = await openPrepareDialog(page)
  if (/^Preparando/.test((await chip.getAttribute("data-estado")) ?? "")) {
    await expect(otra.getByText(/Preparando en segundo plano/)).toBeVisible()
    await shot(page, "bg-c-dialogo-progreso")
  }
  await otra.getByRole("button", { name: "Cerrar", exact: true }).first().click()

  // Al terminar: toast de "Listo" y el header vuelve a "Datos guardados".
  await expect(
    page.getByText(/Listo\. Este equipo puede usarse sin conexión\./).first(),
  ).toBeVisible({
    timeout: 300_000,
  })
  await shot(page, "bg-d-toast-listo")
  await expect(chip).toHaveAttribute("data-estado", /^Datos guardados: hace/)
})

for (const [ancho, alto] of [
  [360, 740],
  [768, 1024],
  [1280, 800],
] as const) {
  test(`diálogo limpio a ${ancho}px: sin scroll horizontal, una acción principal y PIN con bordes`, async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: ancho, height: alto })
    await login(page, "docente@example.com")
    let dialog = await openPrepareDialog(page)
    // Sin PIN solo se pide crearlo: todavía no hay nada que preparar.
    await expect(dialog.getByLabel("PIN nuevo")).toBeVisible()
    await expect(dialog.getByRole("button", { name: "Preparar este equipo" })).toHaveCount(0)
    // Los bordes van en las casillas, no en el input (transparente, encima).
    const borde = await dialog
      .locator('[data-slot="input-otp-group"] > div')
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopWidth)
    expect(parseFloat(borde)).toBeGreaterThan(0)
    await expectNoHorizontalOverflow(page)
    await shot(page, `bg-dialogo-${ancho}-pin`)

    await crearPinYCancelar(page, dialog)
    dialog = await openPrepareDialog(page)
    await expect(
      dialog.getByRole("button", { name: /^(Preparar este equipo|Continuar)$/ }),
    ).toBeEnabled({ timeout: 30_000 })
    // Solo "Cerrar" + la acción principal (más "Opciones avanzadas").
    await expect(
      dialog.getByRole("button", { name: /Preparar todo el año|Continuar preparación/ }),
    ).toHaveCount(0)
    await shot(page, `bg-dialogo-${ancho}`)
    await expectNoHorizontalOverflow(page)
    await dialog.getByRole("button", { name: "Opciones avanzadas" }).click()
    await expect(dialog.getByRole("group", { name: "Grupos" })).toBeVisible()
    await expectNoHorizontalOverflow(page)
    await shot(page, `bg-dialogo-${ancho}-opciones`)
  })
}

test("super admin: sin selectores vacíos, una línea con lo que se guardará", async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 360, height: 740 })
  await login(page, "admin@example.com")
  let dialog = await openPrepareDialog(page)
  await crearPinYCancelar(page, dialog)
  dialog = await openPrepareDialog(page)
  await expect(dialog.getByText(/Se guardará todo lo de tu menú/)).toBeVisible({ timeout: 30_000 })
  await dialog.getByRole("button", { name: "Opciones avanzadas" }).click()
  await expect(dialog.getByText("Sin opciones.")).toHaveCount(0)
  await expect(dialog.getByRole("group", { name: "Grupos" })).toHaveCount(0)
  await expectNoHorizontalOverflow(page)
  await shot(page, "bg-dialogo-360-superadmin")
})
