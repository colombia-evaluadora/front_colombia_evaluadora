import { useId, useState } from "react"
import { format, parseISO } from "date-fns"
import { useStore } from "@tanstack/react-form"
import { z } from "zod"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { DotsSixVerticalIcon, FloppyDiskIcon, LockIcon, XIcon, ControlPointIcon } from "@/components/ui/icons"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { required } from "@/lib/forms/messages"
import { cn } from "@/lib/utils"

import { useModificarGrupoAdmision } from "@/features/coverage/inscripcion-reservas/api/mutations/configuracion"
import {
  nombreGrupo,
  useCatalogosConfiguracionQuery,
  useGrupoAdmisionConfigQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-configuracion-query"
import type {
  DesempateConfig,
  GrupoAdmisionConfig,
  ModoAdmision,
} from "@/features/coverage/inscripcion-reservas/api/types/configuracion"
import { Aviso, CampoLectura } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"

const FORM_ID = "config-grupo-form"
const fecha = (iso: string) => format(parseISO(iso), "dd/MM/yyyy")

/** Modificar grupo de admisión (Sección 3.7): cierre, modo, criterios, desempate y documentos, en modal. */
export function ConfigGrupoDialog({
  grupoId,
  onOpenChange,
}: {
  grupoId: string | null
  onOpenChange: (open: boolean) => void
}) {
  if (grupoId == null) return null
  return <Contenido key={grupoId} grupoId={grupoId} onClose={() => onOpenChange(false)} />
}

function Contenido({ grupoId, onClose }: { grupoId: string; onClose: () => void }) {
  const { data, isPending, isError, error } = useGrupoAdmisionConfigQuery(grupoId)
  if (isPending || isError)
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Modificar grupo de admisión</DialogTitle>
          <DialogDescription className="sr-only">Configuración de la admisión del grupo.</DialogDescription>
        </DialogHeader>
        {isError ? (
          <p className="py-10 text-center text-sm text-red">{getErrorMessage(error)}</p>
        ) : (
          <Skeleton className="h-96 w-full" />
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
      </Dialog>
    )
  return <ConfigGrupoForm grupo={data} onClose={onClose} />
}

function ConfigGrupoForm({ grupo, onClose }: { grupo: GrupoAdmisionConfig; onClose: () => void }) {
  const { data: catalogos } = useCatalogosConfiguracionQuery()
  const modificar = useModificarGrupoAdmision()
  const [descartando, setDescartando] = useState(false)
  // Éxito en la pantalla; el error queda dentro del modal mientras sigue abierto.
  const { notify } = useNotify()
  const [aviso, setAviso] = useState<Notice | null>(null)

  const tope = grupo.menorFechaLimiteMatricula
  const schema = z.object({
    fechaCierre: z
      .string()
      .nullable()
      .refine((v) => Boolean(v), required("La fecha de cierre", { femenino: true }))
      .refine((v) => !v || v <= tope, `No puede ser posterior al ${fecha(tope)}.`),
    modoAdmision: z.enum(["MANUAL", "AUTOMATICA"]),
    criterios: z.array(z.string()),
    desempate: z.enum(["SORTEO", "ORDEN_INSCRIPCION"]),
    documentosRequeridos: z.array(z.string()),
  })

  const inicial = {
    fechaCierre: grupo.fechaCierre,
    modoAdmision: grupo.modoAdmision as ModoAdmision,
    criterios: grupo.criterios,
    desempate: grupo.desempate as DesempateConfig,
    documentosRequeridos: grupo.documentosRequeridos,
  }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: schema },
    onSubmit: ({ value }) =>
      modificar.mutateAsync(
        { id: grupo.id, ...value },
        {
          onSuccess: () => {
            notify(`Se guardó la configuración de ${nombreGrupo(grupo)}.`, { variant: "success" })
            onClose()
          },
          onError: (e) => setAviso({ id: Date.now(), message: getErrorMessage(e) }),
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const sucio = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => {
    if (modificar.isPending) return
    if (sucio) setDescartando(true)
    else onClose()
  }

  const nombreCriterio = new Map((catalogos?.criterios ?? []).map((c) => [c.id, c.nombre]))

  return (
    // La X, Escape y el fondo pasan por `cerrar`: con cambios se confirma antes de perderlos.
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
    <DialogContent className="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Modificar grupo de admisión</DialogTitle>
        <DialogDescription>{nombreGrupo(grupo)}</DialogDescription>
      </DialogHeader>
      <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />
      <form
        id={FORM_ID}
        noValidate
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit()
        }}
      >
        <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
          <CampoLectura
            id="grupo"
            label="Grupo de admisión"
            value={[grupo.establecimiento, nombreGrupo(grupo)].filter(Boolean).join(" · ")}
          />
          <div className="grid gap-2">
            <span className="text-sm font-medium">Períodos del grupo</span>
            <div className="flex flex-wrap gap-2">
              {grupo.periodos.map((p) => (
                <Badge key={p} variant="soft" color="neutral" className="h-auto max-w-full font-normal whitespace-normal">
                  {/* En un span: Badge pasa a minúsculas el texto suelto y la sede es un nombre propio. */}
                  <span>{p}</span>
                </Badge>
              ))}
            </div>
          </div>

          <form.AppField name="fechaCierre">
            {(f) => (
              <f.DateField
                label="Fecha de cierre de inscripción"
                required
                nullable
                maxDate={parseISO(tope)}
                description={`No puede ser posterior a la Fecha límite de matrícula más temprana de los períodos del grupo (${fecha(tope)}).`}
              />
            )}
          </form.AppField>

          <form.Field name="modoAdmision">
            {(f) => (
              <Opciones
                legend="Modo de admisión"
                value={f.state.value}
                onChange={(v) => f.handleChange(v as ModoAdmision)}
                disabled={grupo.periodoAbierto}
                opciones={[
                  ["MANUAL", "Manual"],
                  ["AUTOMATICA", "Automática"],
                ]}
              />
            )}
          </form.Field>
        </div>

        <form.Field name="criterios">
          {(f) => (
            <Criterios
              value={f.state.value}
              onChange={f.handleChange}
              disponibles={(catalogos?.criterios ?? []).filter((c) => !f.state.value.includes(c.id))}
              nombre={(id) => nombreCriterio.get(id) ?? id}
              disabled={grupo.bloqueado || grupo.periodoAbierto}
            />
          )}
        </form.Field>

        <form.Field name="desempate">
          {(f) => (
            <Opciones
              legend="Desempate"
              value={f.state.value}
              onChange={(v) => f.handleChange(v as DesempateConfig)}
              disabled={grupo.bloqueado || grupo.periodoAbierto}
              opciones={[
                ["SORTEO", "Sorteo"],
                ["ORDEN_INSCRIPCION", "Orden de inscripción"],
              ]}
            />
          )}
        </form.Field>

        <form.Field name="documentosRequeridos">
          {(f) => (
            <MarcoOpciones
              id="grupo-documentos"
              contentClassName="flex-col items-start gap-y-3"
              label={
                <>
                  Documentos requeridos para admitir
                  {grupo.periodoAbierto && <NoEditable />}
                </>
              }
            >
              {(catalogos?.documentos ?? []).map((d) => {
                const marcado = f.state.value.includes(d.id)
                return (
                  <label key={d.id} className="flex w-fit cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={marcado}
                      disabled={grupo.periodoAbierto}
                      onCheckedChange={(c) =>
                        f.handleChange(
                          c ? [...f.state.value, d.id] : f.state.value.filter((x) => x !== d.id),
                        )
                      }
                    />
                    {d.nombre}
                  </label>
                )
              })}
            </MarcoOpciones>
          )}
        </form.Field>

        {grupo.periodoAbierto ? (
          <Aviso tono="warning">
            Algún período del grupo ya está Abierto: solo se puede cambiar la fecha de cierre. El modo
            de admisión, los criterios, el desempate y los documentos quedan fijos.
          </Aviso>
        ) : grupo.bloqueado ? (
          <Aviso tono="warning">
            Ya hubo sorteo o admisión en este grupo: los criterios de prioridad y el desempate quedan
            fijos.
          </Aviso>
        ) : (
          <Aviso tono="info">
            Después del sorteo o de la primera admisión ya no se pueden cambiar los criterios ni el
            desempate.
          </Aviso>
        )}
      </form>
      <DialogFooter className="sm:items-center">
        <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
        <BotonesGuardar
          sucio={sucio}
          pendiente={modificar.isPending}
          formId={FORM_ID}
          onCerrar={onClose}
          onCancelar={() => form.reset()}
        />
      </DialogFooter>
      <ConfirmDiscardDialog open={descartando} onOpenChange={setDescartando} onConfirm={onClose} />
    </DialogContent>
    </Dialog>
  )
}

/** Cerrar ↔ Cancelar y Guardar deshabilitado sin cambios (reglas de UI). */
export function BotonesGuardar({
  sucio,
  pendiente,
  formId,
  onCerrar,
  onCancelar,
}: {
  sucio: boolean
  pendiente: boolean
  formId: string
  onCerrar: () => void
  /** Vuelve el formulario a como se abrió. */
  onCancelar: () => void
}) {
  return (
    <>
      <Button
        type="button"
        variant="outline"
        color="neutral"
        disabled={pendiente}
        onClick={sucio ? onCancelar : onCerrar}
      >
        <XIcon data-icon="inline-start" />
        {sucio ? "Cancelar" : "Cerrar"}
      </Button>
      <Button type="submit" form={formId} disabled={!sucio || pendiente}>
        {pendiente ? <Spinner data-icon="inline-start" /> : <FloppyDiskIcon data-icon="inline-start" />}
        Guardar
      </Button>
    </>
  )
}

/** Marca junto al título de un campo que ya no se puede cambiar. */
export function NoEditable() {
  return (
    <span className="ml-2 inline-flex items-center gap-1 align-middle text-xs font-normal text-muted-foreground">
      <LockIcon className="size-3.5" aria-hidden />
      No editable
    </span>
  )
}

export function Opciones({
  legend,
  value,
  onChange,
  opciones,
  disabled,
}: {
  legend: string
  value: string
  onChange: (value: string) => void
  opciones: [string, string][]
  disabled?: boolean
}) {
  const id = useId()
  return (
    <MarcoOpciones
      id={id}
      label={
        <>
          {legend}
          {/* El * antes del candado: «Desempate* 🔒 No editable». */}
          <span className="text-red">*</span>
          {disabled && <NoEditable />}
        </>
      }
    >
      <RadioGroup
        aria-labelledby={`${id}-label`}
        className="flex flex-wrap gap-6"
        value={value}
        onValueChange={(v) => onChange(String(v))}
        disabled={disabled}
      >
        {opciones.map(([v, label]) => (
          <label
            key={v}
            className={cn(
              "flex items-center gap-2 text-sm",
              disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer",
            )}
          >
            <RadioGroupItem value={v} />
            {label}
          </label>
        ))}
      </RadioGroup>
    </MarcoOpciones>
  )
}

/** Criterios de prioridad: el orden de la lista es el orden de prioridad (se arrastra). */
function Criterios({
  value,
  onChange,
  disponibles,
  nombre,
  disabled,
}: {
  value: string[]
  onChange: (value: string[]) => void
  disponibles: { id: string; nombre: string }[]
  nombre: (id: string) => string
  disabled: boolean
}) {
  const [arrastrado, setArrastrado] = useState<number | null>(null)
  const [abierto, setAbierto] = useState(false)

  function mover(desde: number, hasta: number) {
    if (desde === hasta) return
    const lista = [...value]
    const [item] = lista.splice(desde, 1)
    lista.splice(hasta, 0, item)
    onChange(lista)
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          Criterios de prioridad
          {disabled && <NoEditable />}
        </span>
        <Popover open={abierto} onOpenChange={setAbierto}>
          <PopoverTrigger
            render={
              <Button size="sm" disabled={disabled || disponibles.length === 0}>
                <ControlPointIcon data-icon="inline-start" />
                Agregar criterio
              </Button>
            }
          />
          <PopoverContent align="end" className="grid w-72 gap-1 p-1">
            {disponibles.map((c) => (
              <button
                key={c.id}
                type="button"
                className="rounded-sm px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                onClick={() => {
                  onChange([...value, c.id])
                  setAbierto(false)
                }}
              >
                {c.nombre}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>

      {value.length === 0 ? (
        <p className="rounded-md border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          Sin criterios: la admisión sigue solo el desempate.
        </p>
      ) : (
        <ol className="grid gap-2">
          {value.map((id, i) => (
            <li
              key={id}
              draggable={!disabled}
              onDragStart={() => setArrastrado(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (arrastrado != null) mover(arrastrado, i)
                setArrastrado(null)
              }}
              onDragEnd={() => setArrastrado(null)}
              className={cn(
                "flex items-center gap-3 rounded-md border border-border px-3 py-2.5 text-sm",
                disabled ? "bg-muted/40 text-muted-foreground" : "cursor-grab bg-card",
                arrastrado === i && "opacity-50",
              )}
            >
              {!disabled && (
                <DotsSixVerticalIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span className="flex-1">
                {i + 1}. {nombre(id)}
              </span>
              {!disabled && (
                <Button
                  variant="link"
                  size="sm"
                  aria-label={`Quitar ${nombre(id)}`}
                  onClick={() => onChange(value.filter((x) => x !== id))}
                >
                  <XIcon data-icon="inline-start" />
                  Quitar
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-muted-foreground">
        Solo criterios activos. El orden de la lista es el orden de prioridad.
      </p>
    </div>
  )
}
