import { useId } from "react"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FieldError } from "@/components/ui/field"
import { CodeBlockIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import type { TextoDocumento } from "@/features/configuracion-reportes/api/types"
import { EditorTextoCampos } from "@/features/configuracion-reportes/components/editor-texto-campos"
import { useEditorTexto } from "@/features/configuracion-reportes/hooks/use-editor-texto"
import { etiquetasObligatorias, MAX_TEXTO, unirEtiquetas } from "@/features/configuracion-reportes/lib/texto-campos"

/**
 * Pestaña Texto (R.1.TEX.1 a 3): el texto del cuerpo con los campos del documento como etiquetas que no se editan por
 * dentro, el menú Insertar campo y el contador. Los campos obligatorios los fija la plantilla base (Regla 2).
 */
export function PestanaTexto({
  texto,
  valor,
  onChange,
  soloLectura,
  error,
}: {
  texto: TextoDocumento
  valor: string
  onChange: (texto: string) => void
  soloLectura: boolean
  error: string | null
}) {
  const id = useId()
  const editor = useEditorTexto({ valorInicial: valor, campos: texto.campos, onChange })
  const obligatorios = etiquetasObligatorias(texto.campos)
  const excedido = valor.length > MAX_TEXTO

  return (
    <section className="flex flex-col gap-2 pt-4 pb-6" aria-labelledby={`${id}-titulo`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${id}-titulo`} className="text-base font-bold">
          Texto del cuerpo
          {!soloLectura && <span className="text-red">*</span>}
        </h2>
        {!soloLectura && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button type="button" variant="outline" color="neutral" size="sm" />}>
              <CodeBlockIcon data-icon="inline-start" />
              Insertar campo
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                {texto.campos.map((c) => (
                  <DropdownMenuItem key={c.etiqueta} onClick={() => editor.insertarCampo(c.etiqueta)}>
                    <span className="flex-1">{c.etiqueta}</span>
                    {c.obligatorio && <span className="text-xs text-muted-foreground">obligatorio</span>}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <EditorTextoCampos
        raiz={editor.raiz}
        id={`${id}-editor`}
        labelId={`${id}-titulo`}
        ayudaId={`${id}-ayuda`}
        invalido={Boolean(error)}
        soloLectura={soloLectura}
        onInput={editor.alEscribir}
        onBlur={editor.alPerderFoco}
        onPaste={editor.alPegar}
      />
      {error && <FieldError>{error}</FieldError>}
      <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
        <p id={`${id}-ayuda`}>
          {obligatorios.length > 0 ? `Campos obligatorios: ${unirEtiquetas(obligatorios)}.` : "Este documento no exige campos en el texto."}
          {texto.textoProvisional && valor === texto.textoBase && " La redacción de la plantilla base está por confirmar."}
        </p>
        <span className={cn("shrink-0 tabular-nums", excedido && "text-red")}>
          {valor.length} / {MAX_TEXTO}
        </span>
      </div>
    </section>
  )
}
