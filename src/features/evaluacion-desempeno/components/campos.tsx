import { useRef, type ReactNode } from "react"

import { ChipsSeleccion } from "@/components/chips-seleccion"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { LockIcon, UploadSimpleIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/**
 * Campo de solo lectura con candado (CLAUDE.md §13): lo que calcula el back o queda congelado (cronograma y protocolo
 * al abrir el ciclo, tipo de evaluado, meses y elegibilidad al agregar un participante).
 */
export function CampoSoloLectura({
  id,
  label,
  valor,
  descripcion,
  required,
}: {
  id: string
  label: string
  valor: string | null | undefined
  descripcion?: ReactNode
  required?: boolean
}) {
  return (
    <Field variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>
        <span>
          {label}
          {required && <span data-required-mark="">*</span>}
        </span>
      </FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} readOnly disabled value={valor == null || valor === "" ? "—" : valor} className="pr-9" />
        <LockIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
      {descripcion ? <FieldDescription>{descripcion}</FieldDescription> : null}
    </Field>
  )
}

/**
 * Soportes de un trámite (Excluir y Reincorporar, D.1.PAR.4 y 6): de 1 a `maximo` archivos con el diseño del campo de
 * archivo común (`CampoArchivo`): recuadro con label flotante, «Cargar archivos» y los elegidos como chips con su «×»
 * (CLAUDE.md §13, selección múltiple). `CampoArchivo` admite un solo archivo; el prototipo pide hasta tres.
 */
export function CampoSoportes({
  id,
  label,
  required,
  archivos,
  onChange,
  maximo,
  accept,
  descripcion,
  error,
  disabled,
}: {
  id: string
  label: string
  required?: boolean
  archivos: File[]
  onChange: (archivos: File[]) => void
  maximo: number
  accept?: string
  descripcion?: string
  error?: string
  disabled?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const clave = (f: File) => `${f.name}:${f.size}:${f.lastModified}`
  return (
    <MarcoOpciones
      id={`${id}-marco`}
      label={label}
      required={required}
      error={error}
      descripcion={descripcion}
      contentClassName="flex-nowrap gap-x-3"
    >
      <input
        ref={input}
        id={id}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-labelledby={`${id}-marco-label`}
        disabled={disabled}
        onChange={(e) => {
          const nuevos = Array.from(e.target.files ?? []).filter((f) => !archivos.some((a) => clave(a) === clave(f)))
          onChange([...archivos, ...nuevos])
          // Permite volver a elegir el mismo archivo después de quitarlo.
          e.target.value = ""
        }}
      />
      <Button
        type="button"
        variant="outline"
        color="neutral"
        size="xs"
        className="shrink-0"
        disabled={disabled || archivos.length >= maximo}
        onClick={() => input.current?.click()}
      >
        <UploadSimpleIcon data-icon="inline-start" />
        Cargar archivos
      </Button>
      {archivos.length ? (
        <ChipsSeleccion
          className="min-w-0 flex-1"
          elementos={archivos.map((f) => ({ id: clave(f), label: f.name }))}
          onQuitar={(c) => onChange(archivos.filter((f) => clave(f) !== c))}
          deshabilitado={disabled}
        />
      ) : (
        <span className="min-w-0 flex-1 text-xs text-muted-foreground">Sin archivos</span>
      )}
    </MarcoOpciones>
  )
}

/**
 * Texto largo de solo lectura dentro de un formulario: lo que escribe otra función en el mismo registro (en Registrar
 * seguimiento, las observaciones del apoyo para el evaluador y las del evaluador para el apoyo, D.2.FIC.14 y 14a).
 */
export function CampoTextoSoloLectura({
  id,
  label,
  valor,
  descripcion,
  rows = 3,
}: {
  id: string
  label: string
  valor: string | null | undefined
  descripcion?: ReactNode
  rows?: number
}) {
  return (
    <Field variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Textarea placeholder="Agregar" id={id} readOnly disabled rows={rows} value={valor ?? ""} className={cn(TEXTAREA_OUTLINED, "resize-none pr-9")} />
        <LockIcon aria-hidden className="pointer-events-none absolute top-3 right-3 size-4 text-muted-foreground" />
      </div>
      {descripcion ? <FieldDescription>{descripcion}</FieldDescription> : null}
    </Field>
  )
}
