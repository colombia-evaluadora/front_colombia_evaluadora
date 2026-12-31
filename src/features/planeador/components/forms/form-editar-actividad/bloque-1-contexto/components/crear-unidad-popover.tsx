import * as React from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CharacterCounter } from "@/components/ui/character-counter"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import {
  capitalizar,
  conArticulo,
  deConArticulo,
  enMinuscula,
  plural,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { metodoCalculoInfo } from "@/features/planeador/lib/metodo-calculo-info"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useReferenteCurricularQuery } from "@/features/planeador/api/query/use-referente-curricular-query"
import {
  ListaAgregableField,
  ListaAgregableCajaSelect,
} from "@/features/planeador/components/forms/field-lista-agregable"
import { useEnunciadosDbaQuery } from "@/features/planeador/api/query/use-enunciados-dba"
import {
  METODO_CALCULO_OPTIONS,
} from "@/features/planeador/components/forms/form-unidad-info-general"
import { PlusCircleIcon, SpinnerIcon } from "@/components/ui/icons"
import type { MetodoCalculo } from "@/features/planeador/api/types/unidad-tematica"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { validarTexto } from "@/features/academic-management/commons/utils/errores-backend"
import { UNIDAD_LIMITES } from "@/features/planeador/lib/unidad-validaciones"

/**
 * Mismas reglas que el form completo de la unidad (`validarUnidadDraft`):
 * nombre sin puntuación; descripción, objetivos y contenidos con puntuación
 * básica. Errores por campo, en orden visual.
 */
function validarPopover({
  nombre,
  descripcion,
  objetivos,
  contenidos,
}: {
  nombre: string
  descripcion: string
  objetivos: string[]
  contenidos: string[]
}) {
  const nombreError = validarTexto(nombre, {
    campo: "El nombre",
    max: UNIDAD_LIMITES.nombre,
    obligatorio: true,
    puntuacion: false,
  })
  const descripcionError = validarTexto(descripcion, {
    campo: "La descripción",
    max: UNIDAD_LIMITES.descripcion,
    obligatorio: false,
  })
  const objetivosErrores = objetivos.map((o, i) =>
    validarTexto(o, {
      campo: `El objetivo ${i + 1}`,
      max: UNIDAD_LIMITES.objetivo,
      obligatorio: true,
      mensajeVacio: `El objetivo ${i + 1} está vacío: escríbelo o quítalo de la lista`,
    }),
  )
  const contenidosErrores = contenidos.map((c, i) =>
    validarTexto(c, {
      campo: `El contenido ${i + 1}`,
      max: UNIDAD_LIMITES.seccionDescripcion,
      obligatorio: true,
      mensajeVacio: `El contenido ${i + 1} está vacío: escríbelo o quítalo de la lista`,
    }),
  )
  const hayErrores = Boolean(
    nombreError || descripcionError || objetivosErrores.some(Boolean) || contenidosErrores.some(Boolean),
  )
  return { nombreError, descripcionError, objetivosErrores, contenidosErrores, hayErrores }
}

