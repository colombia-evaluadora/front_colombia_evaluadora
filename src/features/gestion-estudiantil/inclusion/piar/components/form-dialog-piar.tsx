import { useEffect, useState, type ReactNode } from "react"
import { z } from "zod"

import { CampoAdjunto } from "@/components/campo-adjunto"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"
import { useAppForm } from "@/lib/forms"
import { MarcoOpciones } from "@/components/marco-opciones"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"


/** `ayuda` (solo en radios) se escribe bajo la opción: la consecuencia de elegirla. */
export interface OpcionPiar {
  value: string
  label: string
  ayuda?: string
}

export interface CampoPiar {
  name: string
  label: string
  kind: "texto" | "area" | "fecha" | "select" | "radio"
  /** Con función, obligatorio según lo elegido en otros campos. */
  required?: boolean | ((valores: Record<string, string>) => boolean)
  min?: number
  max?: number
  /** Con función, dependen de lo elegido en otros campos. */
  options?: OpcionPiar[] | ((valores: Record<string, string>) => OpcionPiar[])
  placeholder?: string
  /** Ocupa las dos columnas del formulario. */
  ancho?: boolean
  /** Validación propia del valor ya con contenido: devuelve el mensaje de error o null. */
  validar?: (valor: string, valores: Record<string, string>) => string | null
  /** Se muestra según lo elegido en otros campos. */
  visible?: (valores: Record<string, string>) => boolean
}

export interface ArchivosPiar {
  label: string
  max: number
  required?: boolean
  /** Obligatorio según lo elegido en el formulario, con el mensaje a mostrar. */
  exigir?: (valores: Record<string, string>) => string | null
  ayuda: string
}

function esquema(campos: CampoPiar[]) {
  return z
    .object(Object.fromEntries(campos.map((c) => [c.name, z.string()])))
    .superRefine((v, ctx) => {
      for (const c of campos) {
        if (c.visible && !c.visible(v as Record<string, string>)) continue
        const t = (v[c.name] as string).trim()
        const obligatorio = typeof c.required === "function" ? c.required(v as Record<string, string>) : c.required
        const propio = t && c.validar ? c.validar(t, v as Record<string, string>) : null
        if (propio) ctx.addIssue({ code: "custom", path: [c.name], message: propio })
        else if (obligatorio && !t) ctx.addIssue({ code: "custom", path: [c.name], message: `${c.label} es obligatorio.` })
        else if (t && c.min && t.length < c.min)
          ctx.addIssue({ code: "custom", path: [c.name], message: `${c.label} debe tener al menos ${c.min} caracteres.` })
      }
    })
}

interface FormDialogPiarProps {
  abierto: boolean
  titulo: string
  descripcion?: ReactNode
  campos: CampoPiar[]
  inicial?: Record<string, string | null | undefined>
  archivos?: ArchivosPiar
  confirmar: string
  confirmarColor?: "destructive"
  /** Guardar inactivo mientras devuelva `true` (p. ej. sin elegir una opción obligatoria). */
  deshabilitarGuardar?: (valores: Record<string, string>) => boolean
  onClose: () => void
  /** Recibe los valores recortados y los `pk_tarchivo` ya subidos. */
  /** `archivos` va tal cual en el cuerpo: la operación del PIAR los sube antes de enviarse. */
  onSubmit: (valores: Record<string, string>, archivos: File[]) => Promise<unknown>
  children?: ReactNode
}

/**
 * Esqueleto de los modales del expediente: mismos campos del design system,
 * error del backend en `NoticeBanner` y pie Cancelar/Confirmar. Los archivos se
 * suben al confirmar: una subida que se cancela no deja un TARCHIVO huérfano.
 */
