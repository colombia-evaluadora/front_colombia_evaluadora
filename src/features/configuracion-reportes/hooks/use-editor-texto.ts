import { useEffect, useRef, useState, type ClipboardEvent } from "react"

import type { CampoDocumento } from "@/features/configuracion-reportes/api/types"
import {
  construirContenido,
  insertarEnRango,
  quitarEtiquetaDelClic,
  rangoDentro,
  serializar,
} from "@/features/configuracion-reportes/lib/editor-campos-dom"
import { textoDeCampo } from "@/features/configuracion-reportes/lib/texto-campos"

/**
 * Editor del texto con etiquetas `‹Campo›` (R.1.TEX.1 a 3), sobre un `contentEditable`. El DOM es del navegador: se
 * llena una vez con `valorInicial` (el padre lo remonta con `key` al cancelar) y cada cambio sube como texto con `[Campo]`.
 */
export function useEditorTexto({
  valorInicial,
  campos,
  onChange,
}: {
  valorInicial: string
  campos: readonly CampoDocumento[]
  onChange: (texto: string) => void
}) {
  const raiz = useRef<HTMLDivElement | null>(null)
  const rangoGuardado = useRef<Range | null>(null)
  // El valor con que se montó: lo que se escribe después no se vuelve a volcar al DOM.
  const [montado] = useState(valorInicial)

  useEffect(() => {
    raiz.current?.replaceChildren(construirContenido(document, montado, campos))
  }, [montado, campos])

  // Enter inserta un salto de línea en el texto (no un bloque nuevo) y soltar contenido no trae HTML ajeno.
  useEffect(() => {
    const el = raiz.current
    if (!el) return
    const alAntesDeEscribir = (e: InputEvent) => {
      if (e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") {
        e.preventDefault()
        insertarEnRango(el, document.createTextNode("\n"), rangoDentro(el))
        onChange(serializar(el))
      } else if (e.inputType === "insertFromDrop") {
        e.preventDefault()
      }
    }
    // La «×» de una etiqueta la quita con un clic (otra forma, además de borrarla con el teclado).
    const alHacerClic = (e: MouseEvent) => {
      if (quitarEtiquetaDelClic(el, e.target)) {
        e.preventDefault()
        onChange(serializar(el))
      }
    }
    el.addEventListener("beforeinput", alAntesDeEscribir)
    el.addEventListener("click", alHacerClic)
    return () => {
      el.removeEventListener("beforeinput", alAntesDeEscribir)
      el.removeEventListener("click", alHacerClic)
    }
  }, [onChange])

  const insertar = (contenido: Node) => {
    if (!raiz.current) return
    insertarEnRango(raiz.current, contenido, rangoGuardado.current)
    rangoGuardado.current = rangoDentro(raiz.current)
    onChange(serializar(raiz.current))
  }

  return {
    raiz,
    insertarCampo: (etiqueta: string) => insertar(construirContenido(document, textoDeCampo(etiqueta), campos)),
    alPerderFoco: () => {
      if (raiz.current) rangoGuardado.current = rangoDentro(raiz.current) ?? rangoGuardado.current
    },
    alEscribir: () => {
      if (raiz.current) onChange(serializar(raiz.current))
    },
    // Pega solo texto; un `[Campo]` conocido vuelve a ser etiqueta.
    alPegar: (e: ClipboardEvent<HTMLDivElement>) => {
      e.preventDefault()
      const texto = e.clipboardData.getData("text/plain")
      if (!raiz.current || !texto) return
      insertarEnRango(raiz.current, construirContenido(document, texto, campos), rangoDentro(raiz.current))
      onChange(serializar(raiz.current))
    },
  }
}
