import { useId } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FieldError } from "@/components/ui/field"
import { CodeBlockIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import type { TextoDocumento } from "@/features/configuracion-reportes/api/types"
import { EditorTextoCampos } from "@/features/configuracion-reportes/components/editor-texto-campos"
import { useEditorTexto } from "@/features/configuracion-reportes/hooks/use-editor-texto"
import type { GrupoCampos } from "@/features/configuracion-reportes/lib/plantilla-borrador"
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
  obligatorios: obligatoriosProp,
  grupos,
}: {
  /** Sus `campos` deben conservar la referencia: al cambiar, el editor se vuelve a llenar. */
  texto: TextoDocumento
  valor: string
  onChange: (texto: string) => void
  soloLectura: boolean
  error: string | null
  /** En la plantilla base se eligen en la misma pestaña; por defecto, los del documento. */
  obligatorios?: readonly string[]
  /** Insertar campo por grupos (R.2.CRE.4); por defecto, una sola lista. */
  grupos?: readonly GrupoCampos[]
}) {
  const id = useId()
  const obligatorios = obligatoriosProp ?? etiquetasObligatorias(texto.campos)
  const editor = useEditorTexto({ valorInicial: valor, campos: texto.campos, onChange })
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
            {/* Más ancho que el botón: cada campo y su marca «obligatorio» en una sola línea. */}
            <DropdownMenuContent align="end" className="w-80">
              {(grupos ?? [{ titulo: null, campos: texto.campos.map((c) => c.etiqueta) }]).map((g) => (
                <DropdownMenuGroup key={g.titulo ?? "campos"}>
                  {g.titulo && <DropdownMenuLabel>{g.titulo}</DropdownMenuLabel>}
                  {g.campos.map((etiqueta) => (
                    <DropdownMenuItem key={etiqueta} onClick={() => editor.insertarCampo(etiqueta)}>
                      <span className="flex-1 whitespace-nowrap">{etiqueta}</span>
                      {obligatorios.includes(etiqueta) && <span className="text-xs text-muted-foreground">obligatorio</span>}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              ))}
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