export function FormDialogPiar({
  abierto,
  titulo,
  descripcion,
  campos,
  inicial,
  archivos,
  confirmar,
  confirmarColor,
  deshabilitarGuardar,
  onClose,
  onSubmit,
  children,
}: FormDialogPiarProps) {
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [pending, setPending] = useState(false)

  const defaults = Object.fromEntries(campos.map((c) => [c.name, inicial?.[c.name] ?? ""]))

  const form = useAppForm({
    defaultValues: defaults as Record<string, string>,
    validators: { onSubmit: esquema(campos) },
    onSubmit: async ({ value }) => {
      if (archivos?.required && files.length === 0) {
        setNotice({ id: Date.now(), message: `${archivos.label} es obligatorio.` })
        return
      }
      const exigido = files.length === 0 ? archivos?.exigir?.(value) : null
      if (exigido) {
        setNotice({ id: Date.now(), message: exigido })
        return
      }
      setPending(true)
      try {
        await onSubmit(Object.fromEntries(Object.entries(value).map(([k, v]) => [k, v.trim()])), files)
        onClose()
      } catch (error) {
        setNotice({ id: Date.now(), message: mensajePiar(error) })
      } finally {
        setPending(false)
      }
    },
  })

  useEffect(() => {
    if (abierto) {
      form.reset(defaults)
      setFiles([])
      setNotice(null)
    }
    // Solo al abrir: `inicial` cambia de identidad en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto])

  return (
    <Dialog open={abierto} onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descripcion && <DialogDescription render={<div />}>{descripcion}</DialogDescription>}
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        {children}
        <form
          id="form-piar"
          className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.Subscribe selector={(s) => s.values}>
            {(valores) =>
              campos
                .filter((c) => !c.visible || c.visible(valores))
                .map((campo) => ({ ...campo, required: typeof campo.required === "function" ? campo.required(valores) : campo.required }))
                .map((c) => (
                  <div key={c.name} className={c.ancho || c.kind === "area" ? "sm:col-span-2" : undefined}>
                    <form.AppField name={c.name}>
                      {(field) =>
                        c.kind === "radio" ? (
                          <MarcoOpciones id={`piar-${c.name}`} label={c.label} required={c.required}>
                            <RadioGroup aria-labelledby={`piar-${c.name}-label`} value={field.state.value} onValueChange={(v) => field.handleChange(v as string)}>
                              {(typeof c.options === "function" ? c.options(valores) : (c.options ?? [])).map((o) => (
                                <label key={o.value} className="flex items-start gap-2 text-sm">
                                  <RadioGroupItem value={o.value} className="mt-0.5" />
                                  <span className="grid gap-0.5">
                                    {o.label}
                                    {o.ayuda && <span className="text-xs text-muted-foreground">{o.ayuda}</span>}
                                  </span>
                                </label>
                              ))}
                            </RadioGroup>
                          </MarcoOpciones>
                        ) : c.kind === "area" ? (
                          <field.TextareaField kind="texto-largo" label={c.label} required={c.required} maxLength={c.max} placeholder={c.placeholder} />
                        ) : c.kind === "fecha" ? (
                          <field.DateField label={c.label} required={c.required} />
                        ) : c.kind === "select" ? (
                          <field.SelectField label={c.label} required={c.required} options={typeof c.options === "function" ? c.options(valores) : (c.options ?? [])} placeholder="Seleccione" />
                        ) : (
                          <field.TextField label={c.label} required={c.required} maxLength={c.max} showCounter={Boolean(c.max)} placeholder={c.placeholder} />
                        )
                      }
                    </form.AppField>
                  </div>
                ))
            }
          </form.Subscribe>
        </form>
        {archivos && (
          <CampoAdjunto
            id="piar-archivos"
            label={archivos.label}
            required={archivos.required}
            archivos={files}
            onChange={(a) => setFiles(a as File[])}
            max={archivos.max}
            descripcion={archivos.ayuda}
            disabled={pending}
          />
        )}
        <DialogFooter className="sm:items-center">
          {/* Nota de obligatorios a la izquierda, en la misma línea que los botones. */}
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}><XIcon data-icon="inline-start" />Cancelar</DialogClose>
          <form.Subscribe selector={(s) => s.values}>
            {(valores) => (
              <Button size="sm" type="submit" form="form-piar" color={confirmarColor} disabled={pending || Boolean(deshabilitarGuardar?.(valores))}>
                <IconoCarga cargando={pending} />
                {confirmar}
              </Button>
            )}
          </form.Subscribe>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
