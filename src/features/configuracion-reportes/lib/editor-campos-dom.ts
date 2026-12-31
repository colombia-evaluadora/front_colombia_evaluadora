import type { CampoDocumento } from "@/features/configuracion-reportes/api/types"
import { partirTexto, textoDeCampo } from "@/features/configuracion-reportes/lib/texto-campos"

const ATRIBUTO_CAMPO = "data-campo"
const CLASE_ETIQUETA = "mx-0.5 inline-block rounded-sm border border-blue-stroke bg-blue-22 px-1.5 text-foreground"

/** La etiqueta `‹Campo›` del editor: no se edita por dentro y se borra entera. */
export function crearEtiqueta(doc: Document, etiqueta: string): HTMLSpanElement {
  const el = doc.createElement("span")
  el.setAttribute(ATRIBUTO_CAMPO, etiqueta)
  el.contentEditable = "false"
  el.className = CLASE_ETIQUETA
  el.textContent = etiqueta
  return el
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

/**
 * Un salto al final no se pinta en un `contentEditable`: sin algo detrás, el navegador devuelve el cursor antes del
 * salto. El `<br>` de relleno (que `serializar` ignora) da esa línea.
 */
export function asegurarLineaFinal(raiz: HTMLElement): void {
  if (serializar(raiz).endsWith("\n") && raiz.lastChild?.nodeName !== "BR") raiz.append(raiz.ownerDocument.createElement("br"))
}

/** Lo seleccionado como texto, con las etiquetas como `[Campo]`: es lo que va al portapapeles. */
export const textoDelRango = (rango: Range): string => serializar(rango.cloneContents())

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
