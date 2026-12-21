import { useRef, useState, type ReactNode } from "react"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import {
  FilePdfIcon,
  FileTextIcon,
  FileUploadOutlinedIcon,
  FileXlsIcon,
  ImageIcon,
  PaperclipIcon,
  TrashIcon,
} from "@/components/ui/icons"
import { inputTriggerVariants, inputVariants } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useFormDisabled } from "@/lib/forms"
import { fileTooLarge, invalidFileType } from "@/lib/forms/messages"
import { cn } from "@/lib/utils"

const MB = 1024 * 1024

/** Archivo ya guardado en el servidor: se muestra igual que uno recién elegido. */
export interface AdjuntoGuardado {
  id: string | number
  nombre: string
  tamano?: number
  /** El back no lo deja quitar: sin papelera; con un solo archivo se ofrece reemplazarlo. */
  fijo?: boolean
}

type Adjunto = File | AdjuntoGuardado

const esFijo = (a: Adjunto) => !(a instanceof File) && Boolean(a.fijo)

const GRUPOS_MIME: Record<string, string> = { image: "imágenes", video: "videos", audio: "audios", text: "textos" }

/** «.pdf» → «PDF», «image/*» → «imágenes», «application/json» → «JSON». */
function tipoLegible(t: string) {
  if (t.startsWith(".")) return t.slice(1).toUpperCase()
  if (t.endsWith("/*")) return GRUPOS_MIME[t.slice(0, -2)] ?? t
  return (t.split("/").pop() ?? t).toUpperCase()
}

const nombreDe = (a: Adjunto) => (a instanceof File ? a.name : a.nombre)
const tamanoDe = (a: Adjunto) => (a instanceof File ? a.size : a.tamano)
const claveDe = (a: Adjunto) => (a instanceof File ? `${a.name}:${a.size}:${a.lastModified}` : `g:${a.id}`)

