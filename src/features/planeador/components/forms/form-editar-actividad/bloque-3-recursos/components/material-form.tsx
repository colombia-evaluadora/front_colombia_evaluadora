import { XIcon } from "@/components/ui/icons"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CampoArchivo } from "@/components/campo-archivo"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { esDominioPermitido } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { Recurso, RecursoTipo } from "@/features/planeador/api/types/actividad"
import { URL_HTTPS_MAX } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/url-https"
import {
  NOMBRE_MAX,
  RECURSO_ARCHIVO_ACCEPT_VALIDADO,
  errorArchivoMaterial,
  errorFuenteMaterial,
  errorNombreMaterial,
  formatBytes,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-3-recursos/lib/material-validaciones"

/** Borrador de un material: pasa a `recursos` con «Agregar». `descripcion` es el Nombre (4 a 100). */
export type RecursoDraft = Omit<Recurso, "id">

const RECURSO_DRAFT_VACIO: RecursoDraft = { titulo: "", fuente: "", tipo: "URL", url: "", descripcion: "" }

/**
 * Alta de un material: Nombre (4 a 100), Tipo - Fuente y, según el tipo, el archivo o la URL. Los errores
 * salen al intentar agregar; el dominio y el resto de reglas los vuelve a validar el back.
 */
export function MaterialForm({
  tiposFuente,
  dominiosDe,
  disabled,
  onAgregar,
  onCancelar,
}: {
  tiposFuente: { tipo: RecursoTipo; nombre: string }[]
  dominiosDe: (tipo: RecursoTipo) => string[] | undefined
  disabled: boolean
  onAgregar: (recurso: RecursoDraft) => void
  onCancelar: () => void
}) {
  const [draft, setDraft] = useState<RecursoDraft>({ ...RECURSO_DRAFT_VACIO, tipo: tiposFuente[0]?.tipo ?? "URL" })
  const [intento, setIntento] = useState(false)
  // Rechazado en el picker (formato/tamaño): no llega al `draft`.
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)

  const cambiar = (patch: Partial<RecursoDraft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const esArchivo = draft.tipo === "Archivo"

  const errorNombre = errorNombreMaterial(draft.descripcion)
  const errorFuente = errorFuenteMaterial(esArchivo, draft.url, errorArchivo, dominiosDe(draft.tipo), esDominioPermitido)

  function elegirArchivo(file: File | null) {
    // Se libera el blob anterior antes de pisarlo.
    if (draft.url.startsWith("blob:")) URL.revokeObjectURL(draft.url)
    if (!file) {
      setErrorArchivo(null)
      setArchivo(null)
      cambiar({ url: "", fuente: "" })
      return
    }
    const rechazo = errorArchivoMaterial(file)
    if (rechazo) {
      setErrorArchivo(rechazo)
      setArchivo(null)
      cambiar({ url: "", fuente: "" })
      return
    }
    setErrorArchivo(null)
    setArchivo(file)
    // `fuente` guarda el nombre: el resolver lo usa para la extensión (los blob URLs no la tienen).
    cambiar({ url: URL.createObjectURL(file), fuente: file.name })
  }

  function confirmar() {
    setIntento(true)
    if (errorNombre || errorFuente) return
    onAgregar({ ...draft, url: esArchivo ? draft.url : draft.url.trim(), descripcion: draft.descripcion.trim() })
  }

  return (
    <div className="rounded-md border bg-card p-3">
      <h5 className="text-sm font-semibold">Agregar material</h5>
      <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr_2fr]">
        <Field variant="outlined" data-invalid={intento && Boolean(errorNombre)}>
          <FieldLabel htmlFor="material-nombre">Nombre *</FieldLabel>
          <Input
            id="material-nombre"
            maxLength={NOMBRE_MAX}
            placeholder="Nombre con el que se identifica este material"
            value={draft.descripcion}
            onChange={(e) => cambiar({ descripcion: e.target.value })}
            aria-invalid={intento && Boolean(errorNombre)}
            disabled={disabled}
          />
          <CharacterCounter value={draft.descripcion} max={NOMBRE_MAX} />
          {intento && errorNombre && <FieldError errors={[{ message: errorNombre }]} />}
        </Field>

        <Field variant="outlined">
          <FieldLabel htmlFor="material-tipo">Tipo - Fuente *</FieldLabel>
          <Select
            value={draft.tipo}
            onValueChange={(v) => {
              if (!v) return
              setErrorArchivo(null)
              setArchivo(null)
              if (draft.url.startsWith("blob:")) URL.revokeObjectURL(draft.url)
              // Al cambiar de tipo se limpia lo de la fuente: un `<input type="file">` solo acepta "".
              cambiar({ tipo: v as RecursoTipo, url: "", fuente: "" })
            }}
            disabled={disabled || tiposFuente.length === 0}
          >
            <SelectTrigger id="material-tipo">
              <SelectValue placeholder="Seleccione">
                {(v) => tiposFuente.find((t) => t.tipo === v)?.nombre ?? "Seleccione"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {tiposFuente.map((t) => (
                <SelectItem key={t.tipo} value={t.tipo}>
                  {t.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {/* `CampoArchivo` ya es un campo con borde y etiqueta: el `Field` exterior solo lo lleva la URL. */}
        <Field variant={esArchivo ? undefined : "outlined"} data-invalid={intento && Boolean(errorFuente)}>
          {esArchivo ? (
            <CampoArchivo
              id="material-fuente"
              label="Archivo"
              required
              archivo={archivo}
              onChange={elegirArchivo}
              accept={RECURSO_ARCHIVO_ACCEPT_VALIDADO}
              validar={errorArchivoMaterial}
              disabled={disabled}
            />
          ) : (
            <>
              <FieldLabel htmlFor="material-fuente">URL *</FieldLabel>
              <Input
                id="material-fuente"
                type="url"
                maxLength={URL_HTTPS_MAX}
                placeholder="https://"
                value={draft.url}
                onChange={(e) => cambiar({ url: e.target.value })}
                aria-invalid={intento && Boolean(errorFuente)}
                disabled={disabled}
              />
            </>
          )}
          {esArchivo && archivo && !errorArchivo && (
            <p className="text-muted-foreground text-xs">{formatBytes(archivo.size)}</p>
          )}
          {(intento || errorArchivo) && errorFuente && <FieldError errors={[{ message: errorFuente }]} />}
        </Field>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="outline" color="neutral" size="sm" type="button" onClick={onCancelar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button variant="fill" color="primary" size="sm" type="button" disabled={disabled} onClick={confirmar}>
          Agregar
        </Button>
      </div>
    </div>
  )
}
