import type { ReactNode } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"

import {
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  TextAaIcon,
  TextBIcon,
  TextItalicIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { CLASES_TEXTO_PUBLICO } from "@/features/administration/textos-publicos/lib/clases"

/**
 * Editor visual del texto público (Sección 13.9): solo títulos de sección, negrita, cursiva, listas y enlaces, sin
 * ver sintaxis. Más corto que el del comunicado a propósito: la página pública no admite fuentes ni colores.
 * Devuelve HTML; quien lo muestre lo pasa por `htmlSeguro`.
 */
export function EditorTextoPublico({
  valor,
  onCambio,
  invalido,
  soloLectura,
}: {
  valor: string
  onCambio: (html: string) => void
  invalido?: boolean
  soloLectura?: boolean
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] },
        link: { openOnClick: false, autolink: true },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
      }),
    ],
    content: valor,
    editable: !soloLectura,
    onUpdate: ({ editor }) => onCambio(editor.getHTML()),
    editorProps: {
      attributes: {
        "aria-label": "Texto",
        "aria-multiline": "true",
        role: "textbox",
        class: cn("min-h-64 px-4 py-3 outline-none", CLASES_TEXTO_PUBLICO),
      },
    },
  })

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-sm border border-input focus-within:border-ring",
        invalido && "border-red",
        soloLectura && "bg-muted/30",
      )}
    >
      {soloLectura ? null : <Barra editor={editor} />}
      <EditorContent editor={editor} className="max-h-[55vh] overflow-y-auto" />
    </div>
  )
}

function Barra({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      titulo: e.isActive("heading", { level: 2 }),
      negrita: e.isActive("bold"),
      cursiva: e.isActive("italic"),
      enlace: e.isActive("link"),
      vinetas: e.isActive("bulletList"),
      numerada: e.isActive("orderedList"),
      deshacer: e.can().undo(),
      rehacer: e.can().redo(),
    }),
  })
  const c = () => editor.chain().focus()

  return (
    <div role="toolbar" aria-label="Formato del texto" className="flex flex-wrap items-center gap-1 border-b px-2 py-1.5">
      <Boton etiqueta="Título de sección" activo={s.titulo} onClick={() => c().toggleHeading({ level: 2 }).run()}>
        <TextAaIcon />
      </Boton>
      <Boton etiqueta="Negrita" activo={s.negrita} onClick={() => c().toggleBold().run()}>
        <TextBIcon />
      </Boton>
      <Boton etiqueta="Cursiva" activo={s.cursiva} onClick={() => c().toggleItalic().run()}>
        <TextItalicIcon />
      </Boton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <Boton etiqueta="Lista con viñetas" activo={s.vinetas} onClick={() => c().toggleBulletList().run()}>
        <ListBulletsIcon />
      </Boton>
      <Boton etiqueta="Lista numerada" activo={s.numerada} onClick={() => c().toggleOrderedList().run()}>
        <ListNumbersIcon />
      </Boton>
      <Boton
        etiqueta={s.enlace ? "Quitar enlace" : "Enlace"}
        activo={s.enlace}
        onClick={() => {
          if (s.enlace) {
            c().extendMarkRange("link").unsetLink().run()
            return
          }
          const url = window.prompt("Dirección del enlace (https://…)")?.trim()
          if (url && /^https?:\/\//i.test(url)) c().extendMarkRange("link").setLink({ href: url }).run()
        }}
      >
        <LinkIcon />
      </Boton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <Boton etiqueta="Deshacer" disabled={!s.deshacer} onClick={() => c().undo().run()}>
        <ArrowUUpLeftIcon />
      </Boton>
      <Boton etiqueta="Rehacer" disabled={!s.rehacer} onClick={() => c().redo().run()}>
        <ArrowUUpRightIcon />
      </Boton>
    </div>
  )
}

function Boton({
  etiqueta,
  onClick,
  activo,
  disabled,
  children,
}: {
  etiqueta: string
  onClick: () => void
  activo?: boolean
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      aria-pressed={activo}
      disabled={disabled}
      // Evita que el editor pierda la selección al pulsar.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-sm text-foreground hover:bg-blue-22 hover:text-primary disabled:opacity-40 [&_svg]:size-4",
        activo && "bg-blue-22 text-primary",
      )}
    >
      {children}
    </button>
  )
}