function peso(bytes: number | undefined) {
  if (bytes == null) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / MB).toFixed(1)} MB`
}

function IconoArchivo({ nombre }: { nombre: string }) {
  const ext = nombre.split(".").pop()?.toLowerCase() ?? ""
  const Icono =
    ext === "pdf"
      ? FilePdfIcon
      : ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)
        ? ImageIcon
        : ["xls", "xlsx", "csv"].includes(ext)
          ? FileXlsIcon
          : ["doc", "docx", "txt", "rtf"].includes(ext)
            ? FileTextIcon
            : PaperclipIcon
  return (
    <span className="flex size-6 shrink-0 items-center justify-center text-muted-foreground">
      <Icono aria-hidden className="size-5" />
    </span>
  )
}

/** Nombre y peso en una línea: en dos, el label flotante del borde tapa el nombre dentro de los 40 px. */
function DatosArchivo({ adjunto, apilado }: { adjunto: Adjunto; apilado?: boolean }) {
  return (
    <span className={cn("flex min-w-0 flex-1", apilado ? "flex-col leading-tight" : "items-baseline gap-2")}>
      <span className="truncate text-sm text-foreground" title={nombreDe(adjunto)}>
        {nombreDe(adjunto)}
      </span>
      {tamanoDe(adjunto) != null && (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{peso(tamanoDe(adjunto))}</span>
      )}
    </span>
  )
}

function BotonIcono({
  etiqueta,
  destructivo,
  onClick,
  children,
}: {
  etiqueta: string
  destructivo?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            color={destructivo ? "destructive" : "neutral"}
            size="icon-sm"
            aria-label={etiqueta}
            onClick={(e) => {
              e.stopPropagation()
              onClick()
            }}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{etiqueta}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Campo para adjuntar archivos con la forma de un input (label flotante sobre el borde, 40 px). Vacío muestra el
 * texto de ayuda y el ícono de subir; con archivo, su ícono, nombre y peso y la papelera roja, sin cambiar de alto.
 * Con `max` > 1 se ve el último y un «+N» que lista los demás. Valida tipo (`accept`), tamaño (`maxMb`) y `validar`,
 * y acepta arrastrar los archivos sobre el campo. Un archivo rechazado no se carga: el motivo va dentro del campo, en rojo.
 */
export function CampoAdjunto({
  id,
  label,
  required,
  archivos,
  onChange,
  accept = ".pdf,.jpg,.jpeg,.png",
  maxMb = 10,
  max = 1,
  placeholder,
  descripcion,
  error,
  validar,
  disabled: disabledProp,
  className,
}: {
  id: string
  label: ReactNode
  required?: boolean
  archivos: Adjunto[]
  onChange: (archivos: Adjunto[]) => void
  /** p. ej. ".pdf,.jpg,.jpeg,.png" */
  accept?: string
  maxMb?: number
  /** Cuántos archivos admite (1 por defecto). */
  max?: number
  placeholder?: string
  descripcion?: ReactNode
  error?: string
  /** Validación propia antes de cargarlo: devuelve el motivo del rechazo o `null`. */
  validar?: (archivo: File) => string | null
  disabled?: boolean
  className?: string
}) {
  const formDisabled = useFormDisabled()
  const disabled = disabledProp || formDisabled
  const input = useRef<HTMLInputElement>(null)
  const [rechazo, setRechazo] = useState<string | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const lleno = archivos.length >= max
  const ultimo = archivos.at(-1)
  const tipos = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  const textoTipos = [...new Set(tipos.map(tipoLegible))].filter((t) => t !== "JPEG")
  const listaTipos = textoTipos.join(", ").replace(/, ([^,]*)$/, " o $1")
  const limite = Number.isFinite(maxMb) ? `hasta ${maxMb} MB${max > 1 ? ` cada uno y ${max} archivos` : ""}` : max > 1 ? `hasta ${max} archivos` : ""
  const ayuda = [listaTipos, limite].filter(Boolean).join("; ").replace(/^./, (c) => c.toUpperCase()) + "."

  function aceptado(f: File) {
    if (!tipos.length) return true
    const ext = `.${f.name.split(".").pop()?.toLowerCase() ?? ""}`
    return tipos.some((t) => t === ext || t === f.type.toLowerCase() || (t.endsWith("/*") && f.type.startsWith(t.slice(0, -1))))
  }

  function agregar(lista: FileList | null) {
    if (!lista?.length) return
    const nuevos: File[] = []
    for (const f of Array.from(lista)) {
      const problema =
        validar?.(f) ?? (!aceptado(f) ? invalidFileType(listaTipos) : f.size > maxMb * MB ? fileTooLarge(maxMb, f.size) : null)
      if (problema) return setRechazo(problema)
      nuevos.push(f)
    }
    setRechazo(max > 1 && archivos.length + nuevos.length > max ? `Máximo ${max} archivos` : null)
    // Con un solo archivo, elegir otro lo reemplaza.
    onChange(max === 1 ? nuevos.slice(0, 1) : [...archivos, ...nuevos].slice(0, max))
  }

  const quitar = (a: Adjunto) => onChange(archivos.filter((x) => x !== a))
  const mensajeError = error ?? rechazo ?? undefined
  // Sin archivo cargado, el rechazo ocupa el lugar del texto «Adjuntar archivo»; debajo queda el error del formulario o la ayuda.
  const rechazoDentro = !ultimo ? rechazo : null
  const errorDebajo = error ?? (rechazoDentro ? undefined : rechazo ?? undefined)

  return (
    <Field variant="outlined" className={className} data-invalid={mensajeError ? true : undefined} data-disabled={disabled || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && "*"}
      </FieldLabel>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={max > 1}
        className="hidden"
        tabIndex={-1}
        disabled={disabled}
        onChange={(e) => {
          agregar(e.target.files)
          // Permite volver a elegir el mismo archivo después de quitarlo.
          e.target.value = ""
        }}
      />
      <div
        className={cn(
          inputVariants({ variant: "outlined" }),
          inputTriggerVariants({ variant: "outlined" }),
          "relative flex h-10 items-center gap-2 py-0 pr-1 text-left",
          ultimo && "pl-1.5",
          mensajeError && "border-red hover:border-red",
          arrastrando && "border-ring bg-primary-22",
          disabled && "cursor-not-allowed opacity-60",
        )}
        onDragOver={(e) => {
          if (disabled || lleno) return
          e.preventDefault()
          setArrastrando(true)
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastrando(false)
          if (!disabled && !lleno) agregar(e.dataTransfer.files)
        }}
      >
        {ultimo ? (
          <>
            <IconoArchivo nombre={nombreDe(ultimo)} />
            <DatosArchivo adjunto={ultimo} />
            {archivos.length > 1 && (
              <Popover>
                <PopoverTrigger
                  render={
                    <button type="button" aria-label={`Ver los ${archivos.length} archivos`} className="shrink-0 cursor-pointer" />
                  }
                >
                  <Badge variant="soft" color="muted" className="text-xs">
                    <span>+{archivos.length - 1}</span>
                  </Badge>
                </PopoverTrigger>
                <PopoverContent align="end" className="flex w-80 flex-col gap-2 p-2">
                  {archivos.map((a) => (
                    <div key={claveDe(a)} className={cn("flex items-center gap-2", ACTIONS_BUTTON_HOVER_CLASS)}>
                      <IconoArchivo nombre={nombreDe(a)} />
                      <DatosArchivo adjunto={a} apilado />
                      {!disabled && (
                        !esFijo(a) && (
                          <BotonIcono etiqueta={`Quitar ${nombreDe(a)}`} destructivo onClick={() => quitar(a)}>
                            <TrashIcon />
                          </BotonIcono>
                        )
                      )}
                    </div>
                  ))}
                </PopoverContent>
              </Popover>
            )}
            {!disabled && (
              <span className={cn("flex shrink-0 items-center", ACTIONS_BUTTON_HOVER_CLASS)}>
                {max > 1 && !lleno && (
                  <BotonIcono etiqueta="Adjuntar otro" onClick={() => input.current?.click()}>
                    <FileUploadOutlinedIcon />
                  </BotonIcono>
                )}
                {esFijo(ultimo) ? (
                  max === 1 && (
                    <BotonIcono etiqueta="Reemplazar" onClick={() => input.current?.click()}>
                      <FileUploadOutlinedIcon />
                    </BotonIcono>
                  )
                ) : (
                  <BotonIcono etiqueta={`Quitar ${nombreDe(ultimo)}`} destructivo onClick={() => quitar(ultimo)}>
                    <TrashIcon />
                  </BotonIcono>
                )}
              </span>
            )}
          </>
        ) : (
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-invalid={mensajeError ? true : undefined}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-muted-foreground outline-none disabled:cursor-not-allowed"
            onClick={() => input.current?.click()}
          >
            {rechazoDentro ? (
              <span role="alert" className="min-w-0 flex-1 truncate text-red" title={rechazoDentro}>
                {rechazoDentro}
              </span>
            ) : (
              <span className="min-w-0 flex-1 truncate">{placeholder ?? (max > 1 ? "Adjuntar archivos" : "Adjuntar archivo")}</span>
            )}
            <FileUploadOutlinedIcon aria-hidden className="mr-2 size-5 shrink-0" />
          </button>
        )}
      </div>
      {errorDebajo ? (
        <FieldError>{errorDebajo}</FieldError>
      ) : (
        <FieldDescription>{descripcion ?? ayuda}</FieldDescription>
      )}
    </Field>
  )
}
