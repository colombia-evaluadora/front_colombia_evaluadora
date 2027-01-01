import { CLAVE_ESCENARIO_LICENCIA } from "@/features/administration/licencia/lib/escenario-mock"
import { CLAVE_ROL_MOCK } from "@/features/inicio/lib/rol-mock"

/**
 * Solo con mocks: enlaces que dejan la vista lista para revisarla contra el prototipo (HTML de revisión).
 * `?verComo=ATE&escenario=vigente&tarjeta=Deserción escolar&pulsar=Ampliar&abrir=Período del inicio`
 * - `verComo` / `escenario`: rol del Inicio y escenario de la licencia de los mocks.
 * - `pulsar` (repetible): botón por su nombre (aria-label o texto; exacto o «nombre …»), dentro de `tarjeta` si viene.
 * - `abrir` (repetible): lista o selector por el texto de su etiqueta.
 * Los pasos sobreviven al inicio de sesión (sessionStorage) y esperan a que la vista cargue.
 */
const CLAVE_PASOS = "revision-pasos"
const ESPERA_MAXIMA_MS = 180_000

interface Paso {
  tipo: "pulsar" | "abrir"
  texto: string
  tarjeta?: string
}

export function prepararRevision() {
  const params = new URLSearchParams(location.search)
  const rol = params.get("verComo")
  if (rol) localStorage.setItem(CLAVE_ROL_MOCK, rol)
  const escenario = params.get("escenario")
  if (escenario) localStorage.setItem(CLAVE_ESCENARIO_LICENCIA, escenario)
  // Un enlace con rol y sin escenario vuelve al de siempre (si no, la franja de prueba de H.1.ADM.1k seguiría en las demás).
  else if (rol) localStorage.removeItem(CLAVE_ESCENARIO_LICENCIA)

  const tarjeta = params.get("tarjeta") ?? undefined
  const pasos: Paso[] = [
    ...params.getAll("pulsar").map((texto): Paso => ({ tipo: "pulsar", texto, tarjeta })),
    ...params.getAll("abrir").map((texto): Paso => ({ tipo: "abrir", texto })),
  ]
  if (pasos.length > 0) sessionStorage.setItem(CLAVE_PASOS, JSON.stringify(pasos))
  void ejecutarPasos()
}

const normalizar = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim()
const nombreDe = (el: Element) => normalizar(el.getAttribute("aria-label") || el.textContent)
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

function ambito(tarjeta: string | undefined): ParentNode | null {
  if (!tarjeta) return document
  return [...document.querySelectorAll("article")].find((a) => normalizar(a.querySelector("h3")?.textContent) === tarjeta) ?? null
}

function buscarBoton(paso: Paso): HTMLElement | null {
  const raiz = ambito(paso.tarjeta)
  if (!raiz) return null
  const botones = [...raiz.querySelectorAll<HTMLElement>("button, a, [role=button]")]
  return (
    botones.find((b) => nombreDe(b) === paso.texto) ??
    botones.find((b) => nombreDe(b).startsWith(`${paso.texto} `) || nombreDe(b).startsWith(`${paso.texto}:`)) ??
    // Con texto oculto pegado (el punto de Personalizar: «PersonalizarHay tarjetas nuevas…»).
    botones.find((b) => nombreDe(b).startsWith(paso.texto)) ??
    null
  )
}

function buscarCampo(paso: Paso): HTMLElement | null {
  const etiqueta = [...document.querySelectorAll("label")].find((l) => normalizar(l.textContent).replace(/\s*\*$/, "") === paso.texto)
  const id = etiqueta?.getAttribute("for")
  return id ? document.getElementById(id) : null
}

// Los popovers abren con `click()`; las listas de Base UI (Select), solo con el puntero.
async function pulsar(el: HTMLElement) {
  el.scrollIntoView({ block: "center" })
  el.click()
  if (!el.hasAttribute("aria-expanded")) return
  await esperar(300)
  if (el.getAttribute("aria-expanded") === "true") return
  const op = { bubbles: true, cancelable: true, pointerType: "mouse", button: 0 }
  el.dispatchEvent(new PointerEvent("pointerdown", op))
  el.dispatchEvent(new MouseEvent("mousedown", op))
  el.dispatchEvent(new PointerEvent("pointerup", op))
  el.dispatchEvent(new MouseEvent("mouseup", op))
}

async function ejecutarPasos() {
  const guardados = sessionStorage.getItem(CLAVE_PASOS)
  if (!guardados) return
  const pasos = JSON.parse(guardados) as Paso[]
  const limite = Date.now() + ESPERA_MAXIMA_MS
  for (const paso of pasos) {
    let el: HTMLElement | null = null
    while (!el && Date.now() < limite) {
      await esperar(400)
      if (location.pathname.startsWith("/app")) el = paso.tipo === "pulsar" ? buscarBoton(paso) : buscarCampo(paso)
    }
    if (!el) {
      console.warn("[revisión] No se encontró:", paso)
      break
    }
    // Las cifras de las tarjetas terminan de pintarse un poco después del botón.
    await esperar(500)
    await pulsar(el)
    await esperar(800)
  }
  sessionStorage.removeItem(CLAVE_PASOS)
}