/** Botón "+" junto al `Select` de unidad: popover para crear una unidad en el momento. */
export function CrearUnidadPopover({
  onCreate,
  className,
  gradoId,
  asignaturaId,
  disabled = false,
}: {
  onCreate: (data: {
    nombre: string
    contenidos: string[]
    objetivos: string[]
    descripcion: string
    enunciadosDba: { id: number; text: string }[]
    metodoCalculo: MetodoCalculo
  }) => Promise<void>
  /** Clases para encadenarlo con un control adyacente (split-button). */
  className?: string
  /** Grado/Asignatura de la actividad: la unidad nueva nace con ellos. */
  gradoId: number | undefined
  asignaturaId: number | undefined
  /** `true` mientras la actividad no tenga Grado/Asignatura. */
  disabled?: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const [nombre, setNombre] = React.useState("")
  const [contenidos, setContenidos] = React.useState<string[]>([])
  const [objetivos, setObjetivos] = React.useState<string[]>([])
  const [descripcion, setDescripcion] = React.useState("")
  const [enunciadosDba, setEnunciadosDba] = React.useState<{ id: number; text: string }[]>([])
  const [metodoCalculo, setMetodoCalculo] = React.useState<MetodoCalculo>("Ponderado")
  const [isSaving, setIsSaving] = React.useState(false)
  // Con > 0 se muestran todos los errores (isTouched || submissionAttempts > 0).
  const [intentosEnvio, setIntentosEnvio] = React.useState(0)
  const [nombreTocado, setNombreTocado] = React.useState(false)
  const errores = validarPopover({ nombre, descripcion, objetivos, contenidos })
  const mostrar = intentosEnvio > 0
  const { notify } = useNotify()
  // Sin "nuevo/nueva": el rótulo varía y no se concuerda el género.
  const rotulos = useRotulos()
  const crearLabel = `Crear ${enMinuscula(rotulos.unidad)}`
  const metodoInfo = metodoCalculoInfo(rotulos.actividad)

  const {
    enunciados: enunciadosDisponibles,
    nombre: referenteNombre,
    descripcion: referenteDescripcion,
    nivel1Etiqueta,
    isPending: isPendingEnunciados,
  } = useEnunciadosDbaQuery(gradoId, asignaturaId)

  // Una unidad formativa no tiene "Método de cálculo".
  const { data: referenteDeGradoAsignatura } = useReferenteCurricularQuery(gradoId, asignaturaId)
  const esFormativa = referenteDeGradoAsignatura?.esFormativo ?? false

  const hasGradoAsignatura = gradoId != null && asignaturaId != null

  const reset = () => {
    setNombre("")
    setContenidos([])
    setObjetivos([])
    setDescripcion("")
    setEnunciadosDba([])
    setMetodoCalculo("Ponderado")
    setIntentosEnvio(0)
    setNombreTocado(false)
  }

  // Si falla se avisa acá y el popover queda abierto con lo tipeado.
  const guardar = async () => {
    if (!hasGradoAsignatura || isSaving) return
    setIntentosEnvio((n) => n + 1)
    if (errores.hayErrores) return
    setIsSaving(true)
    try {
      await onCreate({ nombre: nombre.trim(), contenidos, objetivos, descripcion, enunciadosDba, metodoCalculo })
      reset()
      setOpen(false)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={(next) => {
      setOpen(next)
      if (!next) reset()
    }}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant="fill"
                  color="primary"
                  size="icon-sm"
                  aria-label={crearLabel}
                  // Deshabilitado sin Grado/Asignatura: adentro no se podría guardar nada.
                  disabled={disabled || !hasGradoAsignatura}
                  // `size-10` iguala la altura del `SelectTrigger`; `className` va al final para ganar.
                  className={cn("size-10 shrink-0 rounded-md", className)}
                />
              }
            />
          }
        >
          <PlusCircleIcon />
        </TooltipTrigger>
        <TooltipContent>
          {hasGradoAsignatura ? crearLabel : `Elegí grado/grupo y ${enMinuscula(rotulos.area)} ${deConArticulo(rotulos.actividad)} primero.`}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        // `gap-0`: título y footer fijos, solo el cuerpo scrollea.
        className="w-96 gap-0 p-0"
      >
        {/* `line-clamp-2`: el rótulo admite 400 caracteres. */}
        <h3 className="line-clamp-2 border-b px-4 py-3 text-base font-semibold" title={crearLabel}>
          {crearLabel}
        </h3>

        <div className="scrollbar-slim flex max-h-[60vh] flex-col gap-5 overflow-y-auto p-4">
          <Field variant="outlined" data-invalid={Boolean((mostrar || nombreTocado) && errores.nombreError) || undefined}>
            <FieldLabel htmlFor="crear-unidad-popover-nombre">Nombre</FieldLabel>
            <Input
              id="crear-unidad-popover-nombre"
              placeholder="Agregar"
              maxLength={UNIDAD_LIMITES.nombre}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onBlur={() => setNombreTocado(true)}
              aria-invalid={Boolean((mostrar || nombreTocado) && errores.nombreError) || undefined}
            />
            <CharacterCounter value={nombre} max={UNIDAD_LIMITES.nombre} />
            <FieldError>{mostrar || nombreTocado ? errores.nombreError : undefined}</FieldError>
          </Field>

          <Field variant="outlined" data-invalid={Boolean(errores.descripcionError) || undefined}>
            <FieldLabel htmlFor="crear-unidad-popover-descripcion">Descripción breve</FieldLabel>
            <Textarea kind="texto-largo"
              id="crear-unidad-popover-descripcion"
              rows={3}
              placeholder="Propósito pedagógico y dinámica general"
              maxLength={UNIDAD_LIMITES.descripcion}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className={TEXTAREA_OUTLINED}
              aria-invalid={Boolean(errores.descripcionError) || undefined}
            />
            <CharacterCounter value={descripcion} max={UNIDAD_LIMITES.descripcion} />
            {/* Los caracteres no permitidos se avisan al escribir, sin esperar al envío. */}
            <FieldError>{errores.descripcionError}</FieldError>
          </Field>

          <div className="flex flex-col gap-4 border-t pt-4">
            <ListaAgregableField
              label="Objetivos específicos relacionados"
              items={objetivos}
              onChange={setObjetivos}
              maxLength={UNIDAD_LIMITES.objetivo}
              errorDe={(i) => {
                const e = errores.objetivosErrores[i]
                return mostrar || (e && !e.includes("vacío")) ? e : undefined
              }}
            />

            <ListaAgregableField
              label="Contenidos temáticos vinculados"
              items={contenidos}
              onChange={setContenidos}
              maxLength={UNIDAD_LIMITES.seccionDescripcion}
              errorDe={(i) => {
                const e = errores.contenidosErrores[i]
                return mostrar || (e && !e.includes("vacío")) ? e : undefined
              }}
            />
          </div>

          <div className="border-t pt-4">
            <ListaAgregableCajaSelect
              title={referenteNombre ?? capitalizar(plural(rotulos.nivel1))}
              description={referenteDescripcion ?? `Selecciona ${plural(rotulos.nivel1)} para asociar a ${conArticulo(rotulos.unidad)}.`}
              // Nunca "Enunciados" fijo: en Preescolar el nivel 1 es "Propósito".
              columnLabel={pluralizarRotulo(nivel1Etiqueta)}
              items={enunciadosDba}
              options={enunciadosDisponibles}
              onChange={setEnunciadosDba}
              disabled={!hasGradoAsignatura}
              isPending={isPendingEnunciados}
            />
          </div>

          {!esFormativa && (
            <Field variant="outlined" className="border-t pt-4">
              <FieldLabel>Método de cálculo</FieldLabel>
              <Select
                value={metodoCalculo}
                onValueChange={(v) => v && setMetodoCalculo(v as MetodoCalculo)}
              >
                <SelectTrigger>
                  <SelectValue>{(v) => metodoInfo[v as MetodoCalculo]?.label ?? v}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {METODO_CALCULO_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {metodoInfo[option].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </div>

        <div className="flex justify-end border-t p-4">
          <Button
            variant="fill"
            color="primary"
            size="sm"
            type="button"
            onClick={guardar}
            disabled={isSaving}
          >
            {isSaving && <SpinnerIcon data-icon="inline-start" className="animate-spin" />}
            {isSaving ? "Guardando..." : "Guardar"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
