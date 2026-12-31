import type { CampoDocumento } from "@/features/configuracion-reportes/api/types"
import { partirTexto, textoDeCampo } from "@/features/configuracion-reportes/lib/texto-campos"

const ATRIBUTO_CAMPO = "data-campo"
const ATRIBUTO_QUITAR = "data-quitar-campo"
const CLASE_ETIQUETA = "mx-0.5 inline-flex items-center gap-1 rounded-sm border border-blue-stroke bg-blue-22 pr-0.5 pl-1.5 align-baseline leading-7 text-foreground select-none"
// En solo lectura el editor lleva aria-readonly: la «×» no se muestra.
const CLASE_QUITAR =
  "inline-flex size-4 cursor-pointer items-center justify-center rounded-xs text-sm leading-none text-muted-foreground hover:bg-blue-stroke hover:text-foreground [[aria-readonly=true]_&]:hidden"

/** La etiqueta `‹Campo›` del editor: no se edita por dentro, se borra entera y su «×» la quita con un clic. */
export function crearEtiqueta(doc: Document, etiqueta: string): HTMLSpanElement {
  const el = doc.createElement("span")
  el.setAttribute(ATRIBUTO_CAMPO, etiqueta)
  el.contentEditable = "false"
  el.className = CLASE_ETIQUETA
  el.append(doc.createTextNode(etiqueta))
  const quitar = doc.createElement("button")
  quitar.type = "button"
  quitar.tabIndex = -1
  quitar.setAttribute(ATRIBUTO_QUITAR, "")
  quitar.setAttribute("aria-label", `Quitar ${etiqueta}`)
  quitar.title = `Quitar ${etiqueta}`
  quitar.className = CLASE_QUITAR
  quitar.textContent = "×"
  el.append(quitar)
  return el
}

/** Si el clic fue en la «×» de una etiqueta del editor, la quita y devuelve true. */
export function quitarEtiquetaDelClic(raiz: HTMLElement, destino: EventTarget | null): boolean {
  if (!(destino instanceof Element) || raiz.getAttribute("aria-readonly") === "true") return false
  const etiqueta = destino.closest(`[${ATRIBUTO_QUITAR}]`)?.closest(`[${ATRIBUTO_CAMPO}]`)
  if (!etiqueta || !raiz.contains(etiqueta)) return false
  etiqueta.remove()
  return true
}

/** Texto con `[Campo]` → nodos del editor. Un texto vacío entre etiquetas deja el cursor donde caer. */
export function construirContenido(doc: Document, texto: string, campos: readonly CampoDocumento[]): DocumentFragment {
  const fragmento = doc.createDocumentFragment()
  fragmento.append(doc.createTextNode(""))
  for (const trozo of partirTexto(texto, campos)) {
    fragmento.append(trozo.tipo === "campo" ? crearEtiqueta(doc, trozo.valor) : doc.createTextNode(trozo.valor))
    if (trozo.tipo === "campo") fragmento.append(doc.createTextNode(""))
  }
  return fragmento
}

/** Nodos del editor → texto con `[Campo]`. El `<br>` que el navegador deja en un editor vacío no cuenta. */
export function serializar(raiz: Node): string {
  let salida = ""
  for (const nodo of raiz.childNodes) {
    if (nodo.nodeType === Node.TEXT_NODE) {
      salida += (nodo.textContent ?? "").replaceAll(" ", " ")
    } else if (nodo instanceof HTMLElement) {
      const campo = nodo.getAttribute(ATRIBUTO_CAMPO)
      if (campo != null) salida += textoDeCampo(campo)
      else if (nodo.tagName !== "BR") salida += serializar(nodo)
    }
  }
  return salida
}

/** La selección actual si cae dentro del editor; se guarda al perder el foco para insertar después. */
export function rangoDentro(raiz: HTMLElement): Range | null {
  const seleccion = raiz.ownerDocument.defaultView?.getSelection()
  if (!seleccion || seleccion.rangeCount === 0) return null
  const rango = seleccion.getRangeAt(0)
  return raiz.contains(rango.commonAncestorContainer) ? rango.cloneRange() : null
}

/** Inserta en el rango dado (o al final) y deja el cursor justo después. */
export function insertarEnRango(raiz: HTMLElement, contenido: DocumentFragment | Node, rango: Range | null): void {
  const doc = raiz.ownerDocument
  const destino = rango && raiz.contains(rango.commonAncestorContainer) ? rango : doc.createRange()
  if (destino !== rango) {
    destino.selectNodeContents(raiz)
    destino.collapse(false)
  }
  destino.deleteContents()
  const ultimo = contenido instanceof DocumentFragment ? contenido.lastChild : contenido
  destino.insertNode(contenido)
  if (ultimo) destino.setStartAfter(ultimo)
  destino.collapse(true)
  raiz.focus()
  const seleccion = doc.defaultView?.getSelection()
  seleccion?.removeAllRanges()
  seleccion?.addRange(destino)
}
